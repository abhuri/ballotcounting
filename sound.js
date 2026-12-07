'use strict';
// Audio failure must never block or roll back a recorded vote.
window.ChalkSound = (() => {
 const KEY='ballotcounting-sound-enabled';
 let enabled=true,context=null;
 const buffers={},loading={};
 const files={chalk:'assets/chalk-stroke.wav',undo:'assets/undo-buzzer.wav'};
 const active=new Set();
 try{enabled=localStorage.getItem(KEY)!=='false';}catch{}
 const button=document.getElementById('soundToggle');
 const status=document.getElementById('soundStatus');
 function render(){button.textContent=enabled?'เสียง: เปิด':'เสียง: ปิด';button.setAttribute('aria-pressed',String(enabled));}
 function prepare(kind='chalk'){
  if(!enabled)return Promise.resolve(false);
  try{
   const AudioContext=window.AudioContext||window.webkitAudioContext;
   if(!AudioContext)throw Error('unsupported');
   if(!context){context=new AudioContext();}
   // Resume inside the original click/keypress, before awaiting persistence.
   const resumed=context.state==='running'?Promise.resolve():context.resume();
   if(!loading[kind])loading[kind]=fetch(files[kind]).then(r=>{if(!r.ok)throw Error('audio fetch');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(b=>{buffers[kind]=b;}).catch(e=>{delete loading[kind];throw e;});
   return Promise.all([resumed,loading[kind]]).then(()=>true).catch(()=>{status.textContent='เล่นเสียงไม่ได้ • คะแนนยังบันทึกได้ตามปกติ';return false;});
  }catch{status.textContent='เบราว์เซอร์นี้เล่นเสียงไม่ได้ • คะแนนยังบันทึกได้ตามปกติ';return Promise.resolve(false);}
 }
 function play(kind='chalk'){
  if(!enabled||!buffers[kind]||!context||context.state!=='running')return;
  try{
   // At most four short strokes may overlap during fast counting.
   if(active.size>=4){const oldest=active.values().next().value;oldest.stop();active.delete(oldest);}
   const source=context.createBufferSource(),gain=context.createGain();
   source.buffer=buffers[kind];gain.gain.value=kind==='undo'?.4:.55;
   source.connect(gain);gain.connect(context.destination);active.add(source);
   source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();};
   source.start();status.textContent='';
  }catch{status.textContent='เล่นเสียงไม่ได้ • คะแนนยังบันทึกได้ตามปกติ';}
 }
 button.onclick=()=>{
  enabled=!enabled;
  try{localStorage.setItem(KEY,String(enabled));}catch{}
  if(!enabled){for(const s of active)s.stop();active.clear();status.textContent='';}
  else void prepare();
  render();
 };
 document.getElementById('soundTest').onclick=async()=>{
  if(!enabled){status.textContent='เปิดเสียงก่อนลองฟัง';return;}
  if(await prepare())play();
 };
 document.getElementById('undoSoundTest').onclick=async()=>{
  if(!enabled){status.textContent='เปิดเสียงก่อนลองฟัง';return;}
  if(await prepare('undo'))play('undo');
 };
 // Warm up audio on a real user gesture, without making any sound.
 document.addEventListener('pointerdown',()=>{void prepare();void prepare('undo');},{once:true});
 render();
 return {prepare,play};
})();

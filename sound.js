'use strict';
// Audio failure must never block or roll back a recorded vote.
window.ChalkSound = (() => {
 const KEY='ballotcounting-sound-enabled';
 let enabled=true,context=null;
 const buffers={},loading={};
 const files={chalk:'assets/chalk-stroke.wav?v=2',undo:'assets/undo-buzzer.wav?v=2'};
 const active=new Set();
 const previews={};
 let previewToken=0;
 try{enabled=localStorage.getItem(KEY)!=='false';}catch{}
 const button=document.getElementById('soundToggle');
 const status=document.getElementById('soundStatus');
 function render(){button.textContent=enabled?'เสียง: เปิด':'เสียง: ปิด';button.setAttribute('aria-pressed',String(enabled));}
 function bounded(promise){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('audio timeout')),2500);})]).finally(()=>clearTimeout(timer));
 }
 function prepare(kind='chalk'){
  if(!enabled)return Promise.resolve(false);
  try{
   const AudioContext=window.AudioContext||window.webkitAudioContext;
   if(!AudioContext)throw Error('unsupported');
   if(!context){context=new AudioContext();}
   // Resume inside the original click/keypress, before awaiting persistence.
   const resumed=context.state==='running'?Promise.resolve():context.resume();
   if(!loading[kind])loading[kind]=fetch(files[kind]).then(r=>{if(!r.ok)throw Error('audio fetch');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(b=>{buffers[kind]=b;}).catch(e=>{delete loading[kind];throw e;});
   return bounded(Promise.all([resumed,loading[kind]])).then(()=>true).catch(()=>{status.textContent='เสียงยังไม่พร้อม ลองกดปุ่มลองเสียง • คะแนนยังบันทึกได้ตามปกติ';return false;});
  }catch{status.textContent='เบราว์เซอร์นี้เล่นเสียงไม่ได้ • คะแนนยังบันทึกได้ตามปกติ';return Promise.resolve(false);}
 }
 function play(kind='chalk'){
  if(!enabled||!buffers[kind]||!context||context.state!=='running')return;
  try{
   // At most four short strokes may overlap during fast counting.
   if(active.size>=4){const oldest=active.values().next().value;oldest.stop();active.delete(oldest);}
   const source=context.createBufferSource(),gain=context.createGain();
   source.buffer=buffers[kind];gain.gain.value=kind==='undo'?.75:.9;
   source.connect(gain);gain.connect(context.destination);active.add(source);
   source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();};
   source.start();
  }catch{status.textContent='เล่นเสียงไม่ได้ • คะแนนยังบันทึกได้ตามปกติ';}
 }
 button.onclick=()=>{
  enabled=!enabled;
  try{localStorage.setItem(KEY,String(enabled));}catch{}
  if(!enabled){for(const s of active)s.stop();active.clear();previewToken++;for(const a of Object.values(previews))a.pause();status.textContent='ปิดเสียงแล้ว';}
  else void prepare();
  render();
 };
 function preview(kind){
  // Preview is an explicit request to hear sound, even when feedback was muted.
  enabled=true;render();try{localStorage.setItem(KEY,'true');}catch{}
  const token=++previewToken;
  for(const a of Object.values(previews))a.pause();
  const label=kind==='undo'?'ออด':'ชอล์ก';
  status.textContent=`กำลังโหลดเสียง${label}…`;
  try{
   const a=previews[kind]||(previews[kind]=new Audio(files[kind]));
   a.volume=kind==='undo'?.75:.9;a.currentTime=0;
   a.onplaying=()=>{if(token===previewToken)status.textContent=`กำลังเล่นเสียง${label}`;};
   a.onended=()=>{if(token===previewToken)status.textContent=`เล่นเสียง${label}แล้ว • หากไม่ได้ยิน ตรวจระดับเสียงและการปิดเสียงของแท็บ`;};
   // No await before play(): retain the browser's user-gesture permission.
   bounded(Promise.resolve(a.play())).catch(()=>{if(token===previewToken){a.pause();status.textContent='เล่นเสียงไม่ได้ ลองเปิดเว็บใน Chrome หรือ Edge และอนุญาตเสียง';}});
  }catch{status.textContent='เบราว์เซอร์นี้เล่นเสียงไม่ได้ ลองเปิดเว็บใน Chrome หรือ Edge';}
 }
 document.getElementById('soundTest').onclick=()=>preview('chalk');
 document.getElementById('undoSoundTest').onclick=()=>preview('undo');
 // Warm up audio on a real user gesture, without making any sound.
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#soundTest,#undoSoundTest,#soundToggle'))return;void prepare();void prepare('undo');},{once:true});
 render();
 return {prepare,play};
})();

const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const {VoteCore}=require(path.join(root,'core.js'));
const nodes=new Map(),events={},trace=[];
function node(id){if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',hidden:id==='reportView',setAttribute(){}});return nodes.get(id);}
let disk=null,failStorage=false;
const ctx=vm.createContext({VoteCore,structuredClone,Element:class{},console,
 document:{getElementById:node,querySelector:()=>null,title:''},
 window:{addEventListener:(name,fn)=>{events[name]=fn;}},navigator:{},
 localStorage:{getItem:()=>disk,setItem:(k,v)=>{if(failStorage)throw Error('full');disk=v;trace.push('saved');}},
 ChalkSound:{prepare:()=>Promise.resolve(true),play:(kind='chalk')=>trace.push(kind)}
});
vm.runInContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
(async()=>{
 run("Object.assign(state,{title:'Test',date:'2026-12-07',place:'Lab',names:['One','','','','']})");
 await run('recordVote(0,1)');assert.deepEqual(trace,['saved','chalk']);
 trace.length=0;await node('undoBtn').onclick();assert.deepEqual(trace,['saved','undo']);
 trace.length=0;await node('undoBtn').onclick();assert.deepEqual(trace,[],'empty undo must not sound');
 failStorage=true;await run('recordVote(0,1)');assert.equal(run('state.counts[0]'),0);assert.deepEqual(trace,[],'failed save must not sound');
 failStorage=false;await run('recordVote(0,1)');trace.length=0;
 await run('recordVote(0,-1)');assert.deepEqual(trace,['saved'],'minus must not use add sound');
 trace.length=0;run('state.closed=true');await run('recordVote(0,1)');assert.deepEqual(trace,[]);
 run('state.closed=false');ctx.ChalkSound.prepare=()=>Promise.resolve(false);
 await run('recordVote(0,1)');assert.deepEqual(trace,['saved'],'audio failure must not block a vote');
 console.log('PASS: saved-before-sound, chalk/undo routing, empty/closed/failed save silence, minus silence, audio failure preserves voting');
 // Exercise the actual sound module against an AudioContext test double.
 let starts=0,stops=0,fetchFails=false;
 class AudioContext{
  constructor(){this.state='suspended';this.destination={};}
  resume(){this.state='running';return Promise.resolve();}
  decodeAudioData(){return Promise.resolve({duration:.24});}
  createGain(){return {gain:{value:0},connect(){},disconnect(){}};}
  createBufferSource(){return {connect(){},disconnect(){},start(){starts++;},stop(){stops++;this.onended?.();}};}
 }
 const audioNodes=new Map();
 let nativeStarts=0;
 class Audio{play(){nativeStarts++;this.onplaying?.();this.onended?.();return Promise.resolve();}pause(){}}
 const audioCtx=vm.createContext({window:{AudioContext},Audio,setTimeout,clearTimeout,document:{getElementById:id=>{if(!audioNodes.has(id))audioNodes.set(id,{setAttribute(){}});return audioNodes.get(id);},addEventListener(){}},
 localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>{if(fetchFails)throw Error('offline');return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};}});
 vm.runInContext(fs.readFileSync(path.join(root,'sound.js'),'utf8'),audioCtx);
 const sound=audioCtx.window.ChalkSound;
 assert.equal(await sound.prepare(),true);sound.play();assert.equal(starts,1);
 fetchFails=true;assert.equal(await sound.prepare('undo'),false,'fetch failure is contained');
 fetchFails=false;assert.equal(await sound.prepare('undo'),true);sound.play('undo');assert.equal(starts,2);
 for(let i=0;i<5;i++)sound.play();assert.ok(stops>=3,'overlap capped');
 audioNodes.get('soundToggle').onclick();const muted=starts;sound.play();sound.play('undo');assert.equal(starts,muted);
 assert.equal(await sound.prepare(),false);console.log('PASS: decode/play both clips, overlap cap, mute and disabled preparation');
 audioNodes.get('soundTest').onclick();assert.equal(nativeStarts,1,'muted preview must play directly');
 audioNodes.get('undoSoundTest').onclick();assert.equal(nativeStarts,2);
 assert.match(audioNodes.get('soundStatus').textContent,/เล่นเสียงออดแล้ว/);
 console.log('PASS: native preview from muted state and visible completion feedback');
 audioCtx.window.AudioContext=class extends AudioContext{resume(){return new Promise(()=>{});}};
 vm.runInContext(fs.readFileSync(path.join(root,'sound.js'),'utf8'),audioCtx);
 assert.equal(await audioCtx.window.ChalkSound.prepare(),false,'stuck resume must time out');
 audioNodes.get('soundTest').onclick();assert.equal(nativeStarts,3,'preview must not wait for WebAudio');
 console.log('PASS: suspended context timeout and preview independent of WebAudio');
})().catch(e=>{console.error(e);process.exitCode=1;});

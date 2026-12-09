'use strict';
const C=VoteCore, $=id=>document.getElementById(id), KEY='aura-vote-counter-v1';
let state=C.fresh(),blocked=false,reportTime='';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('th-TH');
const day=d=>d?new Date(d+'T12:00:00').toLocaleDateString('th-TH',{day:'numeric',month:'long',year:'numeric'}):'';
const time=t=>new Date(t).toLocaleString('th-TH');
const electionHeading=()=>state.title?`การนับคะแนนการเลือกตั้ง '${state.title}'`:'การนับคะแนนการเลือกตั้ง';
function notice(message){$('notice').textContent=message;}
function load(){try{const raw=localStorage.getItem(KEY);state=raw?C.validate(JSON.parse(raw)):C.fresh();}catch(e){blocked=true;notice('ไม่สามารถอ่านข้อมูลที่บันทึกได้ ระบบหยุดการแก้ไขเพื่อรักษาข้อมูลเดิม กรุณานำเข้าไฟล์สำรอง หรือเปิดในเบราว์เซอร์ที่อนุญาตการจัดเก็บข้อมูล');}}
async function mutate(fn,replace=false){const run=()=>{try{if(blocked&&!replace)throw Error('ไม่สามารถบันทึกได้ กรุณานำเข้าไฟล์สำรองก่อน');const raw=localStorage.getItem(KEY);if(!replace){const current=raw?C.validate(JSON.parse(raw)):C.fresh();if(current.revision!==state.revision||current.updatedAt!==state.updatedAt){state=current;render();throw Error('ข้อมูลเปลี่ยนจากอีกแท็บแล้ว กรุณาตรวจคะแนนและกดอีกครั้ง');}}const next=structuredClone(state);fn(next);next.revision=state.revision+1;next.updatedAt=new Date().toISOString();const clean=C.validate(next);localStorage.setItem(KEY,JSON.stringify(clean));state=clean;blocked=false;notice('');render();return true;}catch(e){notice(e.message+' • หากบันทึกไม่ได้ ให้สำรองข้อมูลก่อนปิดหน้านี้');return false;}};if(navigator.locks)return navigator.locks.request(KEY,run);return run();}
function tally(n,offset=0){
 if(!n)return '<span class="tally-zero">—</span>';
 const lines=[];
 for(let start=0;start<n;start+=50){
  const count=Math.min(50,n-start);let paths='';
  for(let group=0;group<Math.ceil(count/5);group++){
   const marks=Math.min(5,count-group*5),x=group*40;
   for(let i=0;i<Math.min(marks,4);i++)paths+=`M${x+5+i*7} 5v21 `;
   if(marks===5)paths+=`M${x+1} 25L${x+31} 5 `;
  }
  lines.push(`<svg class="tally-line" viewBox="0 0 394 30" width="394" height="30" data-count="${count}" role="img" aria-label="คะแนน ${offset+start+1} ถึง ${offset+start+count}"><path d="${paths}"/></svg>`);
 }
 return `<div class="tallies" aria-label="ขีดนับ ${n} คะแนน">${lines.join('')}</div>`;
}
function reportRows(){
 return C.entries(state).map(r=>{
  const lines=[];
  for(let start=0;start<Math.max(1,r.count);start+=50){
   const count=Math.min(50,r.count-start);
   lines.push(`<tr><td>${r.number}</td><td>${esc(r.name)}${start?' (ต่อ)':''}</td><td class="report-tally">${tally(count,start)}<span class="tally-range">${count?`${fmt(start+1)}–${fmt(start+count)}`:'0'}</span></td><td class="score">${start?'':fmt(r.count)}</td></tr>`);
  }
  return lines.join('');
 }).join('');
}
function render(){const ready=C.ready(state),t=C.totals(state),locked=blocked||state.closed||!ready;$('electionTitle').textContent=electionHeading();document.title=electionHeading();$('electionMeta').textContent=ready?`${day(state.date)}  •  ${state.place}`:'ตั้งค่าการเลือกตั้งและรายชื่อผู้สมัครก่อนเริ่มนับ';for(const k of ['total','valid','invalid','abstain'])$(k).textContent=fmt(t[k]);$('phase').textContent=state.closed?'ปิดการนับแล้ว':ready?'กำลังนับคะแนน':'ยังไม่เริ่มนับ';$('empty').hidden=ready;$('scoreTable').hidden=!ready;$('rows').innerHTML=C.entries(state).map(r=>`<tr class="${r.index>=5?'special-row':''}"><td><span class="number ${r.index>=5?'special':''}">${r.number}</span></td><td class="name">${esc(r.name)}</td><td class="tally-cell">${tally(r.count)}</td><td class="score">${fmt(r.count)}</td><td><div class="controls"><button class="plus" aria-keyshortcuts="${r.index<5?r.index+1:r.index===5?'I':'N'}" title="กด ${r.index<5?r.index+1:r.index===5?'I':'N'} เพื่อเพิ่ม 1 คะแนน" data-index="${r.index}" data-delta="1" aria-label="เพิ่มคะแนน ${esc(r.name)}" ${locked||r.count>=999999?'disabled':''}>+1</button></div></td></tr>`).join('');$('undoBtn').disabled=locked||!state.history.length;$('finishBtn').disabled=!ready||blocked;$('finishBtn').textContent=state.closed?'เปิดนับต่อ':'ปิดการนับ';$('newElectionBtn').hidden=!state.closed;$('newElectionBtn').disabled=blocked;$('reportBtn').disabled=!ready;$('settingsBtn').disabled=state.closed||blocked;$('saveStatus').textContent=state.updatedAt?`บันทึกล่าสุด ${time(state.updatedAt)}`:'บันทึกอัตโนมัติในเบราว์เซอร์นี้';const h=state.history.at(-1);$('lastAction').textContent=h?`รายการล่าสุด: ${h.delta>0?'+1':'−1'} ${h.index<5?'เบอร์ '+(h.index+1)+' '+state.names[h.index]:h.index===5?'บัตรเสีย':'ไม่ประสงค์เลือกผู้ใด'}`:'พร้อมนับทีละบัตรอย่างมั่นใจ';if(!$('reportView').hidden)renderReport();}
function showSettings(){const f=$('settingsForm');for(const key of ['title','date','place'])f.elements[key].value=state[key];if(!state.date){const d=new Date();f.elements.date.value=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}$('candidateFields').innerHTML=state.names.map((n,i)=>`<div class="candidate-field"><label for="name${i}">เบอร์ ${i+1}</label><input id="name${i}" name="name${i}" maxlength="120" value="${esc(n)}" placeholder="ชื่อผู้สมัคร${i?' (ไม่บังคับ)':''}"></div>`).join('');$('formError').textContent='';$('settings').showModal();}
$('settingsBtn').onclick=showSettings;$('setupBtn').onclick=showSettings;$('closeSettings').onclick=()=>$('settings').close();
$('settingsForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),names=Array.from({length:5},(_,i)=>f.get('name'+i).trim());if(!names.some(Boolean)){$('formError').textContent='กรุณาใส่ชื่อผู้สมัครอย่างน้อย 1 เบอร์';return;}if(names.some((n,i)=>!n&&state.counts[i])){$('formError').textContent='ยังซ่อนผู้สมัครที่มีคะแนนไม่ได้ กรุณาใช้ Undo ย้อนคะแนนเป็นศูนย์ก่อน';return;}if(state.counts.some(Boolean)&&!confirm('แก้ไขข้อมูลการเลือกตั้งโดยคงคะแนนเดิมตามหมายเลขผู้สมัครใช่ไหม?'))return;const ok=await mutate(s=>{s.names=names;for(const k of ['title','date','place'])s[k]=f.get(k).trim();if(!C.ready(s))throw Error('กรุณากรอกข้อมูลให้ครบ');});if(ok)$('settings').close();else $('formError').textContent=$('notice').textContent;};
async function recordVote(index,delta){
 const audioReady=delta===1?ChalkSound.prepare():Promise.resolve(false);
 const saved=await mutate(s=>C.change(s,index,delta));
 if(saved&&delta===1&&await audioReady)ChalkSound.play();
}
$('rows').onclick=e=>{const b=e.target.closest('button.plus[data-index]');if(!b||b.disabled)return;void recordVote(Number(b.dataset.index),1);};
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey) return;
 if(blocked||state.closed||!C.ready(state)||$('mainView').hidden||document.querySelector('dialog[open]')) return;
 if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]')) return;
 const key=e.key.toLowerCase();
 const index=/^[1-5]$/.test(key)?Number(key)-1:key==='i'?5:key==='n'?6:-1;
 if(index<0||(index<5&&!state.names[index])||state.counts[index]>=999999) return;
 e.preventDefault();
 void recordVote(index,1);
});
$('undoBtn').onclick=async()=>{
 const audioReady=ChalkSound.prepare('undo');
 const saved=await mutate(C.undo);
 if(saved&&await audioReady)ChalkSound.play('undo');
};
$('finishBtn').onclick=()=>{if(confirm(state.closed?'เปิดการนับต่อเพื่อแก้ไขคะแนนใช่ไหม?':'ปิดการนับและล็อกคะแนนปัจจุบันใช่ไหม?'))mutate(s=>{s.closed=!s.closed;});};
function renderReport(){const t=C.totals(state);$('reportPaper').innerHTML=`<p class="report-label">รายงานผลการนับคะแนนเสียง</p><h1>${esc(electionHeading())}</h1><p class="report-meta">วันที่เลือกตั้ง: ${esc(day(state.date))}<br>สถานที่: ${esc(state.place)}</p><span class="report-status">${state.closed?'ปิดการนับแล้ว':'รายงานระหว่างนับ • ยังไม่ใช่ผลสุดท้าย'}</span><table><thead><tr><th>เบอร์</th><th>ผู้สมัคร / ประเภทบัตร</th><th>ขีดนับ (กลุ่มละ 5)</th><th>คะแนน</th></tr></thead><tbody>${reportRows()}<tr><td colspan="3">รวมบัตรดี</td><td class="score">${fmt(t.valid)}</td></tr><tr class="report-total"><td colspan="3">รวมบัตรที่นับทั้งหมด</td><td class="score">${fmt(t.total)}</td></tr></tbody></table><p class="footnote">บัตรทั้งหมด = บัตรดี ${fmt(t.valid)} + บัตรเสีย ${fmt(t.invalid)} + ไม่ประสงค์เลือกผู้ใด ${fmt(t.abstain)}<br>ขีดนับกลุ่มละ 5 คะแนน • บรรทัดละ 50 คะแนน • แสดงครบทุกคะแนน<br>ออกรายงาน: ${esc(time(reportTime))}</p><div class="signatures"><div>ลงชื่อ ........................................<br>ผู้บันทึกคะแนน</div><div>ลงชื่อ ........................................<br>ผู้ตรวจสอบคะแนน</div></div>`;}
$('reportBtn').onclick=()=>{reportTime=new Date().toISOString();$('mainView').hidden=true;$('reportView').hidden=false;renderReport();window.scrollTo(0,0);};$('backBtn').onclick=()=>{$('mainView').hidden=false;$('reportView').hidden=true;};$('printBtn').onclick=()=>window.print();
function download(data,type,name){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function filename(ext){return (state.title||'การเลือกตั้ง').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,80)+'_'+(state.date||'backup')+'.'+ext;}
$('excelBtn').onclick=()=>{const t=C.totals(state),rows=[[electionHeading()],['ชื่อการเลือกตั้ง',state.title],['วันที่',day(state.date)],['สถานที่',state.place],['สถานะ',state.closed?'ปิดการนับแล้ว':'ระหว่างนับ ยังไม่ใช่ผลสุดท้าย'],['ออกรายงาน',time(reportTime)],[],['เบอร์','ผู้สมัคร / ประเภทบัตร','คะแนน'],...C.entries(state).map(r=>[r.number,r.name,r.count]),['','รวมบัตรดี',t.valid],['','รวมบัตรที่นับทั้งหมด',t.total]];download(VoteXlsx.workbook(rows),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',filename('xlsx'));};
$('backupBtn').onclick=()=>download(JSON.stringify(state,null,2),'application/json',filename('json'));
$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>5*1024*1024)throw Error('ไฟล์ใหญ่เกิน 5 MB');const next=C.validate(JSON.parse(await f.text()));if(confirm('นำเข้าข้อมูลนี้แทนคะแนนปัจจุบัน? กรุณาสำรองข้อมูลเดิมก่อน'))await mutate(s=>Object.assign(s,next),true);}catch(err){notice('นำเข้าไม่สำเร็จ: '+err.message);}e.target.value='';};
async function startNewElection(){
 if(!confirm('เริ่มนับการเลือกตั้งใหม่ใช่ไหม?\nชื่อการเลือกตั้ง รายชื่อผู้สมัคร และคะแนนเดิมจะถูกล้าง\nกรุณาออกรายงานหรือสำรองข้อมูลก่อน หากต้องการเก็บผลเดิม'))return;
 const saved=await mutate(s=>Object.assign(s,C.fresh()));
 if(!saved)return;
 $('mainView').hidden=false;
 $('reportView').hidden=true;
 reportTime='';
 showSettings();
}
$('resetBtn').onclick=startNewElection;
$('newElectionBtn').onclick=startNewElection;
window.addEventListener('storage',e=>{if(e.key===KEY){load();render();notice('ข้อมูลปรับปรุงจากอีกแท็บแล้ว กรุณาใช้เพียงแท็บเดียวในการนับ');}});
load();render();

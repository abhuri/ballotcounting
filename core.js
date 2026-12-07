(function(root){
 'use strict';
 const countOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999;
 function fresh(){return {version:1,title:'',date:'',place:'',names:['','','','',''],counts:[0,0,0,0,0,0,0],closed:false,history:[],revision:0,updatedAt:null};}
 function validate(x){
  if(!x||x.version!==1||!Array.isArray(x.names)||x.names.length!==5||!Array.isArray(x.counts)||x.counts.length!==7||!x.counts.every(countOK)||typeof x.closed!=='boolean'||!Number.isSafeInteger(x.revision)||x.revision<0)throw Error('รูปแบบไฟล์ข้อมูลไม่ถูกต้อง');
  for(const [key,max] of [['title',150],['place',200],['date',10]])if(typeof x[key]!=='string'||x[key].length>max)throw Error('ข้อมูลการเลือกตั้งไม่ถูกต้อง');
  if(x.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Number.isFinite(Date.parse(x.date))||new Date(x.date).toISOString().slice(0,10)!==x.date))throw Error('วันที่ไม่ถูกต้อง');
  x.names.forEach((n,i)=>{if(typeof n!=='string'||n.length>120||(!n.trim()&&x.counts[i]))throw Error('ชื่อผู้สมัครไม่สัมพันธ์กับคะแนน');});
  if((x.counts.some(Boolean)||x.closed)&&(!x.title.trim()||!x.date||!x.place.trim()||!x.names.some(n=>n.trim())))throw Error('ข้อมูลการเลือกตั้งไม่ครบ');
  if(!Array.isArray(x.history)||x.history.length>10000)throw Error('ประวัติไม่ถูกต้อง');
  if(x.updatedAt!==null&&(typeof x.updatedAt!=='string'||!Number.isFinite(Date.parse(x.updatedAt))))throw Error('เวลาบันทึกไม่ถูกต้อง');
  const check=x.counts.slice();
  for(let i=x.history.length-1;i>=0;i--){const h=x.history[i];if(!h||!Number.isInteger(h.index)||h.index<0||h.index>6||![1,-1].includes(h.delta)||typeof h.at!=='string'||!Number.isFinite(Date.parse(h.at)))throw Error('ประวัติไม่ถูกต้อง');check[h.index]-=h.delta;if(!countOK(check[h.index]))throw Error('ประวัติไม่สัมพันธ์กับคะแนน');}
  return {version:1,title:x.title.trim(),place:x.place.trim(),date:x.date,names:x.names.map(n=>n.trim()),counts:x.counts.slice(),closed:x.closed,history:x.history.map(h=>({index:h.index,delta:h.delta,at:h.at})),revision:x.revision,updatedAt:x.updatedAt};
 }
 const ready=s=>!!(s.title&&s.date&&s.place&&s.names.some(Boolean));
 function change(s,index,delta){if(!ready(s)||s.closed)throw Error('ยังไม่พร้อมนับหรือปิดการนับแล้ว');if(!Number.isInteger(index)||index<0||index>6||![1,-1].includes(delta)||(index<5&&!s.names[index]))throw Error('ประเภทคะแนนไม่ถูกต้อง');if(!countOK(s.counts[index]+delta))throw Error('คะแนนต้องอยู่ระหว่าง 0 ถึง 999,999');s.counts[index]+=delta;s.history.push({index,delta,at:new Date().toISOString()});if(s.history.length>10000)s.history.shift();}
 function undo(s){if(s.closed||!s.history.length)throw Error('ไม่มีรายการให้ย้อนกลับ');const h=s.history.pop();s.counts[h.index]-=h.delta;}
 const totals=s=>({valid:s.counts.slice(0,5).reduce((a,b)=>a+b,0),invalid:s.counts[5],abstain:s.counts[6],total:s.counts.reduce((a,b)=>a+b,0)});
 const entries=s=>[...s.names.map((name,i)=>({number:i+1,name,count:s.counts[i],index:i})).filter(r=>r.name),{number:'—',name:'บัตรเสีย',count:s.counts[5],index:5},{number:'—',name:'ไม่ประสงค์เลือกผู้ใด',count:s.counts[6],index:6}];
 root.VoteCore={fresh,validate,ready,change,undo,totals,entries};
})(typeof module!=='undefined'?module.exports:window);

const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const ctx=vm.createContext({C:{entries:s=>s},state:[],esc:s=>s,fmt:String});
vm.runInContext(source.slice(source.indexOf('function tally('),source.indexOf('function render()')),ctx);
function verify(html,n){
 const counts=[...html.matchAll(/data-count="(\d+)"/g)].map(m=>+m[1]);
 assert.equal(counts.length,Math.ceil(n/50));
 assert.equal(counts.reduce((a,b)=>a+b,0),n);
 counts.forEach((v,i)=>assert.equal(v,i<counts.length-1?50:n%50||50));
 const paths=[...html.matchAll(/<path d="([^"]*)"/g)];
 assert.equal(paths.reduce((sum,m)=>sum+(m[1].match(/M/g)||[]).length,0),n);
 assert.ok(!html.includes('tally-note'));
}
for(const n of [0,1,4,5,49,50,51,99,100,101,151,1001,999999])verify(ctx.tally(n),n);
ctx.state=[{number:1,name:'One',count:151},{number:2,name:'Two',count:0}];
const report=ctx.reportRows();
assert.equal((report.match(/<tr>/g)||[]).length,5);
assert.ok(report.includes('151–151'));
assert.equal((report.match(/class="score">151</g)||[]).length,1);
verify(report,151);
console.log('PASS: all strokes preserved, 50 per line through 999999 votes, report continuation and zero rows');

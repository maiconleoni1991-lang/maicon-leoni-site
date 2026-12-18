const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const folder of ['docs','public']){
 const code=fs.readFileSync(folder+'/meu-ponto/app.js','utf8');
 const window={};
 vm.runInNewContext(code.replace('init();\n})();','window.api={blank,shiftEnd,expectedBreak,payrollForDay};\n})();'),{window,document:{getElementById:()=>({})},navigator:{},localStorage:{getItem:()=>null}});
 const {blank,shiftEnd,expectedBreak,payrollForDay}=window.api;
 const end=day=>new Date(shiftEnd(blank(day))).toTimeString().slice(0,5);
 assert.equal(end('2026-12-11'),'23:04');
 assert.equal(end('2026-12-12'),'18:30');
 assert.equal(expectedBreak('2026-12-10'),60);
 for(let i=14;i<=18;i++){
  const day='2026-12-'+i;
  assert.equal(expectedBreak(day),30);
  const r={...blank(day),entry_at:day+'T14:44',break_out_at:day+'T18:00',break_in_at:day+'T18:30',exit_at:day+'T23:26'};
  const x=payrollForDay(r);
  assert.equal(Math.round(x.workClock*60),492);
  assert.equal(Math.round(x.nightClock*60),86);
  assert.equal(x.he60Night,0);
  assert.ok(payrollForDay({...r,exit_at:day+'T23:36'}).he60Night>0);
 }
 for(const day of ['2026-12-19','2026-12-20']){
  assert.equal(expectedBreak(day),null);
  const x=payrollForDay({...blank(day),entry_at:day+'T10:00',exit_at:day+'T11:00'});
  assert.equal(Math.round(x.he60Day*60),day.endsWith('19')?60:0);
  assert.equal(Math.round(x.he100Day*60),day.endsWith('20')?60:0);
 }
}

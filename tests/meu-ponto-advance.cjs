"use strict";
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const nodes={};
const element=()=>({append(){},replaceChildren(){},addEventListener(){}});
const document={getElementById:id=>nodes[id]??=element(),createElement:element};
let salary=5000,adjustment={},html="",logged=false;
const window={MeuPontoContext:{
 user:()=>logged,month:()=>"2026-12",settings:()=>({monthly_salary:salary}),
 closing:()=>({start:"2026-11-21",end:"2026-12-20"}),rangeLabel:()=>"21 a 20",
 finance:()=>({extra60:400,extra100:300,nightValue:200,dsrHE:75,dsrNight:40,he60Hours:10,he100Hours:6,nightPaid:20}),
 isCustomRange:()=>false,refreshSession:async()=>{},token:()=>"",
 endpoint:async()=>[{month_start:"2026-12-01",...adjustment}],toast:m=>assert.fail(m)
},open:()=>({document:{open(){},write:s=>html=s,close(){}},focus(){}})};
vm.runInNewContext(fs.readFileSync("docs/meu-ponto/payroll.js","utf8"),{window,document});
const pay=window.MeuPontoPayroll;
(async()=>{
 const original=pay.calculate();
 assert.equal(original.advance,2000);
 assert.equal(original.gross,6015);
 assert.equal(original.deduct.filter(r=>r[0]==="204").length,1);
 assert.match(nodes.payDay20.textContent,/2.000,00/);
 pay.print();assert.match(html,/40% do salário-base/);assert.match(html,/2.000,00/);
 logged=true;adjustment={advance_amount:1200};await pay.reload();
 const manual=pay.calculate();
 assert.equal(manual.advance,1200);
 assert.equal(Math.round((manual.net-original.net)*100),80000);
 assert.equal(manual.inss,original.inss);assert.equal(manual.irrf.value,original.irrf.value);
 adjustment={advance_amount:0,base_salary_override:2100};await pay.reload();
 assert.equal(pay.calculate().advance,840);
 adjustment={};salary=6000.02;await pay.reload();assert.equal(pay.calculate().advance,2400.01);
 console.log("Adiantamento e holerite OK");
})().catch(e=>{console.error(e);process.exitCode=1;});

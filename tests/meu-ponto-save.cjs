"use strict";
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const nodes={},element=id=>({id,value:"",checked:false,handlers:{},addEventListener(k,f){this.handlers[k]=f},
 append(){},replaceChildren(){},focus(){},closest(){return {}},classList:{add(){},remove(){},toggle(){}}});
const $=id=>nodes[id]??=element(id);
const document={getElementById:$,createElement:()=>element(""),querySelectorAll:()=>[]};
const window={addEventListener(){}},saved={},storage=new Map();
let renewals=0,writes=0,refuse=false;
const reply=(v,status=200)=>({ok:status===200,status,text:async()=>JSON.stringify(v)});
const fetch=async(url,opt)=>{
 if(url.includes("refresh_token")){renewals++;return reply({msg:"Invalid Refresh Token"},400)}
 if(url.includes("grant_type=password"))return reply({user:{id:"demo"},access_token:"fresh",refresh_token:"new",expires_in:3600});
 const table=url.split("?")[0];
 if(opt.method==="GET")return reply(saved[table]?[saved[table]]:[]);
 writes++;if(refuse)return reply([]);
 saved[table]=JSON.parse(opt.body);return reply([saved[table]]);
};
const ctx=vm.createContext({window,document,fetch,navigator:{onLine:true},setTimeout(){},clearTimeout(){},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
const source=file=>fs.readFileSync("docs/meu-ponto/"+file+".js","utf8");
vm.runInContext(source("app").replace("init();\n})();",`
session={user:{id:"demo"},access_token:"expired",refresh_token:"expired",expires_at:1};
month="2026-12";
trackFinance($("financeForm"));trackFinance($("payAdjustForm"));
window.login=()=>doAuth("login");window.saveGeneral=savePayrollSettings;
window.change=m=>{month=m;window.MeuPontoPayroll.render()};
render=()=>window.MeuPontoPayroll.render();
})();`),ctx);
vm.runInContext(source("payroll"),ctx);
const pay=window.MeuPontoPayroll,event={preventDefault(){}};
const submit=()=>$("payAdjustForm").handlers.submit(event);
function edit(id,value,form="payAdjustForm"){
 $(id).value=value;$(form).handlers.input({target:$(id)});
}
(async()=>{
 pay.render();const net=pay.calculate().net;
 edit("payAdvance","R$ 2.464,50");edit("payOtherDeductions","12,50");
 await submit();assert.equal(writes,0);assert.equal(renewals,1);assert.match($("toast").textContent,/expirada/);
 $("email").value="demo@example.org";$("password").value="test-only";await window.login();
 assert.equal($("payOtherDeductions").value,"12,50");assert.equal($("payAdvance").value,"R$ 2.464,50");
 await submit();assert.equal(writes,1);assert.equal(pay.calculate().advance,2464.5);
 assert.equal(Math.round((net-pay.calculate().net)*100),1300);
 pay.reset();await pay.reload();assert.equal(pay.calculate().cfg.other_authorized_deductions,12.5);
 window.change("2026-11");assert.equal(pay.calculate().cfg.other_authorized_deductions,0);
 window.change("2026-12");
 for(const [id,bad] of Object.entries({payAdvance:"1,2,3",payOtherDeductions:"-1",payBaseOverride:"1000001",payTransportCost:"100001",payDependents:"1,5"})){
  const before=$(id).value;edit(id,bad);await submit();assert.equal(writes,1);edit(id,String(before));
 }
 edit("payDependents","2");edit("payTransportCost","55,95");edit("payBaseOverride","5.000,00");
 $("payTransportEnabled").checked=true;
 await submit();assert.equal(pay.calculate().cfg.transport_cost,55.95);assert.equal(pay.calculate().cfg.dependents,2);
 assert.equal(pay.calculate().cfg.transport_enabled,true);assert.equal(pay.calculate().cfg.base_salary_override,5000);
 edit("payAdvance","");await submit();assert.equal(pay.calculate().advance,2000);
 refuse=true;edit("payOtherDeductions","9,00");await submit();assert.match($("toast").textContent,/não confirmou/);
 assert.equal(pay.calculate().cfg.other_authorized_deductions,12.5);refuse=false;
 for(const [id,v] of Object.entries({monthlySalary:"6.000,50",hourDivisor:"220",nightRate:"35,50",extra60Rate:"60",extra100Rate:"100"}))edit(id,v,"financeForm");
 await window.saveGeneral(event);assert.equal(window.MeuPontoContext.settings().monthly_salary,6000.5);
 assert.equal(window.MeuPontoContext.settings().night_rate_pct,35.5);
 console.log("Sessão, ajustes, gravação, releitura e isolamento por mês OK");
})().catch(e=>{console.error(e);process.exitCode=1;});

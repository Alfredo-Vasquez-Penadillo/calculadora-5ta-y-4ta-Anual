
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const employers=[{id:'adm',name:'Empleador 1'},{id:'asia',name:'Empleador 2'},{id:'pan',name:'Empleador 3'}];
const regimes={general:{factor:1,note:'Régimen general: remuneración computable ÷ 6 × meses completos del semestre.'},small:{factor:.5,note:'Pequeña empresa MYPE: remuneración computable ÷ 6 × meses completos × 50%.'},micro:{factor:0,note:'Microempresa MYPE: no corresponde gratificación legal ni bonificación extraordinaria.'}};
const healthCoverage={essalud:{rate:.09,label:'EsSalud'},eps:{rate:.0675,label:'EPS'}};
const fmt=new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN',minimumFractionDigits:2});
const number=id=>Math.max(0,Number.parseFloat(document.getElementById(id).value)||0);
function selectOptions(){employers.forEach(({id})=>{const select=document.getElementById(`${id}-start`);select.innerHTML=months.map((month,index)=>`<option value="${index+1}">${month}</option>`).join('');select.value=id==='pan'?'7':'1'})}
function buildMonthlyInputs(){employers.forEach(({id})=>{const panel=document.getElementById(`${id}-monthly-panel`);panel.innerHTML=`<p>Estos importes reemplazan la proyección uniforme para la renta anual. Para gratificaciones se usa la remuneración computable de junio (julio) y noviembre (diciembre). <button type="button" data-fill-months="${id}">Rellenar con remuneración uniforme</button></p><div class="months-grid">${months.map((month,index)=>`<label class="month-cell">${month.slice(0,3)}<input id="${id}-month-${index+1}" type="number" min="0" step="0.01" value="0" aria-label="${month}, ${id}"></label>`).join('')}</div>`})}
function fillMonthlyInputs(id){const salary=number(`${id}-salary`);const start=Number(document.getElementById(`${id}-start`).value);months.forEach((_,index)=>{document.getElementById(`${id}-month-${index+1}`).value=index+1>=start?salary:0})}
function calculate(){
const uit=number('uit'),familyAllowance=number('rmv')*.10;let fifthGross=0,withheld=0;
const details=employers.map(({id,name})=>{
const enteredName=document.getElementById(`${id}-name`).value.trim(),employerName=enteredName||name;
const salary=number(`${id}-salary`),start=Number(document.getElementById(`${id}-start`).value),monthsWorked=Math.max(0,13-start);
const regime=regimes[document.getElementById(`${id}-regime`).value],health=healthCoverage[document.getElementById(`${id}-health`).value];
const hasFamilyAllowance=document.getElementById(`${id}-family`).checked,useMonthly=document.getElementById(`${id}-monthly-mode`).checked,family=hasFamilyAllowance?familyAllowance:0,computablePay=salary+family;
const monthlyBase=months.map((_,index)=>number(`${id}-month-${index+1}`)),monthlyPay=monthlyBase.map(amount=>amount>0?amount+family:0);
const julyMonths=useMonthly?monthlyBase.slice(0,6).filter(amount=>amount>0).length:Math.max(0,Math.min(6,7-start));
const decMonths=useMonthly?monthlyBase.slice(6,12).filter(amount=>amount>0).length:Math.max(0,Math.min(6,13-Math.max(start,7)));
const julyBasis=useMonthly?monthlyPay[5]:computablePay,decBasis=useMonthly?monthlyPay[10]:computablePay;
const julyGrat=julyBasis/6*julyMonths*regime.factor,decGrat=decBasis/6*decMonths*regime.factor,julyBonus=julyGrat*health.rate,decBonus=decGrat*health.rate;
const julyTotal=julyGrat+julyBonus,decTotal=decGrat+decBonus,extras=julyTotal+decTotal;
const annual=(useMonthly?monthlyPay.reduce((sum,amount)=>sum+amount,0):computablePay*monthsWorked)+extras,retained=number(`${id}-withheld`);
fifthGross+=annual;withheld+=retained;
document.getElementById(`${id}-name-title`).textContent=employerName;document.getElementById(`${id}-monthly-panel`).classList.toggle('active',useMonthly);document.getElementById(`${id}-regime-note`).textContent=regime.note;document.getElementById(`${id}-family-amount`).textContent=hasFamilyAllowance?`+ ${fmt.format(family)} / mes`:`No incluido · ${fmt.format(familyAllowance)} disponible`;
document.getElementById(`${id}-july-total`).textContent=fmt.format(julyTotal);document.getElementById(`${id}-dec-total`).textContent=fmt.format(decTotal);
document.getElementById(`${id}-july-detail`).textContent=`${julyMonths} mes(es): gratificación ${fmt.format(julyGrat)} + ${health.label} ${(health.rate*100).toFixed(2)}%: ${fmt.format(julyBonus)}`;
document.getElementById(`${id}-dec-detail`).textContent=`${decMonths} mes(es): gratificación ${fmt.format(decGrat)} + ${health.label} ${(health.rate*100).toFixed(2)}%: ${fmt.format(decBonus)}`;
return{id,name:employerName,salary,annual}});
const fourthProfessional=number('fourth-professional'),fourthOther=number('fourth-other'),fourthDeduction=Math.min(fourthProfessional*.20,24*uit),fourthNet=Math.max(0,fourthProfessional-fourthDeduction+fourthOther),fourthWithheld=number('fourth-withheld');
withheld+=fourthWithheld;const gross=fifthGross+fourthNet,deduction=Math.min(7*uit,gross);
const deductibleExpenses=[{id:'expense-rent',output:'expense-rent-deductible',rate:.30},{id:'expense-food',output:'expense-food-deductible',rate:.15},{id:'expense-medical',output:'expense-medical-deductible',rate:.30},{id:'expense-professional',output:'expense-professional-deductible',rate:.30},{id:'expense-household',output:'expense-household-deductible',rate:1}];
const additionalBeforeCap=deductibleExpenses.reduce((sum,expense)=>{const deductible=number(expense.id)*expense.rate;document.getElementById(expense.output).textContent=fmt.format(deductible);return sum+deductible},0);
const additionalDeduction=Math.min(additionalBeforeCap,3*uit,Math.max(0,gross-deduction)),taxable=Math.max(0,gross-deduction-additionalDeduction);
const brackets=[{uit:5,rate:.08,label:'Hasta 5 UIT'},{uit:15,rate:.14,label:'Más de 5 hasta 20 UIT'},{uit:15,rate:.17,label:'Más de 20 hasta 35 UIT'},{uit:10,rate:.20,label:'Más de 35 hasta 45 UIT'},{uit:Infinity,rate:.30,label:'Más de 45 UIT'}];
let remainder=taxable,annualTax=0;
const pieces=brackets.map((bracket,index)=>{const cap=bracket.uit===Infinity?Infinity:bracket.uit*uit,taxableHere=Math.min(remainder,cap),tax=taxableHere*bracket.rate;remainder=Math.max(0,remainder-taxableHere);annualTax+=tax;let limit;if(index===0)limit=`0 a ${fmt.format(5*uit)} · 5 UIT`;else if(bracket.uit===Infinity)limit=`Desde ${fmt.format(45*uit)} · sin tope`;else{const previous=[5,20,35,45][index-1],ending=previous+bracket.uit;limit=`${fmt.format(previous*uit)} a ${fmt.format(ending*uit)} · ${bracket.uit} UIT`}return{...bracket,taxableHere,tax,limit}});
const balance=annualTax-withheld,leader=details.reduce((highest,item)=>item.salary>highest.salary?item:highest,details[0]),now=new Date(),projectionMonth=now.getFullYear()===2026?now.getMonth()+1:9,remainingMonths=Math.max(1,13-projectionMonth),monthlySuggestion=Math.max(0,balance)/remainingMonths;
document.getElementById('fourth-net').textContent=fmt.format(fourthNet);document.getElementById('fourth-detail').textContent=`Ingreso individual ${fmt.format(fourthProfessional)} − deducción 20% ${fmt.format(fourthDeduction)} + otras rentas ${fmt.format(fourthOther)}`;document.getElementById('fifth-gross').textContent=fmt.format(fifthGross);document.getElementById('fourth-summary').textContent=fmt.format(fourthNet);document.getElementById('gross').textContent=fmt.format(gross);document.getElementById('deduction').textContent=`− ${fmt.format(deduction)}`;document.getElementById('additional-before-cap').textContent=fmt.format(additionalBeforeCap);document.getElementById('additional-deduction').textContent=`− ${fmt.format(additionalDeduction)}`;document.getElementById('taxable').textContent=fmt.format(taxable);document.getElementById('annual-tax').textContent=fmt.format(annualTax);document.getElementById('withheld').textContent=`− ${fmt.format(withheld)}`;
const balanceRow=document.getElementById('balance-row');balanceRow.className=`metric ${balance>.005?'positive':'negative'}`;document.getElementById('balance-label').textContent=balance>.005?'Saldo pendiente de retener':'Exceso de retenciones proyectado';document.getElementById('balance').textContent=fmt.format(Math.abs(balance));document.getElementById('leader').textContent=leader.name;document.getElementById('monthly-suggestion').textContent=fmt.format(monthlySuggestion);document.getElementById('months-note').textContent=balance>.005?`Saldo pendiente dividido entre ${remainingMonths} mes(es) restante(s), de ${months[projectionMonth-1]} a diciembre.`:'No se sugiere retención adicional: las retenciones acumuladas cubren el impuesto anual proyectado.';document.querySelectorAll('.employer-card').forEach(card=>card.classList.toggle('leader',card.dataset.id===leader.id&&leader.salary>0));document.getElementById('brackets').innerHTML=pieces.map(piece=>`<div class="bracket"><div class="bracket-rate">${(piece.rate*100).toFixed(0)}%</div><div class="bracket-limit">${piece.label}<br>${piece.limit}</div><div class="bracket-value">Base: ${fmt.format(piece.taxableHere)}</div><div class="bracket-tax">Impuesto: ${fmt.format(piece.tax)}</div></div>`).join('')
}
selectOptions();buildMonthlyInputs();employers.forEach(({id})=>fillMonthlyInputs(id));document.querySelectorAll('#calculatorView input,#calculatorView select').forEach(field=>{field.addEventListener('input',calculate);field.addEventListener('change',calculate)});document.querySelectorAll('[data-fill-months]').forEach(button=>button.addEventListener('click',()=>{fillMonthlyInputs(button.dataset.fillMonths);calculate()}));calculate();

;


function hideTrabajoViews(){
  ['portalView','trabajoView','calculatorView','laboralView','sunatView'].forEach(id=>{
    const e=document.getElementById(id); if(e)e.style.display='none';
  });
}
function showTrabajoHub(){
  hideTrabajoViews();
  document.getElementById('trabajoView').style.display='block';
  location.hash='trabajo';
  window.scrollTo(0,0);
}
function showLaboral(){
  hideTrabajoViews();
  document.getElementById('laboralView').style.display='block';
  location.hash='trabajo-laboral';
  window.scrollTo(0,0);
  initLaboralDefaults();
}
function showCalculator(){
  hideTrabajoViews();
  document.getElementById('calculatorView').style.display='block';
  location.hash='trabajo-renta';
  window.scrollTo(0,0);
}
function showPortal(){
  hideTrabajoViews();
  document.getElementById('portalView').style.display='block';
  if(location.hash) history.replaceState(null,'',location.pathname+location.search);
  window.scrollTo(0,0);
}
function filterPortal(){
  const q=document.getElementById('portalSearch').value.toLowerCase().trim();
  document.querySelectorAll('#portalCards .portal-card').forEach(c=>{
    c.style.display=(!q || c.dataset.name.includes(q))?'block':'none';
  });
}
document.addEventListener('DOMContentLoaded',()=>{
  if(location.hash==='#trabajo-renta') showCalculator();
  else if(location.hash==='#trabajo-laboral' || location.hash==='#laboral') showLaboral();
  else if(location.hash==='#trabajo') showTrabajoHub();
  else if(location.hash==='#calculadora') showCalculator();
  else if(location.hash==='#sunat') showSunat();
});
;

const LAB_FMT=new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN',minimumFractionDigits:2});
const labMoney=n=>LAB_FMT.format(Number(n)||0);
const labDate=v=>v?new Date(v+'T00:00:00'):null;
const SBS_AFP={
  habitat:{name:'Hábitat',flow:1.47,balance:1.25,insurance:1.37},
  integra:{name:'Integra',flow:1.55,balance:0.78,insurance:1.37},
  prima:{name:'Prima',flow:1.60,balance:1.25,insurance:1.37},
  profuturo:{name:'Profuturo',flow:1.69,balance:0.68,insurance:1.37}
};
function fullMonths(a,b){if(!a||!b||b<a)return 0;let y=a.getFullYear(),m=a.getMonth(),n=0;while(true){const first=new Date(y,m,1),last=new Date(y,m+1,0);if(first>=a&&last<=b)n++;if(last>=b)break;m++;if(m>11){m=0;y++}}return n}
function daysInclusive(a,b){return a&&b&&b>=a?Math.floor((b-a)/86400000)+1:0}
function bonusRate(){return document.getElementById('lab-health').value==='eps'?.0675:.09}
function pensionRate(){
 const p=document.getElementById('lab-pension').value;
 if(p==='onp') return .13;
 if(p==='afp'){
   const a=SBS_AFP[document.getElementById('lab-afp').value]||SBS_AFP.habitat;
   const mode=document.getElementById('lab-afp-mode')?.value||'mixta';
   return mode==='flujo' ? (.10+(a.flow+a.insurance)/100) : .1137;
 }
 return 0;
}
function updateAFPNote(){
 const a=SBS_AFP[document.getElementById('lab-afp').value]||SBS_AFP.habitat;
 const mode=document.getElementById('lab-afp-mode')?.value||'mixta';
 const el=document.getElementById('lab-afp-rate-note');
 if(!el) return;
 if(mode==='flujo'){
   el.innerHTML=`<a href="https://www.sbs.gob.pe/app/spp/empleadores/comisiones_spp/Paginas/comision_prima.aspx" target="_blank" rel="noopener">SBS · agosto 2026</a>: <b>${a.name}</b> · 10% aporte + ${a.flow.toFixed(2)}% comisión flujo + ${a.insurance.toFixed(2)}% seguro = <b>${(10+a.flow+a.insurance).toFixed(2)}%</b> de retención.`;
 }else{
   el.innerHTML=`<a href="https://www.sbs.gob.pe/app/spp/empleadores/comisiones_spp/Paginas/comision_prima.aspx" target="_blank" rel="noopener">SBS · agosto 2026</a>: <b>${a.name}</b> · esquema mixto/saldo: <b>10% aporte + 1.37% seguro = 11.37%</b> de retención mensual. Comisión sobre saldo ${a.balance.toFixed(2)}% anual; no se suma a la retención mensual.`;
 }
}
function updateResidenceBox(){
 const on=document.getElementById('lab-residence').checked;
 document.getElementById('lab-residence-box').innerHTML=on
 ? '<strong>Con residencia:</strong> el empleador debe proporcionar alojamiento adecuado y alimentación adecuada conforme a la modalidad pactada. Son condiciones de trabajo y <b>no forman parte de la remuneración</b>.'
 : '<strong>Sin residencia:</strong> la persona trabajadora no reside en el domicilio del empleador. Si marcas <b>Con residencia</b>, se activan las condiciones de alojamiento y alimentación adecuadas como condiciones de trabajo.';
 const mode=document.getElementById('con-mode'); if(mode) mode.value=on?'res':'sinres';
}
function updateBonusLabel(){
 const cb=document.getElementById('lab-include-bonus');
 if(!cb) return;
 const on=cb.checked;
 const parent=cb.parentElement;
 if(!parent) return;
 const textNode=[...parent.childNodes].find(n=>n.nodeType===3 && n.textContent.trim());
 if(textNode) textNode.textContent=on?' Bonificación extraordinaria incluida':' Bonificación extraordinaria excluida';
}
function benefitData(){
 const salary=+document.getElementById('lab-salary').value||0;
 const rmv=+document.getElementById('lab-rmv').value||0;
 const fam=document.getElementById('lab-family').checked?rmv*.10:0;
 const regular=+document.getElementById('lab-regular').value||0;
 const rem=salary+fam+regular;
 const start=labDate(document.getElementById('lab-start').value),end=labDate(document.getElementById('lab-end').value);
 const hours=+document.getElementById('lab-hours').value||0;
 const health=bonusRate(),pRate=pensionRate(),pension=rem*pRate,ess=rem*.09;
 const day=rem/30,hour=hours?day/hours:0;
 const ot25=(+document.getElementById('lab-ot25').value||0)*hour*1.25;
 const ot35=(+document.getElementById('lab-ot35').value||0)*hour*1.35;
 let julMonths=0,decMonths=0;
 if(start&&end){
   const julEnd=new Date(end.getFullYear(),5,30),decStart=new Date(end.getFullYear(),6,1);
   if(start<=julEnd) julMonths=fullMonths(start,end<julEnd?end:julEnd);
   const dStart=start>decStart?start:decStart;
   if(dStart<=end) decMonths=fullMonths(dStart,end);
 }
 const grJul=rem*julMonths/6,grDec=rem*decMonths/6;
 const includeBonus=document.getElementById('lab-include-bonus').checked;
 const bonJul=includeBonus?grJul*health:0,bonDec=includeBonus?grDec*health:0;
 const prevGrati=+document.getElementById('lab-prev-grati').value||0;
 const ctsEligible=document.getElementById('lab-cts-eligible').checked;
 // CTS: el usuario confirma la elegibilidad con la casilla. La jornada
 // promedio >= 4 h/día se informa como condición legal, pero no debe bloquear
 // el cálculo cuando el campo de horas aún está vacío.
 // Mayo: semestre noviembre-abril. Noviembre: semestre mayo-octubre.
 // Se prorratea por meses completos efectivamente laborados en cada semestre.
 let ctsMay=0, ctsNov=0;
 if(ctsEligible && start && end){
   const maySemStart=new Date(end.getFullYear()-1,10,1);
   const maySemEnd=new Date(end.getFullYear(),3,30);
   const mayStart=start>maySemStart?start:maySemStart;
   const mayEnd=end<maySemEnd?end:maySemEnd;
   const mayMonths=mayStart<=mayEnd?fullMonths(mayStart,mayEnd):0;
   if(mayMonths>0){
     ctsMay=(rem+prevGrati/6)*mayMonths/12;
   }

   const novSemStart=new Date(end.getFullYear(),4,1);
   const novSemEnd=new Date(end.getFullYear(),9,31);
   const novStart=start>novSemStart?start:novSemStart;
   const novEnd=end<novSemEnd?end:novSemEnd;
   const novMonths=novStart<=novEnd?fullMonths(novStart,novEnd):0;
   if(novMonths>0){
     ctsNov=(rem+grJul/6)*novMonths/12;
   }
 }
 const ctsAnnual=ctsMay+ctsNov;
 const vac=rem,holiday=document.getElementById('lab-holiday').checked?day*2:0;
 return {rem,fam,ess,pension,grJul,grDec,bonJul,bonDec,ctsMay,ctsNov,ctsAnnual,vac,ot25,ot35,holiday,includeBonus};
}
function calculateBenefits(){
 updateAFPNote();updateResidenceBox();updateBonusLabel();
 const d=benefitData();
 [['lab-rem',d.rem],['lab-essalud',d.ess],['lab-pension-out',d.pension],['lab-cost',d.rem+d.ess],['lab-grati-jul',d.grJul],['lab-bonus-jul',d.bonJul],['lab-grati-dec',d.grDec],['lab-bonus-dec',d.bonDec],['lab-cts',d.ctsAnnual],['lab-vac',d.vac],['lab-overtime',d.ot25+d.ot35],['lab-holiday-out',d.holiday],['lab-cts-may',d.ctsMay],['lab-cts-nov',d.ctsNov],['lab-july-total',d.grJul+d.bonJul],['lab-dec-total',d.grDec+d.bonDec]].forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.textContent=labMoney(v);});
 document.getElementById('lab-cost-salary').textContent=labMoney(d.rem*12);
 document.getElementById('lab-cost-health').textContent=labMoney(d.ess*12);
 document.getElementById('lab-cost-grati').textContent=labMoney(d.grJul+d.grDec);
 document.getElementById('lab-cost-bonus').textContent=labMoney(d.bonJul+d.bonDec);
 document.getElementById('lab-cost-cts').textContent=labMoney(d.ctsAnnual);
 document.getElementById('lab-cost-vac').textContent=labMoney(d.vac);
 document.getElementById('lab-cost-total').textContent=labMoney(d.rem*12+d.ess*12+d.grJul+d.grDec+d.bonJul+d.bonDec+d.ctsAnnual+d.vac+d.ot25+d.ot35+d.holiday);

  updateMiniPlanilla();
}
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]))}
function initLaboralDefaults(){
 const today=new Date().toISOString().slice(0,10);
 ['bol-paydate','con-sign'].forEach(id=>{const e=document.getElementById(id);if(e&&!e.value)e.value=today});
 if(!document.getElementById('lab-prev-grati').value)document.getElementById('lab-prev-grati').value=document.getElementById('lab-salary').value;
 updateResidenceBox();updateBonusLabel();calculateBenefits();generateBoleta();generateContrato();calculateLiquidacion();
}
document.querySelectorAll('[data-lab-tab]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-lab-tab]').forEach(b=>b.classList.toggle('active',b===btn));document.querySelectorAll('.lab-panel').forEach(p=>p.classList.remove('active'));document.getElementById('lab-'+btn.dataset.labTab).classList.add('active')}));
document.querySelectorAll('#lab-beneficios input,#lab-beneficios select').forEach(e=>{e.addEventListener('input',calculateBenefits);e.addEventListener('change',calculateBenefits)});
document.getElementById('lab-residence').addEventListener('change',()=>{updateResidenceBox();generateContrato()});

function generateBoleta(){
 const g=id=>document.getElementById(id).value||'________________';const basic=+document.getElementById('bol-basic').value||0,ot=+document.getElementById('bol-ot').value||0,other=+document.getElementById('bol-other').value||0,deduct=+document.getElementById('bol-deduct').value||0,total=basic+ot+other;
 document.getElementById('boletaContent').innerHTML=`<h1 style="text-align:center;font-size:18px">BOLETA DE PAGO DE LA PERSONA TRABAJADORA DEL HOGAR</h1><table class="lab-table"><tr><th colspan="2">DATOS DE LA PERSONA EMPLEADORA DEL HOGAR</th></tr><tr><td><b>Nombre:</b> ${esc(g('bol-employer'))}<br><b>Domicilio:</b> ${esc(g('bol-address'))}</td><td><b>Documento:</b> ${esc(g('bol-employer-id'))}</td></tr><tr><th colspan="2">DATOS DE LA PERSONA TRABAJADORA DEL HOGAR</th></tr><tr><td><b>Nombre:</b> ${esc(g('bol-worker'))}<br><b>Fecha de ingreso:</b> ${esc(g('bol-start'))}</td><td><b>Documento:</b> ${esc(g('bol-worker-id'))}<br><b>Sistema de pensiones:</b> ${esc(g('bol-pension'))}</td></tr><tr><th colspan="2">PERIODICIDAD DEL PAGO Y PERIODO</th></tr><tr><td>${esc(g('bol-period'))}</td><td>${esc(g('bol-from'))} al ${esc(g('bol-to'))}</td></tr><tr><th>INGRESOS</th><th>DEDUCCIONES / APORTACIONES</th></tr><tr><td>Remuneración básica: ${labMoney(basic)}<br>Horas extras: ${labMoney(ot)}<br>Otros conceptos: ${labMoney(other)}<br><b>TOTAL: ${labMoney(total)}</b></td><td>Pensiones: ${labMoney(deduct)}<br>EsSalud 9% empleador: ${labMoney(basic*.09)}<br><b>TOTAL A PAGAR: ${labMoney(total-deduct)}</b></td></tr></table><div class="lab-sign"><div>____________________________<br>Persona empleadora</div><div>____________________________<br>Persona trabajadora del hogar</div></div><p style="text-align:center"><b>Fecha de pago:</b> ${esc(g('bol-paydate'))}</p>`;
}
function generateContrato(){
 const g=id=>document.getElementById(id).value||'________________';
 const mode=g('con-mode'),term=g('con-term'),w=g('con-worker'),wid=g('con-worker-id'),wa=g('con-worker-address'),wn=g('con-worker-nationality'),wb=g('con-worker-birth'),ws=g('con-worker-sex'),wm=g('con-worker-marital'),wj=g('con-worker-job'),bg=g('con-background'),e=g('con-employer'),eid=g('con-employer-id'),ea=g('con-address'),en=g('con-employer-nationality'),eb=g('con-employer-birth'),es=g('con-employer-sex'),em=g('con-employer-marital'),ej=g('con-employer-job'),sign=g('con-sign'),start=g('con-start'),end=g('con-end'),salary=+g('con-salary')||0,pay=g('con-pay'),method=g('con-method'),bank=g('con-bank'),account=g('con-account'),hours=g('con-hours'),wh=g('con-weekhours'),hin=g('con-in'),hout=g('con-out'),rest=g('con-rest'),cause=g('con-cause'),other=g('con-other'),edu=g('con-education');
 const tasks=[['Limpieza/Mantenimiento/cuidado del hogar','task-clean'],['Cocina/ayudante de cocina','task-cook'],['Lavado/planchado de ropa u otros similares','task-laundry'],['Asistencia/cuidado de niñas/os y adolescentes y/o adultas mayores y/o personas enfermas y/o personas con discapacidad y/o otras personas dependientes del hogar y/o mascotas domésticas','task-care'],['Otros','task-other']].filter(x=>document.getElementById(x[1]).checked).map(x=>'☒ '+x[0]).join('<br>')||'☐ Ninguna seleccionada';
 const modality=mode==='res'?'prestación de servicios con residencia':mode==='parcial'?'prestación de servicios a tiempo parcial sin residencia':'prestación de servicios sin residencia';
 const fixed=term==='fijo'?`<p><b>Fecha de término:</b> ${esc(end)}. <b>Causa objetiva:</b> ${esc(cause)}</p>`:'<p><b>Fecha de término:</b> Contrato a plazo indeterminado.</p>';
 const residence=mode==='res'?`<div class="clause"><h2>Quinta.- Modalidad con residencia</h2><p>La modalidad de prestación es con residencia. La persona empleadora se obliga a otorgar alojamiento adecuado, que asegure la dignidad de la persona trabajadora del hogar, y alimentación adecuada conforme a la modalidad pactada. Estas condiciones de trabajo no forman parte de la remuneración.</p><p>La persona trabajadora disfrutará del descanso diario mínimo y del descanso semanal obligatorio conforme a la normativa aplicable.</p></div>`:'';
 const partial=mode==='parcial'?`<div class="clause"><h2>Modalidad a tiempo parcial</h2><p>La prestación se realiza a tiempo parcial sin residencia. La remuneración pactada se determina de manera proporcional a la jornada, respetando la unidad mínima vinculada a la RMV.</p></div>`:'';
 document.getElementById('contractContent').innerHTML=`<h1>CONTRATO DE TRABAJO DEL HOGAR</h1>
 <h2>DATOS DE LA PERSONA TRABAJADORA DEL HOGAR</h2><p><b>Nombre(s) y apellido(s):</b> ${esc(w)}</p><p><b>Domicilio actual:</b> ${esc(wa)}</p><p><b>Documento de identidad:</b> ${esc(wid)} · <b>Nacionalidad:</b> ${esc(wn)} · <b>Fecha de nacimiento:</b> ${esc(wb)}</p><p><b>Sexo:</b> ${esc(ws)} · <b>Estado civil:</b> ${esc(wm)} · <b>Profesión u oficio:</b> ${esc(wj)}</p><p><b>Antecedentes:</b> ${esc(bg)}</p>
 <h2>DATOS DE LA PERSONA EMPLEADORA</h2><p><b>Nombre(s) y apellido(s):</b> ${esc(e)}</p><p><b>Domicilio:</b> ${esc(ea)}</p><p><b>Documento de identidad:</b> ${esc(eid)} · <b>Nacionalidad:</b> ${esc(en)} · <b>Fecha de nacimiento:</b> ${esc(eb)}</p><p><b>Sexo:</b> ${esc(es)} · <b>Estado civil:</b> ${esc(em)} · <b>Profesión u oficio:</b> ${esc(ej)}</p>
 <h2>FECHAS Y MODALIDAD</h2><p><b>Fecha de firma:</b> ${esc(sign)} · <b>Fecha de inicio:</b> ${esc(start)} · <b>Modalidad:</b> ${esc(modality)}</p>${fixed}
 <div class="clause"><h2>Primera.- Lugar de prestación</h2><p>La persona trabajadora del hogar realizará las labores acordadas en el/los siguiente(s) domicilio(s): <b>${esc(ea)}</b>.</p></div>
 <div class="clause"><h2>Segunda.- Labores contratadas</h2><p>La persona empleadora contrata los servicios de la persona trabajadora del hogar para realizar las labores que se detallan:</p><p>${tasks}</p></div>
 <div class="clause"><h2>Tercera.- Remuneración, oportunidad y modalidad de pago</h2><p>La persona trabajadora del hogar recibirá una remuneración de <b>${labMoney(salary)}</b>, pagada en forma <b>${esc(pay)}</b> mediante <b>${esc(method)}</b>. Banco: ${esc(bank)}. Número de cuenta/CCI: ${esc(account)}.</p><p>La persona empleadora emitirá y entregará la boleta de pago con los conceptos remunerativos, retenciones y aportaciones que correspondan.</p></div>
 <div class="clause"><h2>Cuarta.- Jornada, horario, descanso y sobretiempo</h2><p>La jornada ordinaria es de <b>${esc(hours)} horas diarias</b>, totalizando <b>${esc(wh)} horas semanales</b>. Horario: <b>${esc(hin)}</b> a <b>${esc(hout)}</b>. Descanso semanal: <b>${esc(rest)}</b>.</p><p>El trabajo en horas extraordinarias y en días feriados se regirá por las sobretasas y reglas legales aplicables.</p></div>${residence}${partial}
 <div class="clause"><h2>Beneficios laborales</h2><p>Corresponden gratificaciones de julio y diciembre, CTS, vacaciones, descansos remunerados y demás beneficios de la Ley N.º 31047 y su Reglamento. La bonificación extraordinaria se determina según la cobertura de salud aplicable.</p></div>
 <div class="clause"><h2>Seguridad social y pensiones</h2><p>La persona empleadora realiza las afiliaciones, aportes y retenciones que correspondan a EsSalud y al sistema pensionario elegido.</p></div>
 <div class="clause"><h2>Seguridad y salud en el trabajo</h2><p>La persona empleadora proporcionará los implementos, equipos, uniformes, herramientas y condiciones necesarias para garantizar la seguridad y salud en el trabajo.</p></div>
 <div class="clause"><h2>Educación</h2><p>Facilidades educativas acordadas: <b>${esc(edu)}</b>.</p></div>
 <div class="clause"><h2>Registro y normativa</h2><p>El contrato se celebra por duplicado y se registra en el aplicativo del MTPE dentro del plazo legal. Se aplican la Ley N.º 31047, su Reglamento y normas complementarias.</p></div>
 <div class="lab-sign"><div>____________________________<br>LA PERSONA EMPLEADORA</div><div>____________________________<br>LA PERSONA TRABAJADORA DEL HOGAR</div></div>
 <p style="font-size:10px;margin-top:25px">Documento generado automáticamente por ALVAPEN. Revisar los datos antes de firmar.</p>`;
}
function printContractOnly(){generateContrato();document.body.classList.add('print-contract-only');window.print();setTimeout(()=>document.body.classList.remove('print-contract-only'),500)}
function calculateLiquidacion(){
 const reason=document.getElementById('liq-reason').value,salary=+document.getElementById('liq-salary').value||0,rmv=+document.getElementById('liq-rmv').value||0,fam=document.getElementById('liq-family').checked?rmv*.10:0,rem=salary+fam,start=labDate(document.getElementById('liq-start').value),end=labDate(document.getElementById('liq-end').value),lastG=+document.getElementById('liq-lastgrati').value||0,ctsPaid=+document.getElementById('liq-cts-paid').value||0,vacUsed=+document.getElementById('liq-vac-used').value||0,daysPay=+document.getElementById('liq-days-pay').value||0;
 if(!start||!end||end<start){
   [['liq-pay',0],['liq-grati',0],['liq-cts-out',0],['liq-vac',0],['liq-indemnity-out',0],['liq-total',0],['liq-b-pay',0],['liq-b-grati',0],['liq-b-bonus',0],['liq-b-cts',0],['liq-b-vac',0],['liq-b-ind',0]].forEach(([id,v])=>{const e=document.getElementById(id);if(e)e.textContent=labMoney(v);});
   const status=document.getElementById('liq-indemnity-status'); if(status) status.innerHTML='<strong>Completa las fechas de inicio y cese</strong> para calcular la liquidación.';
   const ind=document.getElementById('liq-indemnity'); if(ind) ind.disabled=reason!=='despido';
   return;
 }
 const semStart=end.getMonth()<=5?new Date(end.getFullYear(),0,1):new Date(end.getFullYear(),6,1),gs=start>semStart?start:semStart,gm=fullMonths(gs,end),grati=rem*gm/6,bonus=grati*bonusRate();
 let ps;if(end.getMonth()<=3)ps=new Date(end.getFullYear()-1,10,1);else if(end.getMonth()<=9)ps=new Date(end.getFullYear(),4,1);else ps=new Date(end.getFullYear(),10,1);if(start>ps)ps=start;
 const pd=daysInclusive(ps,end),cm=Math.floor(pd/30),cd=pd%30,ctsBase=rem+lastG/6,cts=Math.max(0,ctsBase/12*cm+ctsBase/360*cd-ctsPaid);
 const sd=daysInclusive(start,end),vacDays=Math.max(0,sd/360*30-vacUsed),vac=rem/30*vacDays,pay=rem/30*daysPay;
 const eligible=reason==='despido'&&document.getElementById('liq-indemnity').checked;
 let ind=0;if(eligible){const years=Math.floor(sd/360),rest=sd-years*360;ind=Math.min(12*rem,1.5*rem*(years+Math.floor(rest/30)/12+(rest%30)/360))}
 const total=pay+grati+bonus+cts+vac+ind;
 [['liq-pay',pay],['liq-grati',grati+bonus],['liq-cts-out',cts],['liq-vac',vac],['liq-indemnity-out',ind],['liq-total',total],['liq-b-pay',pay],['liq-b-grati',grati],['liq-b-bonus',bonus],['liq-b-cts',cts],['liq-b-vac',vac],['liq-b-ind',ind]].forEach(([id,v])=>document.getElementById(id).textContent=labMoney(v));
 const status=document.getElementById('liq-indemnity-status');
 status.innerHTML=eligible?`<strong>Indemnización incluida:</strong> ${labMoney(ind)}. El monto se calcula a razón de 1.5 remuneraciones por año de servicios, con la proporcionalidad aplicable y tope de 12 remuneraciones.`:reason==='despido'?'<strong>Despido arbitrario seleccionado, pero la casilla de indemnización está desmarcada.</strong> El monto no se suma al total.':'<strong>Sin indemnización por despido arbitrario.</strong> Para renuncia, mutuo acuerdo, plazo o causa justa no se incorpora esta indemnización.';
 document.getElementById('liq-indemnity').disabled=reason!=='despido';
}
document.querySelectorAll('#lab-liquidacion input,#lab-liquidacion select').forEach(e=>{e.addEventListener('input',calculateLiquidacion);e.addEventListener('change',calculateLiquidacion)});
document.getElementById('liq-reason').addEventListener('change',calculateLiquidacion);

;

/* ALVAPEN V6 · AFP: distinguir comisión mixta/saldo de comisión sobre flujo */
(function(){
  const SBS_AFP = {
    habitat:{flujo:1.47,saldo:1.25,seguro:1.37},
    integra:{flujo:1.55,saldo:0.78,seguro:1.37},
    prima:{flujo:1.60,saldo:1.25,seguro:1.37},
    profuturo:{flujo:1.69,saldo:0.68,seguro:1.37}
  };

  function afpRate(){
    const mode=document.getElementById('lab-afp-mode')?.value || 'mixta';
    const afp=document.getElementById('lab-afp')?.value || 'habitat';
    const d=SBS_AFP[afp] || SBS_AFP.habitat;
    return mode==='mixta' ? (10+d.seguro)/100 : (10+d.seguro+d.flujo)/100;
  }

  function updateAFPInfo(){
    const mode=document.getElementById('lab-afp-mode')?.value || 'mixta';
    const afp=document.getElementById('lab-afp')?.value || 'habitat';
    const d=SBS_AFP[afp] || SBS_AFP.habitat;
    const box=document.getElementById('lab-afp-info');
    if(!box) return;
    if(mode==='mixta'){
      box.innerHTML='<b>Comisión mixta / saldo:</b> retención mensual = <b>10% aporte obligatorio + 1.37% prima de seguro = 11.37%</b>. '+
        'La comisión sobre saldo ('+d.saldo.toFixed(2)+'% anual para '+afp.charAt(0).toUpperCase()+afp.slice(1)+') no se suma al descuento mensual de la remuneración.';
    }else{
      box.innerHTML='<b>Comisión sobre remuneración (flujo):</b> retención mensual = <b>10% aporte + 1.37% prima + '+d.flujo.toFixed(2)+'% comisión = '+(10+d.seguro+d.flujo).toFixed(2)+'%</b>.';
    }
  }

  window.ALVAPEN_AFP_RATE = afpRate;
  window.ALVAPEN_UPDATE_AFP = updateAFPInfo;

  // Si la función original calcula la pensión usando lab-afp, interceptamos el resultado
  // después de su cálculo y reemplazamos el importe por la tasa correcta del esquema elegido.
  function fixPension(){
    const salary=parseFloat(document.getElementById('lab-salary')?.value)||0;
    const family=document.getElementById('lab-family')?.checked ? (parseFloat(document.getElementById('lab-rmv')?.value)||1230)*0.10 : 0;
    const regular=parseFloat(document.getElementById('lab-regular')?.value)||0;
    const rem=salary+family+regular;
    const mode=document.getElementById('lab-pension')?.value;
    if(mode!=='afp') return;
    const pension=rem*afpRate();
    const target=document.getElementById('lab-pension-result');
    if(target) target.textContent='S/ '+pension.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
    const info=document.getElementById('lab-afp-info');
    updateAFPInfo();
  }

  function bind(){
    ['lab-afp-mode','lab-afp','lab-pension'].forEach(id=>{
      const el=document.getElementById(id);
      if(!el || el.dataset.afpv6) return;
      el.dataset.afpv6='1';
      el.addEventListener('change',()=>{
        updateAFPInfo();
        setTimeout(fixPension,0);
      });
    });
    updateAFPInfo();
    setTimeout(fixPension,0);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind);
  else bind();
})();

;

/* ALVAPEN · Reparación de inicialización de la calculadora laboral V5 */
(function(){
  function runLaboral(){
    try{
      if(typeof calculateBenefits==='function') calculateBenefits();
      const statusBox=document.getElementById('lab-calc-status');
      if(statusBox) statusBox.style.display='none';
      if(typeof calculateLiquidacion==='function') calculateLiquidacion();
      if(typeof generateBoleta==='function') generateBoleta();
      if(typeof generateContrato==='function') generateContrato();
      if(typeof updateResidenceBox==='function') updateResidenceBox();
      if(typeof updateBonusLabel==='function') updateBonusLabel();
    }catch(err){
      console.error('ALVAPEN Laboral:', err);
      const box=document.getElementById('lab-calc-status');
      if(box){
        box.style.display='block';
        box.innerHTML='<b>No se pudo actualizar el cálculo.</b> Revisa los datos ingresados.';
      }
    }
  }

  function bindLaboral(){
    const ids = [
      'lab-salary','lab-family','lab-rmv','lab-start','lab-end','lab-hours',
      'lab-days','lab-health','lab-pension','lab-afp-mode','lab-afp','lab-regular','lab-prev-grati',
      'lab-ot25','lab-ot35','lab-residence','lab-include-bonus','lab-cts-eligible',
      'lab-holiday'
    ];
    ids.forEach(id=>{
      const el=document.getElementById(id);
      if(!el || el.dataset.alvapEnV5Bound) return;
      el.dataset.alvapEnV5Bound='1';
      el.addEventListener('input',runLaboral);
      el.addEventListener('change',runLaboral);
    });

    const liqIds=[
      'liq-reason','liq-salary','liq-rmv','liq-family','liq-start','liq-end',
      'liq-lastgrati','liq-cts-paid','liq-vac-used','liq-days-pay','liq-indemnity'
    ];
    liqIds.forEach(id=>{
      const el=document.getElementById(id);
      if(!el || el.dataset.alvapEnV5Bound) return;
      el.dataset.alvapEnV5Bound='1';
      el.addEventListener('input',runLaboral);
      el.addEventListener('change',runLaboral);
    });
  }

  function ensureStatusBox(){
    const panel=document.getElementById('lab-beneficios');
    if(panel && !document.getElementById('lab-calc-status')){
      const b=document.createElement('div');
      b.id='lab-calc-status';
      b.style.cssText='display:none;margin:12px 0;padding:10px 12px;border:1px solid #E6B8B8;border-radius:10px;background:#FFF7F7;color:#8A2D2D;font-size:13px;';
      const firstCard=panel.querySelector('.lab-card');
      if(firstCard) firstCard.prepend(b);
    }
  }

  function init(){
    ensureStatusBox();
    bindLaboral();
    runLaboral();
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',init);
  }else{
    init();
  }

  // Si se entra a la herramienta desde el portal, volver a ejecutar.
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#laboral') setTimeout(init,50);
  });

  // Funciones de controles que deben reaccionar inmediatamente.
  document.addEventListener('change',function(e){
    if(e.target && e.target.id==='lab-residence'){
      if(typeof updateResidenceBox==='function') updateResidenceBox();
      if(typeof generateContrato==='function') generateContrato();
    }
    if(e.target && e.target.id==='lab-include-bonus'){
      if(typeof updateBonusLabel==='function') updateBonusLabel();
      if(typeof calculateBenefits==='function') calculateBenefits();
    }
    if(e.target && e.target.id==='liq-indemnity'){
      if(typeof calculateLiquidacion==='function') calculateLiquidacion();
    }
  });
})();

;

(function(){
  function bootALVAPENLaboral(){
    try{
      if(typeof calculateBenefits==='function') calculateBenefits();
    }catch(e){
      console.error('ALVAPEN: error en cálculo de beneficios',e);
      const st=document.getElementById('lab-calc-status');
      if(st){st.style.display='block';st.textContent='Error en cálculo: '+e.message;}
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bootALVAPENLaboral);
  else bootALVAPENLaboral();
})();

;

/* ALVAPEN V10 · Impresión exclusiva del documento seleccionado */
(function(){
  function printOnly(selector, fallbackText){
    const target=document.querySelector(selector);
    if(!target){
      alert('No se encontró el documento para imprimir.');
      return;
    }
    document.body.classList.add('alvapen-print-document');
    document.body.setAttribute('data-print-target', selector);
    window.print();
    setTimeout(function(){
      document.body.classList.remove('alvapen-print-document');
      document.body.removeAttribute('data-print-target');
    }, 500);
  }

  window.printContractOnlyV10=function(){
    printOnly('#contract-output', 'Contrato');
  };

  window.printBoletaOnlyV10=function(){
    printOnly('#boleta-output', 'Boleta');
  };

  window.addEventListener('afterprint', function(){
    document.body.classList.remove('alvapen-print-document');
    document.body.removeAttribute('data-print-target');
  });
})();

;

/* ALVAPEN V11 · Imprimir únicamente la boleta */
function printBoletaOnlyV11(){
  const target=document.getElementById('boletaContent');
  if(!target){
    alert('Primero genera la boleta.');
    return;
  }
  if(!target.innerHTML.trim() && typeof generateBoleta==='function') generateBoleta();
  document.body.classList.add('print-boleta-only');
  window.print();
}
window.addEventListener('afterprint',()=>{
  document.body.classList.remove('print-boleta-only');
  document.body.classList.remove('print-contract-only');
});
window.addEventListener('afterprint',()=>document.body.classList.remove('print-boleta-only'));

;

function printContractOnlyV12(){
  if(typeof generateContrato==='function') generateContrato();
  const target=document.getElementById('contractContent');
  if(!target || !target.innerHTML.trim()){
    alert('Primero genera el contrato.');
    return;
  }
  document.body.classList.add('print-contract-only');
  window.print();
}

;

function goToRentaCalculator(){
  if(typeof showCalculator==='function'){
    showCalculator();
    setTimeout(()=>{
      const target=document.getElementById('calculatorView');
      if(target) target.scrollIntoView({behavior:'smooth',block:'start'});
    },80);
    return;
  }
  const target=document.getElementById('calculatorView');
  if(target) target.scrollIntoView({behavior:'smooth',block:'start'});
} 

function integrarHogarEnRenta(){
  const salary=Number(document.getElementById('lab-salary')?.value)||0;
  const rmv=Number(document.getElementById('lab-rmv')?.value)||1230;
  const family=document.getElementById('lab-family')?.checked;
  const start=document.getElementById('lab-start')?.value||'';
  if(!salary){
    alert('Primero ingresa la remuneración del trabajador del hogar.');
    return;
  }
  if(typeof showCalculator==='function') showCalculator();
  setTimeout(()=>{
    const slots=['adm','asia','pan'];
    let slot=slots.find(p=>!(Number(document.getElementById(p+'-salary')?.value)||0));
    if(!slot) slot='pan';
    const sal=document.getElementById(slot+'-salary');
    const fam=document.getElementById(slot+'-family');
    const famAmt=document.getElementById(slot+'-family-amount');
    const st=document.getElementById(slot+'-start');
    if(sal) sal.value=salary;
    if(fam) fam.checked=family;
    if(famAmt) famAmt.value=family ? (rmv*.10).toFixed(2) : '0';
    if(st && start) st.value=start.slice(0,7);
    if(typeof calculate==='function') calculate();
    const calc=document.getElementById('calculatorView');
    if(calc) calc.scrollIntoView({behavior:'smooth',block:'start'});
    alert('La remuneración del trabajador del hogar se incorporó como renta de quinta categoría. Revisa el empleador antes de continuar.');
  },120);
}
(function(){
  function bindChoices(){
    document.querySelectorAll('.alv-choice').forEach(btn=>{
      if(btn.dataset.v18) return;
      btn.dataset.v18='1';
      btn.addEventListener('click',()=>{
        document.querySelectorAll('.alv-choice').forEach(x=>x.classList.remove('active'));
        btn.classList.add('active');
        if(btn.dataset.choice==='renta') goToRentaCalculator();
      });
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bindChoices);
  else bindChoices();
})();

;

/* ALVAPEN V20 · Imprimir únicamente la liquidación */
function printLiquidacionOnlyV20(){
  const panel=document.getElementById('lab-liquidacion');
  if(!panel){
    alert('No se encontró la liquidación.');
    return;
  }
  if(typeof calculateLiquidacion==='function') calculateLiquidacion();
  document.body.classList.add('print-liquidacion-only');
  window.print();
}
window.addEventListener('afterprint',()=>{
  document.body.classList.remove('print-liquidacion-only');
});

;

/* ALVAPEN V21 · Mini planilla mensual */
function updateMiniPlanilla(){
  const n=id=>Number(document.getElementById(id)?.value)||0;
  const checked=id=>!!document.getElementById(id)?.checked;
  const salary=n('lab-salary');
  const family=checked('lab-family') ? n('lab-rmv')*.10 : 0;
  const regular=n('lab-regular');
  const overtime=n('lab-ot25')+n('lab-ot35');
  const bruto=salary+family+regular+overtime;

  const system=document.getElementById('lab-pension')?.value||'none';
  const mode=document.getElementById('lab-afp-mode')?.value||'mixta';
  const afpKey=document.getElementById('lab-afp')?.value||'habitat';
  const afp=(typeof SBS_AFP!=='undefined' ? SBS_AFP[afpKey] : null);

  let pensionRatePct=0;
  if(system==='onp'){
    pensionRatePct=13;
  }else if(system==='afp'){
    // Mixta/saldo: 10% aporte obligatorio + 1.37% seguro.
    // Flujo: 10% + 1.37% + comisión de flujo de la AFP.
    pensionRatePct=mode==='flujo'
      ? 10 + 1.37 + Number(afp?.flow||0)
      : 11.37;
  }
  const pension=bruto*pensionRatePct/100;
  const health=bruto*(document.getElementById('lab-health')?.value==='eps'?.0675:.09);
  const neto=bruto-pension;
  const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=labMoney(v);};
  set('pay-basic',salary);
  set('pay-family',family);
  set('pay-regular',regular);
  set('pay-overtime',overtime);
  set('pay-bruto',bruto);
  set('pay-bruto-detail',bruto);
  set('pay-pension',pension);
  set('pay-pension-detail',pension);
  set('pay-neto',neto);
  set('pay-neto-detail',neto);
  set('pay-essalud',health);

  const rate=document.getElementById('pay-pension-rate');
  if(rate) rate.textContent=pensionRatePct ? pensionRatePct.toFixed(2)+'%' : 'Sin retención';
}

;

(function(){
  function bindPlanillaTab(){
    document.querySelectorAll('.lab-tab[data-tab="planilla"]').forEach(btn=>{
      if(btn.dataset.planillaBound) return;
      btn.dataset.planillaBound='1';
      btn.addEventListener('click',function(){
        document.querySelectorAll('.lab-tab').forEach(x=>x.classList.remove('active'));
        document.querySelectorAll('.lab-panel').forEach(x=>x.classList.remove('active'));
        btn.classList.add('active');
        const p=document.getElementById('lab-planilla');
        if(p)p.classList.add('active');
        if(typeof updateMiniPlanilla==='function')updateMiniPlanilla();
      });
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindPlanillaTab);
  else bindPlanillaTab();
})();

;

(function(){
  function activatePlanilla(){
    document.querySelectorAll('.lab-tab').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.lab-panel').forEach(x=>x.classList.remove('active'));
    const btn=document.querySelector('.lab-tab[data-tab="planilla"]');
    const panel=document.getElementById('lab-planilla');
    if(btn)btn.classList.add('active');
    if(panel)panel.classList.add('active');
    if(typeof updateMiniPlanilla==='function')updateMiniPlanilla();
  }
  function bind(){
    const btn=document.querySelector('.lab-tab[data-tab="planilla"]');
    if(btn && !btn.dataset.boundV21){
      btn.dataset.boundV21='1';
      btn.addEventListener('click',activatePlanilla);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();

;

function printPlanillaOnlyV23(){
  const p=document.getElementById('lab-planilla');
  if(!p){alert('No se encontró la mini planilla.');return;}
  if(typeof updateMiniPlanilla==='function') updateMiniPlanilla();
  document.body.classList.add('print-planilla-only');
  window.print();
}
window.addEventListener('afterprint',()=>document.body.classList.remove('print-planilla-only'));

;

(function(){
  function bindPlanillaV23(){
    const btn=document.querySelector('.lab-tab[data-lab-tab="planilla"]');
    const panel=document.getElementById('lab-planilla');
    if(!btn || !panel || btn.dataset.v23bound) return;
    btn.dataset.v23bound='1';
    btn.addEventListener('click',function(){
      document.querySelectorAll('.lab-tab').forEach(x=>x.classList.remove('active'));
      document.querySelectorAll('.lab-panel').forEach(x=>x.classList.remove('active'));
      btn.classList.add('active');
      panel.classList.add('active');
      if(typeof updateMiniPlanilla==='function') updateMiniPlanilla();
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bindPlanillaV23);
  else bindPlanillaV23();
})();

;

function generateBoletaFromPlanillaV25(){
  const get=id=>document.getElementById(id);
  const val=id=>get(id)?.value||'';
  const num=id=>Number(val(id))||0;
  const checked=id=>!!get(id)?.checked;

  // Build/refresh the boleta from the same data used by the mini planilla.
  const map={
    'boleta-employer': val('boleta-employer') || '',
    'boleta-employer-doc': val('boleta-employer-doc') || '',
    'boleta-employer-address': val('boleta-employer-address') || '',
    'boleta-worker': val('boleta-worker') || '',
    'boleta-worker-doc': val('boleta-worker-doc') || '',
  };

  // Common field IDs used by the existing boleta form.
  const setIf=(id,v)=>{const e=get(id); if(e && v!==undefined) e.value=v;};

  // Pull names/IDs already entered in the Boleta tab if present; for payroll
  // amounts, always use the current Planilla calculation.
  const salary=num('lab-salary');
  const family=checked('lab-family') ? num('lab-rmv')*.10 : 0;
  const regular=num('lab-regular');
  const overtime=num('lab-ot25')+num('lab-ot35');
  const bruto=salary+family+regular+overtime;

  let pension=0;
  const sys=val('lab-pension');
  if(sys==='onp') pension=bruto*.13;
  else if(sys==='afp'){
    const a=(typeof SBS_AFP!=='undefined'?SBS_AFP[val('lab-afp')] : null);
    const mode=val('lab-afp-mode')||'mixta';
    pension=bruto*(mode==='flujo' ? .10+.0137+((a?.flow||0)/100) : .1137);
  }

  // Existing boleta controls: fill whichever are available.
  const candidate={
    'boleta-basic':salary,
    'boleta-overtime':overtime,
    'boleta-other':family+regular,
    'boleta-pension':pension,
    'boleta-essalud':bruto*.09
  };
  Object.entries(candidate).forEach(([id,v])=>setIf(id,Number(v).toFixed(2)));

  if(typeof generateBoleta==='function') generateBoleta();

  // Open the Boleta tab using the actual navigation attribute.
  const btn=document.querySelector('.lab-tab[data-lab-tab="boleta"]');
  if(btn) btn.click();

  setTimeout(()=>{
    const out=document.getElementById('boletaContent');
    if(out) out.scrollIntoView({behavior:'smooth',block:'start'});
  },80);
}

;

function generateBoletaFromPlanillaV27(){
  const q=id=>document.getElementById(id);
  const val=id=>q(id)?.value||'';
  const num=id=>Number(val(id))||0;
  const set=(id,v)=>{const e=q(id);if(e)e.value=v;};

  const salary=num('lab-salary');
  const family=q('lab-family')?.checked ? num('lab-rmv')*.10 : 0;
  const regular=num('lab-regular');
  const overtime=num('lab-ot25')+num('lab-ot35');
  const bruto=salary+family+regular+overtime;

  const system=val('lab-pension');
  const mode=val('lab-afp-mode')||'mixta';
  const afpKey=val('lab-afp')||'habitat';
  const afp=(typeof SBS_AFP!=='undefined'?SBS_AFP[afpKey]:null);
  let pension=0;
  let pensionLabel='Sin retención';
  if(system==='onp'){
    pension=bruto*.13;
    pensionLabel='ONP · 13%';
  }else if(system==='afp'){
    const rate=mode==='flujo'
      ? 10+1.37+Number(afp?.flow||0)
      : 11.37;
    pension=bruto*rate/100;
    pensionLabel='AFP · '+rate.toFixed(2)+'%';
  }

  set('bol-basic',salary.toFixed(2));
  set('bol-ot',overtime.toFixed(2));
  set('bol-other',(family+regular).toFixed(2));
  set('bol-deduct',pension.toFixed(2));
  set('bol-pension',pensionLabel);

  // Reuse the existing boleta renderer.
  if(typeof generateBoleta==='function') generateBoleta();

  const btn=document.querySelector('.lab-tab[data-lab-tab="boleta"]');
  if(btn) btn.click();
  setTimeout(()=>{
    const out=q('boletaContent');
    if(out) out.scrollIntoView({behavior:'smooth',block:'start'});
  },100);
}

;

(function(){
  const ids=['lab-salary','lab-family','lab-rmv','lab-regular','lab-ot25','lab-ot35','lab-health','lab-pension','lab-afp-mode','lab-afp'];
  function bind(){
    ids.forEach(id=>{
      const e=document.getElementById(id);
      if(!e || e.dataset.v26planilla) return;
      e.dataset.v26planilla='1';
      e.addEventListener('input',()=>{if(typeof updateMiniPlanilla==='function')updateMiniPlanilla();});
      e.addEventListener('change',()=>{if(typeof updateMiniPlanilla==='function')updateMiniPlanilla();});
    });
    if(typeof updateMiniPlanilla==='function') updateMiniPlanilla();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();

;

function printContractOnlyV27(){
  const panel=document.getElementById('lab-contrato');
  if(!panel){alert('No se encontró el contrato.');return;}
  if(typeof generateContract==='function') generateContract();
  document.body.classList.add('print-contract-only');
  window.print();
}

;

function printLiquidacionOnlyV27(){
  const panel=document.getElementById('lab-liquidacion');
  if(!panel){alert('No se encontró la liquidación.');return;}
  if(typeof calculateLiquidacion==='function') calculateLiquidacion();
  document.body.classList.add('print-liquidacion-only');
  window.print();
}

;

function generateBoletaFromPlanillaV27(){
  const q=id=>document.getElementById(id);
  const val=id=>q(id)?.value||'';
  const num=id=>Number(val(id))||0;
  const set=(id,v)=>{const e=q(id);if(e)e.value=v;};

  const salary=num('lab-salary');
  const family=q('lab-family')?.checked ? num('lab-rmv')*.10 : 0;
  const regular=num('lab-regular');
  const overtime=num('lab-ot25')+num('lab-ot35');
  const bruto=salary+family+regular+overtime;

  const system=val('lab-pension');
  const mode=val('lab-afp-mode')||'mixta';
  const afpKey=val('lab-afp')||'habitat';
  const afp=(typeof SBS_AFP!=='undefined'?SBS_AFP[afpKey]:null);
  let pension=0;
  let label='Sin retención';
  if(system==='onp'){pension=bruto*.13;label='ONP · 13%';}
  else if(system==='afp'){
    const rate=mode==='flujo'?10+1.37+Number(afp?.flow||0):11.37;
    pension=bruto*rate/100;label='AFP · '+rate.toFixed(2)+'%';
  }

  // Populate whichever boleta inputs exist in the current file.
  [['bol-basic',salary],['bol-ot',overtime],['bol-other',family+regular],
   ['bol-deduct',pension],['bol-pension',label]].forEach(([id,v])=>set(id,typeof v==='number'?v.toFixed(2):v));

  if(typeof generateBoleta==='function') generateBoleta();
  const btn=document.querySelector('.lab-tab[data-lab-tab="boleta"]');
  if(btn) btn.click();
}

;

(function(){
  function makeSheet(title, source){
    const old=document.getElementById('alvapen-print-sheet');
    if(old)old.remove();
    const sheet=document.createElement('div');
    sheet.id='alvapen-print-sheet';
    sheet.className='print-sheet';
    const content=document.createElement('div');
    if(typeof source==='string') content.innerHTML=source;
    else if(source) content.innerHTML=source.innerHTML;
    sheet.appendChild(content);
    document.body.appendChild(sheet);
    return sheet;
  }
  function openPrint(title, source){
    const sheet=makeSheet(title,source);
    document.body.classList.add('alvapen-clean-print');
    sheet.style.display='block';
    window.print();
    return sheet;
  }
  window.printContractOnlyV28=function(){
    if(typeof generateContrato==='function')generateContrato();
    const src=document.getElementById('contractContent');
    if(!src || !src.innerHTML.trim()){alert('Primero genera el contrato.');return;}
    openPrint('CONTRATO DE TRABAJO DEL HOGAR',src);
  };
  window.printBoletaOnlyV28=function(){
    if(typeof generateBoleta==='function')generateBoleta();
    const src=document.getElementById('boletaContent');
    if(!src || !src.innerHTML.trim()){alert('Primero genera la boleta.');return;}
    openPrint('BOLETA DE PAGO DE LA PERSONA TRABAJADORA DEL HOGAR',src);
  };
  window.printPlanillaOnlyV28=function(){
    if(typeof updateMiniPlanilla==='function')updateMiniPlanilla();
    const src=document.getElementById('lab-planilla');
    if(!src){alert('No se encontró la planilla.');return;}
    openPrint('MINI PLANILLA DEL TRABAJADOR DEL HOGAR',src);
  };
  window.printLiquidacionOnlyV28=function(){
    if(typeof calculateLiquidacion==='function')calculateLiquidacion();
    const src=document.getElementById('lab-liquidacion');
    if(!src){alert('No se encontró la liquidación.');return;}
    // Clone only the results area, not the data-entry form.
    const clone=src.cloneNode(true);
    clone.querySelectorAll('.lab-fields,.lab-actions,button,input,select,textarea').forEach(e=>e.remove());
    openPrint('LIQUIDACIÓN DE BENEFICIOS SOCIALES',clone);
  };
  window.addEventListener('afterprint',function(){
    document.body.classList.remove('alvapen-clean-print');
    const s=document.getElementById('alvapen-print-sheet');if(s)s.remove();
  });
})();

;

(function(){
  const ids=['lab-salary','lab-family','lab-rmv','lab-regular','lab-ot25','lab-ot35','lab-health','lab-pension','lab-afp-mode','lab-afp'];
  function bind(){
    ids.forEach(id=>{
      const e=document.getElementById(id);
      if(!e||e.dataset.v28planilla)return;
      e.dataset.v28planilla='1';
      e.addEventListener('input',()=>typeof updateMiniPlanilla==='function'&&updateMiniPlanilla());
      e.addEventListener('change',()=>typeof updateMiniPlanilla==='function'&&updateMiniPlanilla());
    });
    if(typeof updateMiniPlanilla==='function')updateMiniPlanilla();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();

;

const SUNAT_TC_URL='https://e-consulta.sunat.gob.pe/cl-at-ittipcam/tcS01Alias';

function showSunat(){
  ['portalView','calculatorView','laboralView'].forEach(id=>{
    const el=document.getElementById(id); if(el) el.style.display='none';
  });
  const s=document.getElementById('sunatView');
  if(s) s.style.display='block';
  location.hash='sunat';
  window.scrollTo(0,0);
  initSunatTc();
}

function sunatMonthUrl(year,month){
  const mm=String(month).padStart(2,'0');
  return SUNAT_TC_URL+
    '?mesElegido='+mm+
    '&anioElegido='+year+
    '&mes='+mm+
    '&anho='+year+
    '&accion=init&email=';
}

function initSunatTc(){
  const sel=document.getElementById('sunatTcMonth');
  if(!sel || sel.options.length) return;
  const now=new Date();
  // Show the latest completed month by default when available; on the first
  // day of a month this avoids presenting an incomplete monthly series.
  let y=now.getFullYear(), m=now.getMonth()+1;
  if(now.getDate()<=2){m--;if(m===0){m=12;y--;}}
  const names=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  for(let i=0;i<18;i++){
    let yy=y, mm=m-i;
    while(mm<=0){mm+=12;yy--;}
    const opt=document.createElement('option');
    opt.value=yy+'-'+String(mm).padStart(2,'0');
    opt.textContent=names[mm-1]+' '+yy;
    sel.appendChild(opt);
  }
  updateSunatTc();
}

function updateSunatTc(){
  const sel=document.getElementById('sunatTcMonth');
  const frame=document.getElementById('sunatTcFrame');
  const link=document.getElementById('sunatTcOfficialLink');
  const status=document.getElementById('sunatTcStatus');
  if(!sel||!frame) return;
  const [year,month]=sel.value.split('-').map(Number);
  const url=sunatMonthUrl(year,month);
  frame.src=url;
  if(link) link.href=url;
  if(status) status.textContent='Consulta oficial SUNAT · '+sel.options[sel.selectedIndex].text;
}

function openSunatFromHash(){
  if(location.hash==='#sunat') showSunat();
}

;

(function(){
  const ALVAPEN_RMV_VIGENTE = 1230;
  function enforceRMV(){
    ['lab-rmv','liq-rmv'].forEach(function(id){
      const el=document.getElementById(id);
      if(!el) return;
      el.value=ALVAPEN_RMV_VIGENTE;
      el.readOnly=true;
      el.setAttribute('aria-readonly','true');
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',enforceRMV);
  else enforceRMV();
})();

;

function showPlanContable(){
  ['portalView','calculatorView','sunatView','laboralView','planContableView'].forEach(function(id){var e=document.getElementById(id);if(e)e.style.display='none';});
  var m=document.getElementById('planContableView');if(m)m.style.display='block';window.scrollTo(0,0);
}
function pcvTab(name,btn){
  document.querySelectorAll('#planContableView .pcv-tab').forEach(function(x){x.classList.remove('active')});
  document.querySelectorAll('#planContableView .pcv-panel').forEach(function(x){x.classList.remove('active')});
  if(btn)btn.classList.add('active');
  var p=document.getElementById('pcv-'+name);if(p)p.classList.add('active');
}

;

(function(){
  var old=window.showPortal;
  window.showPortal=function(){
    if(typeof old==='function')old();
    var m=document.getElementById('planContableView');if(m)m.style.display='none';
    var p=document.getElementById('portalView');if(p)p.style.display='block';
    window.scrollTo(0,0);
  };
})();

;

(function(){
  const DET_CODES=[
    ['004','Recursos hidrobiológicos'],['005','Maíz amarillo duro'],['008','Madera'],['009','Arena y piedra'],
    ['010','Residuos, subproductos, desechos, recortes, desperdicios y formas primarias derivadas'],
    ['012','Intermediación laboral y tercerización'],['014','Carnes y despojos comestibles'],
    ['017','Harina, polvo y pellets de pescado, crustáceos, moluscos y demás invertebrados acuáticos'],
    ['019','Arrendamiento de bienes'],['020','Mantenimiento y reparación de bienes muebles'],['021','Movimiento de carga'],
    ['022','Otros servicios empresariales'],['024','Comisión mercantil'],['025','Fabricación de bienes por encargo'],
    ['026','Servicio de transporte de personas'],['027','Servicio de transporte de bienes por vía terrestre'],
    ['030','Contratos de construcción'],['031','Oro gravado con el IGV'],['034','Minerales metálicos no auríferos'],
    ['035','Bienes exonerados del IGV'],['036','Oro y demás minerales metálicos exonerados del IGV'],
    ['037','Demás servicios gravados con el IGV'],['039','Minerales no metálicos'],['040','Bien inmueble gravado con el IGV'],
    ['099','Ley N.º 30737']
  ];
  const DET_OPS=[
    ['01','Venta de bienes muebles o inmuebles, prestación de servicios o contratos de construcción gravados con el IGV'],
    ['02','Retiro de bienes gravados con el IGV'],['03','Traslado de bienes que no se origina en una venta'],
    ['04','Venta de bienes gravada con IGV realizada a través de la Bolsa de Productos'],
    ['05','Venta de bienes exonerada del IGV'],['09','Ley N.º 30737']
  ];
  const DET_DOCS=[['6','06 - RUC'],['1','01 - DNI'],['4','04 - Carné de Extranjería'],['7','07 - Pasaporte'],['A','A - Cédula Diplomática']];
  const DET_COMP=[['01','FACTURA'],['03','BOLETA DE VENTA'],['09','GUÍA DE REMISIÓN']];
  const state={role:'adquiriente',ops:[]};
  const $=id=>document.getElementById(id);
  const clean=v=>String(v??'').trim();
  const escHtml=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const padR=(v,n)=>clean(v).padEnd(n,' ').slice(0,n);
  const padL=(v,n,ch='0')=>clean(v).padStart(n,ch).slice(-n);
  const money=new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN',minimumFractionDigits:2});
  const nowPeriod=()=>{const d=new Date();return String(d.getFullYear())+String(d.getMonth()+1).padStart(2,'0')};
  const yy=()=>String(new Date().getFullYear()).slice(-2);
  function rucValid(ruc){
    ruc=clean(ruc); if(!/^\d{11}$/.test(ruc)) return false;
    const f=[5,4,3,2,7,6,5,4,3,2],body=ruc.slice(0,10).split('').map(Number),dv=Number(ruc[10]);
    let s=0; for(let i=0;i<10;i++) s+=body[i]*f[i];
    const x=11-(s%11),check=x===10?0:x===11?1:x;
    return check===dv;
  }
  function amountField(v){
    const n=Number(v); if(!Number.isFinite(n)||n<=0) return null;
    const cents=Math.round(n*100);
    if(cents>999999999999999) return null;
    return padL(String(cents),15,'0');
  }
  function setMessage(id,type,msg){
    const e=$(id); if(!e)return; e.style.display='block'; e.className='det-validation '+type;
    e.innerHTML=msg;
  }
  function fillSelect(id,items,placeholder){
    const s=$(id); s.innerHTML='<option value="">'+placeholder+'</option>'+items.map(x=>'<option value="'+x[0]+'">'+x[0]+' - '+x[1]+'</option>').join('');
  }
  function populate(){
    fillSelect('det-operation',DET_OPS,'Seleccione un tipo de operación');
    fillSelect('det-service',DET_CODES,'Seleccione un tipo de bien o servicio');
    fillSelect('det-comp-type',DET_COMP,'Seleccione un tipo de comprobante');
    fillSelect('det-doc-type',DET_DOCS,'Seleccione un tipo de documento');
    $('det-period').value=nowPeriod();
    $('det-lot').value=yy()+'0001';
    $('det-seq').value='0001';
    detSyncRole();
    detUpdateCompTypes();
    detRender();
  }
  window.detSuggestLot=function(){
    const seq=Math.min(9999,Math.max(1,state.ops.length+1));
    $('det-seq').value=String(seq).padStart(4,'0');
    $('det-lot').value=yy()+String(seq).padStart(4,'0');
    detUpdateFilename();
  };
  function detSyncNameField(){
    const isA=state.role==='adquiriente';
    const service=clean($('det-service').value);
    const docType=clean($('det-doc-type').value);
    // SUNAT: in the provider/multiple-acquirers case, the acquiring party name
    // is only allowed for service code 040 when the document is NOT an RUC.
    const needsName=!isA && service==='040' && docType!=='6';
    const label=$('det-counterparty-name-label');
    if(!label)return;
    label.firstChild.textContent='Nombre / Razón Social del adquiriente';
    label.style.display=needsName?'flex':'none';
    $('det-counterparty-name').placeholder=needsName?'Apellidos y nombres o razón social':'Solo para código 040 y documento distinto de RUC';
    if(!needsName) $('det-counterparty-name').value='';
  }
  window.detSyncRole=function(){
    state.role=document.querySelector('input[name="det-role"]:checked')?.value||'adquiriente';
    const isA=state.role==='adquiriente';
    $('det-counterparty-label').firstChild.textContent=isA?'RUC del proveedor':'Número de documento del adquiriente';
    $('det-counterparty-doc').placeholder=isA?'RUC del proveedor':'Documento del adquiriente';
    $('det-counterparty-doc').maxLength='11';
    $('det-counterparty-name-label').firstChild.textContent='Nombre / Razón Social del adquiriente';
    $('det-doc-type-label').style.display=isA?'none':'flex';
    $('det-account-label').firstChild.textContent='Cuenta de detracciones del proveedor';
    $('det-account').placeholder='11 dígitos';
    $('det-account-label').style.display=isA?'flex':'none';
    $('det-payer-account-label').style.display=isA?'none':'flex';
    $('det-payer-account-label').querySelector('.det-hint').textContent=isA?'':'Se registra una sola vez y se aplica a todas las operaciones del lote';
    detSyncNameField();
    const provider=state.role==='proveedor';
    $('det-account-label').style.display=provider?'none':'flex';
    $('det-payer-account-label').style.display=provider?'flex':'none';
    if(!provider) $('det-payer-account').value='';
    detUpdateCompTypes();
    detRender();
  };
  window.detUpdateCompTypes=function(){
    const op=$('det-operation').value, code=$('det-service').value;
    let allowed=DET_COMP;
    if(op==='03') allowed=DET_COMP.filter(x=>x[0]==='09');
    else if(op==='02'||op==='04'||op==='05'||op==='09') allowed=DET_COMP.filter(x=>x[0]==='01');
    else if(op==='09') allowed=DET_COMP.filter(x=>x[0]==='01');
    const old=$('det-comp-type').value;
    $('det-comp-type').innerHTML=allowed.map(x=>'<option value="'+x[0]+'">'+x[0]+' - '+x[1]+'</option>').join('');
    if(allowed.some(x=>x[0]===old)) $('det-comp-type').value=old;
    if(op==='09'){ $('det-service').value='099'; $('det-comp-type').value='01'; }
    detUpdateFilename();
  };
  $('det-operation')?.addEventListener('change',window.detUpdateCompTypes);
  $('det-service')?.addEventListener('change',function(){ if(this.value==='099') $('det-operation').value='09'; detUpdateCompTypes(); detSyncNameField(); });
  $('det-doc-type')?.addEventListener('change',detSyncNameField);
  function formData(){
    return {
      party:clean($('det-counterparty-doc').value),
      name:clean($('det-counterparty-name').value),
      docType:clean($('det-doc-type').value),
      account:state.role==='proveedor'?clean($('det-payer-account').value):clean($('det-account').value),
      operation:clean($('det-operation').value),
      service:clean($('det-service').value),
      amount:Number($('det-amount').value),
      period:clean($('det-period').value),
      compType:clean($('det-comp-type').value),
      series:clean($('det-series').value).toUpperCase(),
      number:clean($('det-number').value)
    };
  }
  function validateOp(o){
    const e=[];
    if(state.role==='adquiriente'){
      if(!rucValid(o.party)) e.push('RUC del proveedor inválido o con dígito verificador incorrecto.');    }else{
      if(!['1','6'].includes(o.docType)) e.push('Para Pago Masivo por Internet, el documento del adquiriente debe ser DNI o RUC.');
      if(o.docType==='6' && !rucValid(o.party)) e.push('El RUC del adquiriente no es válido.');
      if(o.docType==='1' && !/^\d{8}$/.test(o.party)) e.push('El DNI del adquiriente debe tener 8 dígitos.');
      const nameAllowed=state.role==='proveedor' && o.service==='040' && o.docType!=='6';
    if(nameAllowed && !o.name) e.push('Para el código 040 y un documento distinto de RUC, debe registrarse el nombre/razón social del adquiriente.');
    if(!nameAllowed && o.name) e.push('Para el código de Bien o Servicio ingresado no debe registrarse Nombre/Razón Social del Adquiriente o Proveedor.');
    }
    if(!/^\d{11}$/.test(o.account)) e.push(state.role==='proveedor'?'La cuenta de detracciones del proveedor debe tener 11 dígitos.':'La cuenta de detracciones del proveedor debe tener 11 dígitos.');
    if(!DET_CODES.some(x=>x[0]===o.service)) e.push('Código de bien/servicio no válido.');
    if(!DET_OPS.some(x=>x[0]===o.operation)) e.push('Tipo de operación no válido.');
    if(o.operation==='09' && o.service!=='099') e.push('La Ley N.º 30737 exige código 099 y operación 09.');
    if(o.operation!=='09' && o.service==='099') e.push('El código 099 solo corresponde a la operación 09.');
    if(!amountField(o.amount)) e.push('Monto de depósito inválido o fuera del ancho permitido.');
    if(!/^\d{6}$/.test(o.period)) e.push('Periodo tributario inválido: use AAAAMM.');
    else{
      const y=Number(o.period.slice(0,4)),m=Number(o.period.slice(4));
      if(y<2004||m<1||m>12) e.push('Periodo tributario fuera de rango.');
      if(o.period<'200409') e.push('El periodo no puede ser anterior a 200409.');
      if(o.period>nowPeriod()) e.push('El periodo tributario no puede ser posterior al mes actual.');
    }
    if(!['01','03','09'].includes(o.compType)) e.push('Tipo de comprobante no válido.');
    if(o.operation==='03' && o.compType!=='09') e.push('El traslado que no es venta requiere guía de remisión.');
    if(o.operation!=='03' && o.compType==='09') e.push('La guía de remisión corresponde al traslado que no es venta.');
    if(!o.series || o.series.length!==4) e.push('La serie debe tener exactamente 4 caracteres.');
    if(!/^\d{8}$/.test(o.number)) e.push('El número de comprobante debe tener 8 dígitos o menos; el generador lo completa a 8 posiciones.');
    if(o.compType==='01' && !(/^\d{4}$/.test(o.series)||/^E001$|^F[A-Z0-9]{3}$/.test(o.series))) e.push('Serie de factura: 4 dígitos físicos, E001 o FXXX electrónico.');
    if(o.compType==='03' && !(/^\d{4}$/.test(o.series)||/^B[A-Z0-9]{3}$/.test(o.series))) e.push('Serie de boleta: 4 dígitos físicos o BXXX electrónico.');
    if(o.compType==='09' && !(/^\d{4}$/.test(o.series)||o.series==='G001')) e.push('Serie de guía: 4 dígitos físicos o G001 electrónico.');
    return e;
  }

  // Importación masiva desde Excel: una fila pegada equivale a una operación.
  function detParsePastedAmount(raw){
    let s=clean(raw).replace(/S\/?\s*/ig,'').replace(/\s/g,'');
    if(!s)return NaN;
    if(s.includes(',')&&s.includes('.')){
      if(s.lastIndexOf(',')>s.lastIndexOf('.')) s=s.replace(/\./g,'').replace(',','.');
      else s=s.replace(/,/g,'');
    }else if(s.includes(',')){
      const parts=s.split(',');
      s=parts[parts.length-1].length<=2?parts.slice(0,-1).join('')+'.'+parts[parts.length-1]:parts.join('');
    }else if((s.match(/\./g)||[]).length>1){
      const parts=s.split('.');s=parts.slice(0,-1).join('')+'.'+parts[parts.length-1];
    }
    return Number(s);
  }
  function detLooksLikePasteHeader(row){
    const t=row.join(' ').toLowerCase();
    return /ruc|proveedor|adquiriente|adquirente|tipo documento|monto|periodo|comprobante/.test(t);
  }
  const detPasteCode=(value,width)=>padL(clean(value).replace(/[^0-9]/g,''),width,'0');
  const detPasteDocType=value=>{const v=clean(value);return v==='01'?'1':v==='06'?'6':v;};
  window.detImportPasted=function(){
    const raw=clean($('det-paste-input')?.value);
    if(!raw){setMessage('det-paste-message','err','Pega primero las filas copiadas de Excel.');return;}
    const lines=raw.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const delimiter=lines.some(x=>x.includes('\t'))?'\t':';';
    let rows=lines.map(line=>line.split(delimiter).map(v=>clean(v).replace(/^"(.*)"$/,'$1')));
    if(rows.length && detLooksLikePasteHeader(rows[0])) rows=rows.slice(1);
    if(!rows.length){setMessage('det-paste-message','err','No se encontraron filas de datos debajo de los encabezados.');return;}
    const provider=state.role==='proveedor';
    const expected=provider?10:9;
    const imported=[],errors=[];
    rows.forEach((r,i)=>{
      const lineNo=i+1;
      if(r.length!==expected){errors.push('Fila '+lineNo+': se esperaban '+expected+' columnas y se encontraron '+r.length+'.');return;}
      let o;
      if(!provider){
        o={party:r[0],name:'',docType:'6',account:r[1],operation:detPasteCode(r[2],2),service:detPasteCode(r[3],3),amount:detParsePastedAmount(r[4]),period:r[5],compType:detPasteCode(r[6],2),series:r[7].toUpperCase(),number:r[8]};
      }else{
        o={docType:detPasteDocType(r[0]),party:r[1],name:r[2],account:clean($('det-payer-account').value),operation:detPasteCode(r[3],2),service:detPasteCode(r[4],3),amount:detParsePastedAmount(r[5]),period:r[6],compType:detPasteCode(r[7],2),series:r[8].toUpperCase(),number:r[9]};
      }
      o.number=padL(o.number,8,'0');
      const rowErrors=validateOp(o);
      if(rowErrors.length) errors.push('Fila '+lineNo+': '+rowErrors.join(' '));
      else imported.push(o);
    });
    if(errors.length){
      setMessage('det-paste-message','err','<strong>No se importó ninguna fila.</strong> Se encontraron '+errors.length+' observaciones:<ul>'+errors.slice(0,30).map(e=>'<li>'+escHtml(e)+'</li>').join('')+(errors.length>30?'<li>Y '+(errors.length-30)+' observaciones adicionales.</li>':'')+'</ul>');
      return;
    }
    state.ops.push(...imported);
    detRender();
    $('det-paste-input').value='';
    setMessage('det-paste-message','ok','<strong>Importación correcta.</strong> Se agregaron '+imported.length+' operaciones al lote. Revisa el resumen y valida la cabecera antes de generar el TXT.');
    setMessage('det-validation','ok','<strong>'+imported.length+' operaciones importadas desde Excel.</strong> Ya puedes validar la estructura y generar el TXT.');
  };
  window.detAddOperation=function(){
    const o=formData(), errs=validateOp(o);
    if(errs.length){setMessage('det-form-message','err','<strong>Corrige:</strong><ul>'+errs.map(x=>'<li>'+x+'</li>').join('')+'</ul>');return;}
    state.ops.push(o); setMessage('det-form-message','ok','Operación agregada correctamente.'); detClearOperation(false); detRender();
  };
  window.detClearOperation=function(hide=true){
    ['det-counterparty-doc','det-counterparty-name','det-amount','det-series','det-number'].forEach(id=>$(id).value='');
    if(state.role==='adquiriente') $('det-account').value='';
    $('det-doc-type').value='6'; $('det-operation').value='01'; $('det-service').value='037'; $('det-comp-type').value='01'; $('det-period').value=nowPeriod();
    if(hide){const e=$('det-form-message');e.style.display='none';}
    detUpdateCompTypes();
  };
  window.detValidateRuc=async function(i){
    const o=state.ops[i]; if(!o)return;
    const ruc=(state.role==='adquiriente'||o.docType==='6')?clean(o.party):'';
    if(!/^\d{11}$/.test(ruc)){
      o.sunatStatus='error';o.sunatMessage='La consulta de razón social requiere un RUC de 11 dígitos.';detRender();return;
    }
    if(!rucValid(ruc)){
      o.sunatStatus='error';o.sunatMessage='El RUC no supera el dígito verificador local. No se realizó una consulta externa.';detRender();return;
    }
    o.sunatStatus='loading';o.sunatMessage='Consultando datos públicos de RUC...';detRender();
    try{
      const response=await fetch('https://openruc.com/api/ruc/'+encodeURIComponent(ruc),{method:'GET',headers:{'Accept':'application/json'},cache:'no-store'});
      if(!response.ok)throw new Error('HTTP '+response.status);
      const data=await response.json();
      const returned=clean(data.ruc);
      const name=clean(data.razon_social);
      if(returned!==ruc||!name)throw new Error('Respuesta sin razón social válida.');
      o.sunatName=name;o.sunatStatus='ok';o.sunatMessage='';o.sunatSource=data.source||'SUNAT';o.sunatAsOf=data.as_of||'';
      detRender();
      setMessage('det-validation','ok','<strong>RUC '+escHtml(ruc)+' validado.</strong> Razón social: '+escHtml(name)+'. Esta consulta es informativa y no modifica ningún campo del TXT.');
    }catch(err){
      o.sunatStatus='error';o.sunatMessage='La consulta automática no estuvo disponible desde el navegador ('+(err?.message||'sin detalle')+'). Se mantiene el TXT intacto.';
      detRender();
      setMessage('det-validation','err','<strong>No se pudo completar la consulta automática.</strong> Usa el enlace "Abrir SUNAT" de la operación para verificarlo. El TXT no fue modificado.');
    }
  };
  window.detValidateAllRuc=async function(){
    const indexes=[];
    state.ops.forEach((o,i)=>{const r=(state.role==='adquiriente'||o.docType==='6')?clean(o.party):'';if(r)indexes.push(i);});
    if(!indexes.length){setMessage('det-validation','err','No hay operaciones con RUC disponibles para validar.');return;}
    for(const i of indexes) await window.detValidateRuc(i);
    detRender();
  };
  window.detDeleteOperation=function(i){state.ops.splice(i,1);detRender();};
  window.detEditOperation=function(i){
    const o=state.ops[i]; $('det-counterparty-doc').value=o.party; $('det-counterparty-name').value=o.name; $('det-doc-type').value=o.docType||'6';
    if(state.role==='proveedor') $('det-payer-account').value=o.account; else $('det-account').value=o.account;
    $('det-operation').value=o.operation; $('det-service').value=o.service; $('det-amount').value=o.amount; $('det-period').value=o.period; detUpdateCompTypes(); $('det-comp-type').value=o.compType; $('det-series').value=o.series; $('det-number').value=o.number;
    state.ops.splice(i,1);detRender();window.scrollTo({top:document.querySelector('#detraccionesMasivasView .det-card:nth-of-type(3)')?.offsetTop||0,behavior:'smooth'});
  };
  function detValidateHeader(){
    const e=[],r=clean($('det-payer-ruc').value),n=clean($('det-payer-name').value),l=clean($('det-lot').value);
    if(!rucValid(r))e.push('RUC del depositante inválido.');
    if(!n)e.push('Falta la razón social del depositante.');
    if(n.length>35)e.push('La razón social supera 35 caracteres.');
    if(state.role==='proveedor' && !/^\d{11}$/.test(clean($('det-payer-account').value))) e.push('La cuenta de detracciones del proveedor debe tener 11 dígitos.');
    if(!/^\d{6}$/.test(l)||l.slice(0,2)!==yy())e.push('El lote debe tener formato AANNNN y corresponder al año actual.');
    if(!state.ops.length)e.push('Agrega al menos una operación.');
    return e;
  }
  function detAllErrors(){let e=detValidateHeader();state.ops.forEach((o,i)=>validateOp(o).forEach(x=>e.push('Operación '+(i+1)+': '+x)));return e;}
  window.detValidateAll=function(){
    const e=detAllErrors();
    if(e.length)setMessage('det-validation','err','<strong>Se encontraron '+e.length+' observaciones.</strong><ul>'+e.map(x=>'<li>'+x+'</li>').join('')+'</ul>');
    else setMessage('det-validation','ok','<strong>Todo correcto.</strong> La cabecera y los '+state.ops.length+' registros cumplen las validaciones de formato de la herramienta.');
    $('det-ready').textContent=e.length?'Revisar':'Listo'; return !e.length;
  };
  function buildHeader(){
    const r=clean($('det-payer-ruc').value),n=padR(clean($('det-payer-name').value).toUpperCase(),35),l=clean($('det-lot').value),total=state.ops.reduce((s,o)=>s+Math.round(o.amount*100),0);
    return (state.role==='adquiriente'?'*':'P')+padR(r,11).replace(/ /g,'0')+n+l+padL(String(total),15,'0');
  }
  function buildDetail(o){
    const first=state.role==='adquiriente'?'6':o.docType;
    const doc=state.role==='adquiriente'?padR(o.party,11).replace(/ /g,'0'):o.docType==='1'?padR(o.party,11):padR(o.party,11).replace(/ /g,'0');
    const providerNameAllowed=state.role==='proveedor' && o.service==='040' && o.docType!=='6';
    const name=providerNameAllowed?padR(o.name.toUpperCase(),35):''.padEnd(35,' ');
    const proforma='0'.repeat(9);
    const amount=amountField(o.amount);
    return first+doc+name+proforma+o.service+padR(o.account,11).replace(/ /g,'0')+amount+o.operation+o.period+o.compType+o.series+padL(o.number,8,'0');
  }
  function byteLen(s){return String(s).length}
  function toWindows1252(s){
    const map={'€':0x80,'‚':0x82,'ƒ':0x83,'„':0x84,'…':0x85,'†':0x86,'‡':0x87,'ˆ':0x88,'‰':0x89,'Š':0x8A,'‹':0x8B,'Œ':0x8C,'Ž':0x8E,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'˜':0x98,'™':0x99,'š':0x9A,'›':0x9B,'œ':0x9C,'ž':0x9E,'Ÿ':0x9F};
    const out=new Uint8Array(String(s).length);
    for(let i=0;i<String(s).length;i++){const ch=String(s)[i],cp=ch.charCodeAt(0);out[i]=cp<=0xFF?cp:(map[ch]??0x3F);}
    return out;
  }
  window.detGenerateTxt=function(){
    if(!detValidateAll())return;
    const header=buildHeader(),rows=state.ops.map(buildDetail);
    const bad=[];
    if(byteLen(header)!==68)bad.push('Cabecera: '+byteLen(header)+' bytes, debe ser 68.');
    rows.forEach((x,i)=>{if(byteLen(x)!==107)bad.push('Detalle '+(i+1)+': '+byteLen(x)+' bytes, debe ser 107.')});
    if(bad.length){setMessage('det-validation','err','<strong>No se generó el archivo.</strong><ul>'+bad.map(x=>'<li>'+x+'</li>').join('')+'</ul>');return;}
    const txt=header+'\r\n'+rows.join('\r\n');
    $('det-preview-text').value=txt;
    const r=clean($('det-payer-ruc').value),l=clean($('det-lot').value),filename='D'+r+l+'.TXT';
    const blob=new Blob([toWindows1252(txt)],{type:'text/plain'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
    setMessage('det-validation','ok','<strong>TXT generado:</strong> '+filename+' · Cabecera 68 bytes · '+rows.length+' detalles de 107 bytes.');
  };
  function detUpdateFilename(){
    const r=clean($('det-payer-ruc')?.value)||'XXXXXXXXXXX',l=clean($('det-lot')?.value)||'AANNNN';
    $('det-filename').textContent='D'+r+l+'.TXT';
  }
  function detRender(){
    const body=$('det-operations-body'); if(!body)return;
    if(!state.ops.length){
      body.innerHTML='<div class="det-empty">Aún no has agregado operaciones.</div>';
    }else{
      body.innerHTML=state.ops.map((o,i)=>{
        const counter=state.role==='adquiriente'?o.party:o.name+' · '+o.party;
        const svc=(DET_CODES.find(x=>x[0]===o.service)||[o.service,''])[1];
        const account=o.account||'—';
        const ruc=(state.role==='adquiriente'||o.docType==='6')?o.party:'';
        const sunatName=o.sunatName||'';
        const sunatStatus=o.sunatStatus||'pending';
        let rucBox='';
        if(ruc){
          const official='https://e-consultaruc.sunat.gob.pe/cl-ti-itmrconsruc/jcrS00Alias?accion=consPorRuc&nroRuc='+encodeURIComponent(ruc);
          if(sunatStatus==='ok'){
            rucBox='<div class="det-ruc-box ok"><div class="det-ruc-name">'+escHtml(sunatName)+'</div><div class="det-ruc-meta">Razón social consultada automáticamente · fuente de datos: SUNAT</div><div class="det-ruc-actions"><a class="det-ruc-link" href="'+official+'" target="_blank" rel="noopener">Ver consulta oficial SUNAT ↗</a><button class="det-btn secondary det-ruc-btn" type="button" onclick="detValidateRuc('+i+')">↻ Actualizar</button></div></div>';
          }else if(sunatStatus==='error'){
            rucBox='<div class="det-ruc-box err"><strong>No se pudo obtener la razón social automáticamente.</strong><div class="det-ruc-meta">'+escHtml(o.sunatMessage||'Verifica el RUC en SUNAT.')+'</div><div class="det-ruc-actions"><button class="det-btn secondary det-ruc-btn" type="button" onclick="detValidateRuc('+i+')">✓ Validar RUC</button><a class="det-ruc-link" href="'+official+'" target="_blank" rel="noopener">Abrir SUNAT ↗</a></div></div>';
          }else{
            rucBox='<div class="det-ruc-box"><strong>Razón social aún no validada</strong><div class="det-ruc-meta">RUC: '+escHtml(ruc)+' · esta validación es solo informativa y no modifica el TXT.</div><div class="det-ruc-actions"><button class="det-btn secondary det-ruc-btn" type="button" onclick="detValidateRuc('+i+')">✓ Validar RUC</button><a class="det-ruc-link" href="'+official+'" target="_blank" rel="noopener">Ver SUNAT ↗</a></div></div>';
          }
        }
        return '<article class="det-op-card">'+
          '<div class="det-op-main">'+
            '<div class="det-op-title"><span class="det-op-number">'+String(i+1).padStart(2,'0')+'</span>'+escHtml(counter)+'</div>'+
            '<div class="det-op-sub">'+o.service+' · '+escHtml(svc)+'</div>'+
            rucBox+
          '</div>'+
          '<div class="det-op-meta">'+
            '<span class="det-op-chip">Op. '+o.operation+'</span>'+
            '<span class="det-op-chip">CP '+o.compType+' '+escHtml(o.series)+'-'+padL(o.number,8,'0')+'</span>'+
            '<span class="det-op-chip">Periodo '+o.period+'</span>'+
            '<span class="det-op-chip">Cuenta '+account+'</span>'+
          '</div>'+
          '<div class="det-op-amount">'+money.format(o.amount)+'</div>'+
          '<div class="det-op-actions">'+
            '<span class="det-status ok">LISTO</span>'+
            '<button class="det-btn secondary" type="button" onclick="detEditOperation('+i+')">Editar</button>'+
            '<button class="det-btn danger" type="button" onclick="detDeleteOperation('+i+')">Eliminar</button>'+
          '</div>'+
        '</article>';
      }).join('');
    }
    const total=state.ops.reduce((s,o)=>s+Number(o.amount||0),0);
    $('det-count').textContent=state.ops.length;
    $('det-total').textContent=money.format(total);
    detUpdateFilename();
  }
  window.detClearAll=function(){
    if(!state.ops.length)return;
    if(confirm('¿Vaciar todas las operaciones del lote?')){state.ops=[];$('det-preview-text').value='';detRender();setMessage('det-validation','ok','Lote vacío.');}
  };
  window.showDetracciones=function(){
    ['portalView','calculatorView','sunatView','laboralView','planContableView','detraccionesMasivasView'].forEach(id=>{const e=$(id);if(e)e.style.display='none';});
    const m=$('detraccionesMasivasView');if(m)m.style.display='block';
    if(!$('det-operation').options.length)populate();
    window.scrollTo(0,0);
  };
  const oldShowPortal=window.showPortal;
  window.showPortal=function(){
    if(typeof oldShowPortal==='function')oldShowPortal();
    const m=$('detraccionesMasivasView');if(m)m.style.display='none';
    const p=$('portalView');if(p)p.style.display='block';
    window.scrollTo(0,0);
  };
  ['det-payer-ruc','det-payer-name','det-payer-account','det-lot'].forEach(id=>$(id)?.addEventListener('input',detUpdateFilename));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',populate);else populate();
})();

;

(function(){
  const root=document.getElementById('alvapen-noticias');
  if(!root)return;
  const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const fmtDate=s=>{
    try{return new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(s));}
    catch(e){return s||''}
  };
  const render=data=>{
    const updated=data.updated_at||'';
    const sources=(data.sources||[]).filter(x=>(x.items||[]).length);
    root.innerHTML=`
      <div class="portal-news-head">
        <div>
          <div class="portal-eyebrow">Actualidad profesional</div>
          <h2>Noticias y novedades</h2>
          <p>Actualización automática diaria con información de fuentes oficiales. La sección prioriza novedades tributarias, laborales, contables y normativas.</p>
          <div class="portal-news-live"><i></i> Actualización automática activa</div>
        </div>
        <div class="portal-news-date">Actualizado · ${esc(fmtDate(updated))}</div>
      </div>
      <div class="portal-news-grid">
        ${sources.map(src=>`
          <article class="portal-news-card">
            <div class="portal-news-card-head"><div class="portal-news-source">${esc(src.name)}</div><span>${esc(src.badge||'OFICIAL')}</span></div>
            <div class="portal-news-items">
              ${(src.items||[]).slice(0,5).map(n=>`
                <a href="${esc(n.url)}" target="_blank" rel="noopener">
                  <strong>${esc(n.title)}</strong>
                  <small>${esc(n.summary||'Consulta la publicación oficial para ver el detalle.')}</small>
                  <em>${esc(n.date||'Fuente oficial')} · ver publicación ↗</em>
                </a>`).join('')}
            </div>
            <a class="portal-news-more" href="${esc(src.url)}" target="_blank" rel="noopener">Abrir fuente oficial →</a>
          </article>`).join('')}
      </div>
      <div class="portal-news-note">
        <strong>Actualización automática:</strong> ALVAPEN consulta diariamente las fuentes oficiales mediante GitHub Actions y actualiza este bloque sin modificar las herramientas ni los TXT generados.
      </div>`;
  };
  fetch('./data/noticias.json?ts='+Date.now(),{cache:'no-store'})
    .then(r=>{if(!r.ok)throw new Error('No se pudo cargar noticias.json');return r.json()})
    .then(render)
    .catch(()=>{ /* Se conserva el contenido estático de respaldo si el archivo no está disponible. */ });
})();

;

(function(){
  function money(n){return 'S/ '+(Number(n)||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});}
  function num(id){var e=document.getElementById(id);return e?Math.max(0,Number(e.value)||0):0;}
  function result(id,items,note){var e=document.getElementById(id);if(!e)return;e.innerHTML='<div class="alv-lab-result-grid">'+items.map(function(x){return '<div class="alv-lab-result-item"><span>'+x[0]+'</span><strong>'+money(x[1])+'</strong></div>';}).join('')+'</div>'+(note?'<div class="alv-lab-note">'+note+'</div>':'');e.classList.add('show');}
  window.alvLabHogar=function(){var sueldo=Math.max(1230,num('lh-sueldo')),af=document.getElementById('lh-af').checked?123:0,h25=num('lh-h25'),h35=num('lh-h35'),hora=sueldo/30/8,extra=h25*hora*1.25+h35*hora*1.35,bruto=sueldo+af+extra,ess=Math.max(bruto,1230)*.09,onp=bruto*.13,grati=bruto,cts=(bruto+grati/6)/12,vac=bruto/12,costo=bruto+ess+cts+grati/12+vac;result('lh-result',[['Remuneración + AF + extras',bruto],['Horas extra',extra],['EsSalud 9%',ess],['ONP 13% referencial',onp],['Provisión CTS mensual',cts],['Provisión gratificación',grati/12],['Provisión vacaciones',vac],['Costo laboral estimado',costo]],'Estimación para jornada completa. AFP, feriados, descansos sustitutorios, indemnizaciones y otros conceptos no están incluidos.');};
  window.alvLabPrivado=function(){var sueldo=num('lp-sueldo'),af=document.getElementById('lp-af').checked?123:0,noct=document.getElementById('lp-noct').checked,h25=num('lp-h25'),h35=num('lp-h35'),hora=sueldo/30/8,extra=h25*hora*1.25+h35*hora*1.35,rem=sueldo+af+extra,minimoNoct=noct?1660.5:0,ajusteNoct=Math.max(0,minimoNoct-rem),base=Math.max(rem,minimoNoct),ess=Math.max(base,1230)*.09,onp=base*.13,grati=base,cts=(base+grati/6)/12,vac=base/12,costo=base+ess+cts+grati/12+vac;result('lp-result',[['Remuneración calculada',base],['Ajuste mínimo nocturno',ajusteNoct],['EsSalud 9%',ess],['ONP 13% referencial',onp],['Provisión CTS mensual',cts],['Provisión gratificación',grati/12],['Provisión vacaciones',vac],['Costo laboral estimado',costo]],'La calculadora no incrementa automáticamente S/ 100 a quienes ya están por encima de la RMV. Para MYPE/REMYPE, AFP y otros regímenes deben aplicarse reglas específicas.');};
  window.alvLabConstruccion=function(){var cat=document.getElementById('lc-cat').value,dias=Math.min(6,Math.max(0,Math.floor(num('lc-dias')))),dom=document.getElementById('lc-dom').value==='si',data={operario:{j:89.30,b:.32},oficial:{j:69.75,b:.30},peon:{j:62.80,b:.30}}[cat],bas=data.j*dias,buc=bas*data.b,mov=8.60*dias,domin=dom?data.j:0,gross=bas+buc+mov+domin,snp=gross*.13,conaf=gross*.02,net=gross-snp-conaf;result('lc-result',[['Jornal básico',bas],['BUC',buc],['Movilidad',mov],['Dominical',domin],['Bruto semanal referencial',gross],['SNP 13% referencial',snp],['CONAFOVICER 2% referencial',conaf],['Neto referencial',net]],'No incluye todos los beneficios ni descuentos que pueden corresponder. Para liquidaciones de construcción civil debe utilizarse la tabla y reglas del periodo.');};
  document.querySelectorAll('.alv-lab-tab').forEach(function(btn){btn.addEventListener('click',function(){document.querySelectorAll('.alv-lab-tab').forEach(function(x){x.classList.remove('active');});document.querySelectorAll('.alv-lab-panel').forEach(function(x){x.classList.remove('active');});btn.classList.add('active');var p=document.querySelector('[data-labpanel="'+btn.getAttribute('data-labtab')+'"]');if(p)p.classList.add('active');});});
})();

;

const schemas={TRABAJADORES:["TIPO_DOC","NUM_DOC","APELLIDOS_NOMBRES","TIPO_TRABAJADOR","FECHA_INGRESO","FECHA_CESE","REGIMEN_PENSIONARIO","CUSPP","REGIMEN_SALUD","CENTRO_COSTO","TIPO_COMISION_AFP"],E14_JORNADA:["TIPO_DOC","NUM_DOC","DIAS_LABORADOS","HORAS_ORDINARIAS","MINUTOS_ORDINARIOS","HORAS_25","MINUTOS_25","HORAS_35","MINUTOS_35","OTRAS_HORAS","OTROS_MINUTOS"],E15_DIAS:["TIPO_DOC","NUM_DOC","COD_TIPO_DIA","CANTIDAD_DIAS","FECHA_INICIO","FECHA_FIN"],E18_CONCEPTOS:["TIPO_DOC","NUM_DOC","COD_CONCEPTO_PLAME","DESCRIPCION","MONTO_DEVENGADO","MONTO_PAGADO_DESCONTADO"],E12_OTRAS_5TA:["TIPO_DOC","NUM_DOC","RUC_OTRO_EMPLEADOR","PERIODO_ORIGEN","REMUNERACION","RETENCION","REGULARIZACION"],E25_SCTR:["TIPO_DOC","NUM_DOC","TASA_SCTR_ESSALUD","TASA_SCTR_IES"],E26_CONDICIONES:["TIPO_DOC","NUM_DOC","ASEGURA_TU_PENSION","+VIDA","FDSA_RETENCION","DOMICILIADO"]};
const headers=Object.assign({EMPRESA:["RUC","RAZON_SOCIAL","PERIODO","VERSION_PLAME","TIPO_DECLARACION"]},schemas);
const help={
EMPRESA:["RUC de 11 dígitos del empleador. Ej.: 20123456789 (referencial).","Razón social tal como figura en SUNAT. Ej.: EMPRESA DE EJEMPLO S.A.C.","Periodo AAAAMM. Ej.: 202612.","Versión del PDT PLAME usada. Consigna la versión instalada; no inventar.","Tipo de declaración según las opciones del PDT PLAME; verificar antes de consignar."],
TRABAJADORES:["Tipo de documento según catálogo PLAME/T-Registro. Ej.:  DNI =  DNI (usar código que solicite la plantilla).","Número de documento. Ej.: 12345678 (dato ficticio). Mantener como texto para no perder ceros.","Apellidos y nombres según DNI. Ej.: TRABAJADOR DE EJEMPLO.","Código de tipo de trabajador según T-Registro. No inventar; copiar el dato registrado.","Fecha de ingreso en formato DD/MM/AAAA. Ej.: 01/12/2026.","Fecha de cese DD/MM/AAAA. Dejar vacío si continúa laborando.","Sistema pensionario según T-Registro: ONP/AFP y código que corresponda.","CUSPP solo si corresponde a AFP; dejar vacío si no aplica.","Régimen de salud según T-Registro. Copiar el dato registrado.","Centro de costo si la empresa lo utiliza; si no, dejar vacío."],
E14_JORNADA:["Tipo de documento igual al registrado en TRABAJADORES.","Número de documento igual al registrado en TRABAJADORES.","Días laborados del periodo (0 a 31). Ej.: 30.","Horas ordinarias totales. Para 8 horas diarias: días laborados × 8. Ej.: 240.","Minutos ordinarios adicionales. Ej.: 0.","Horas extras al 25%. Si no hubo, 0.","Minutos extras al 25%. Si no hubo, 0.","Horas extras al 35%. Si no hubo, 0.","Minutos extras al 35%. Si no hubo, 0.","Otras horas según corresponda. Si no hubo, 0.","Otros minutos según corresponda. Si no hubo, 0."],
E15_DIAS:["Tipo de documento del trabajador.","Número de documento del trabajador.","Código de tipo de día/suspensión según catálogo PLAME; no inventar.","Cantidad de días del evento.","Fecha de inicio DD/MM/AAAA.","Fecha de fin DD/MM/AAAA."],
E18_CONCEPTOS:["Tipo de documento del trabajador.","Número de documento del trabajador.","Código oficial de la Tabla 22 PLAME. Ej.: 0121 si corresponde a remuneración básica.","Descripción del concepto.","Importe devengado del periodo. Usa 0 si no corresponde.","Importe efectivamente pagado o descontado. Para descuentos/tributos/aportes se consigna aquí el importe descontado; respeta las reglas de la Tabla 22."],
E12_OTRAS_5TA:["Tipo de documento del trabajador.","Número de documento del trabajador.","RUC del otro empleador (11 dígitos).","Periodo de origen AAAAMM.","Remuneración de otro empleador en soles.","Retención de quinta categoría informada por otro empleador.","Regularización en soles, si corresponde."],
E25_SCTR:["Tipo de documento del trabajador.","Número de documento del trabajador.","Tasa SCTR EsSalud según póliza, si corresponde.","Tasa SCTR IES según póliza, si corresponde."],
E26_CONDICIONES:["Tipo de documento del trabajador.","Número de documento del trabajador.","Dato/código de Asegura tu Pensión según catálogo PLAME.","Dato/código de +Vida según corresponda.","Dato/código de FDSA/retención según corresponda.","Condición de domiciliado según catálogo PLAME."]
};
help.TRABAJADORES.push("Para afiliados AFP, selecciona FLUJO si tiene comisión sobre remuneración o SALDO si tiene comisión sobre fondo. Verificar con constancia/estado de cuenta AFP; no asumir.");
const examples={
EMPRESA:["20123456789","EMPRESA DE EJEMPLO S.A.C.","202612","(COMPLETAR)","(COMPLETAR)"],
TRABAJADORES:["1","12345678","TRABAJADOR DE EJEMPLO","(SEGÚN T-REGISTRO)","01/12/2026","","(SEGÚN T-REGISTRO)","","(SEGÚN T-REGISTRO)",""],
E14_JORNADA:["1","12345678",30,240,0,0,0,0,0,0,0],
E18_CONCEPTOS:["1","12345678","0121","REMUNERACIÓN BÁSICA",1230,1230]
};
document.getElementById("templateBtn").onclick=function(){
 if(!window.XLSX){alert("No se pudo cargar el componente Excel. Revisa tu conexión.");return}
 const wb=XLSX.utils.book_new();
 Object.keys(headers).forEach(function(n){
  const data=[headers[n]];
  if(examples[n])data.push(examples[n]);
  const ws=XLSX.utils.aoa_to_sheet(data);
  headers[n].forEach(function(h,i){const cell=XLSX.utils.encode_cell({r:0,c:i});if(!ws[cell])ws[cell]={t:"s",v:h};ws[cell].c=[];ws[cell].c.hidden=true;ws[cell].c.push({a:"ALVAPEN",t:help[n][i]});});
  if(examples[n]){const cell=XLSX.utils.encode_cell({r:1,c:0});if(ws[cell])ws[cell].s={font:{bold:true,color:{rgb:"C00000"}}};}
  ws["!cols"]=headers[n].map(function(h,i){return {wch:Math.max(18,Math.min(38,h.length+5))}});
  ws["!freeze"]={xSplit:0,ySplit:1};
  XLSX.utils.book_append_sheet(wb,ws,n);
 });
 XLSX.writeFile(wb,"Plantilla_Maestra_ALVAPEN_PLAME.xlsx");
};
function clean(v){return String(v==null?"":v).trim()}function blank(r){return !r||r.every(function(v){return clean(v)===""})}
let loadedWorkbook=null,validationPassed=false;
function getRows(name){return XLSX.utils.sheet_to_json(loadedWorkbook.Sheets[name],{header:1,defval:""}).slice(1).filter(r=>!blank(r))}
function validateWorkbook(){
 const errors=[],warnings=[],emp=getRows("EMPRESA")[0]||[],workers=getRows("TRABAJADORES"),jor=getRows("E14_JORNADA");
 Object.keys(headers).forEach(name=>{
  const ws=loadedWorkbook.Sheets[name];if(!ws){errors.push("Falta la hoja "+name);return}
  const all=XLSX.utils.sheet_to_json(ws,{header:1,defval:""}),cols=(all[0]||[]).map(x=>clean(x).toUpperCase());
  headers[name].filter(h=>!cols.includes(h)).forEach(h=>errors.push(name+": falta columna "+h));
 });
 if(!/^\d{11}$/.test(clean(emp[0])))errors.push("RUC inválido: debe tener 11 dígitos.");
 if(!/^\d{6}$/.test(clean(emp[2])))errors.push("Periodo inválido: usa AAAAMM.");
 if(!workers.length)errors.push("No hay trabajadores cargados.");
 const seen=new Set(),jseen=new Set();
 workers.forEach((r,i)=>{
  const id=clean(r[0])+"|"+clean(r[1]);
  if(!clean(r[0])||!clean(r[1])||!clean(r[2]))errors.push("TRABAJADORES fila "+(i+2)+": falta tipo, DNI o nombre.");
  if(seen.has(id))errors.push("Trabajador duplicado: "+id);seen.add(id);
  if(!/^\d{2}\/\d{2}\/\d{4}$/.test(clean(r[4])))errors.push("TRABAJADORES fila "+(i+2)+": fecha de ingreso inválida.");
  if(/EJEMPLO|COMPLETAR|SEGÚN T-REGISTRO/i.test(r.map(clean).join(" ")))errors.push("TRABAJADORES fila "+(i+2)+": contiene datos de ejemplo.");
 });
 jor.forEach((r,i)=>{
  const id=clean(r[0])+"|"+clean(r[1]);jseen.add(id);
  [2,3,4,5,6,7,8,9,10].forEach(k=>{if(clean(r[k])!==""&&(!Number.isFinite(Number(r[k]))||Number(r[k])<0))errors.push("E14_JORNADA fila "+(i+2)+": valor numérico inválido.");});
  if(Number(r[2])>31||Number(r[3])>360)errors.push("E14_JORNADA fila "+(i+2)+": días u horas fuera de rango.");
  if([4,6,8,10].some(k=>Number(r[k])>59))errors.push("E14_JORNADA fila "+(i+2)+": minutos superiores a 59.");
  if(Number(r[3])!==Number(r[2])*8)warnings.push("Jornada fila "+(i+2)+": horas distintas a 8 por día.");
 });
 workers.forEach(r=>{if(!jseen.has(clean(r[0])+"|"+clean(r[1])))errors.push("Falta jornada para DNI "+clean(r[1]));});
 if(!getRows("E18_CONCEPTOS").length)warnings.push("No hay conceptos remunerativos.");
 if(!getRows("E25_SCTR").length)warnings.push("No se han ingresado tasas SCTR; revisar si corresponde.");
 const afpPending=workers.filter(r=>/SPP/i.test(clean(r[6]))&&!["FLUJO","SALDO","MIXTA"].includes(clean(r[10]).toUpperCase())).length;
 if(afpPending)warnings.push(afpPending+" trabajador(es) AFP sin tipo de comisión. Esto no bloquea la validación ni la exportación .jor; se debe confirmar antes de calcular descuentos AFP.");
 validationPassed=errors.length===0;
 document.getElementById("generateBtn").disabled=!validationPassed;
 document.getElementById("generateRemBtn").disabled=!validationPassed;
 document.getElementById("status").innerHTML="<span class='pill "+(validationPassed?"ok":"bad")+"'>"+(validationPassed?"Validación superada":"Hay errores")+"</span><span class='pill'>"+workers.length+" trabajadores</span><span class='pill'>"+errors.length+" errores</span><span class='pill'>"+warnings.length+" advertencias</span>";
 document.getElementById("issues").innerHTML=(errors.length?"<h4>Errores bloqueantes</h4><ul>"+errors.map(x=>"<li>"+x+"</li>").join("")+"</ul>":"<p class='ok'>Sin errores bloqueantes de estructura.</p>")+(warnings.length?"<h4>Advertencias</h4><ul>"+warnings.map(x=>"<li>"+x+"</li>").join("")+"</ul>":"");
 return validationPassed;
}
function generateJOR(){
 if(!validationPassed)return;
 const emp=getRows("EMPRESA")[0],ruc=clean(emp[0]),period=clean(emp[2]);
 const lines=getRows("E14_JORNADA").map(r=>[clean(r[0]).padStart(2,"0"),clean(r[1]),Number(r[3]||0),Number(r[4]||0),Number(r[5]||0)+Number(r[7]||0)+Number(r[9]||0),Number(r[6]||0)+Number(r[8]||0)+Number(r[10]||0)].join("|")+"|");
 const blob=new Blob([lines.join("\r\n")+"\r\n"],{type:"text/plain;charset=utf-8"}),a=document.createElement("a");
 a.href=URL.createObjectURL(blob);a.download="0601"+period+ruc+".jor";a.click();URL.revokeObjectURL(a.href);
}
document.getElementById("file").addEventListener("change",async function(e){
 const file=e.target.files[0];if(!file)return;
 document.getElementById("status").innerHTML="";document.getElementById("rows").innerHTML="";document.getElementById("issues").innerHTML="";
 document.getElementById("results").classList.remove("hidden");document.getElementById("generateBtn").disabled=true;validationPassed=false;
 try{
  loadedWorkbook=XLSX.read(await file.arrayBuffer(),{type:"array"});
  Object.keys(headers).forEach(name=>{
   const ws=loadedWorkbook.Sheets[name],data=ws?XLSX.utils.sheet_to_json(ws,{header:1,defval:""}).slice(1).filter(r=>!blank(r)):[];
   document.getElementById("rows").insertAdjacentHTML("beforeend","<tr><td>"+name+"</td><td>"+data.length+"</td><td class='"+(ws?"ok":"bad")+"'>"+(ws?"Leída":"Falta")+"</td><td>"+(ws?"Pendiente de validación":"No se encontró la hoja")+"</td></tr>");
  });
  document.getElementById("validateBtn").disabled=false;
  document.getElementById("status").innerHTML="<span class='pill'>Archivo cargado. Pulsa «Validar plantilla» para revisar los datos.</span>";
 }catch(err){document.getElementById("status").innerHTML="<span class='pill bad'>"+err.message+"</span>";}
});
document.getElementById("validateBtn").addEventListener("click",function(){if(loadedWorkbook)validateWorkbook();});
function generateREM(){
 if(!validationPassed){alert("Primero debes validar la plantilla.");return;}
 const out=document.getElementById("remDownload");
 out.innerHTML="";
 try{
  const emp=getRows("EMPRESA")[0],ruc=clean(emp[0]),period=clean(emp[2]);
  const concepts=getRows("E18_CONCEPTOS");
  const workerIds=new Set(getRows("TRABAJADORES").map(w=>clean(w[0]).padStart(2,"0")+"|"+clean(w[1])));
  const lines=[];
  concepts.forEach((c,i)=>{
   const doc=clean(c[0]).padStart(2,"0"),dni=clean(c[1]),code=clean(c[2]).padStart(4,"0");
   const dev=Number(c[4]||0),paid=Number(c[5]||0);
   if(!workerIds.has(doc+"|"+dni))throw new Error("E18_CONCEPTOS fila "+(i+2)+": trabajador no existe en TRABAJADORES ("+dni+").");
   if(!/^\d{4}$/.test(code)||["0100","0200","0300","0400","0500","0600","0603","0604","0607","0610","0612","0616","0800","0802","0804","0806","0808"].includes(code))throw new Error("E18_CONCEPTOS fila "+(i+2)+": código no permitido para importación E18 (.rem): "+code+". El código 0607 (ONP) lo determina PLAME según T-Registro.");
   if(!Number.isFinite(dev)||!Number.isFinite(paid)||dev<0||paid<0)throw new Error("E18_CONCEPTOS fila "+(i+2)+": importes inválidos.");
   lines.push([doc,dni,code,dev.toFixed(2),paid.toFixed(2)].join("|")+"|");
  });
  if(!lines.length)throw new Error("No hay conceptos en E18_CONCEPTOS.");
  const blob=new Blob([lines.join("\r\n")+"\r\n"],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),name="0601"+period+ruc+".rem";
  const a=document.createElement("a");a.href=url;a.download=name;a.textContent="Descargar "+name;a.style.cssText="display:inline-block;margin:8px 0;padding:10px 14px;background:#163A5F;color:#fff;border-radius:8px;text-decoration:none;font-weight:700";
  out.appendChild(document.createTextNode("Archivo preparado ("+lines.length+" registros). "));
  out.appendChild(a);
  out.appendChild(document.createTextNode(" Pulsa el enlace para descargarlo."));
 }catch(err){out.textContent="No se pudo preparar el TXT REM: "+err.message;out.style.color="#B54747";}
}
document.getElementById("generateBtn").addEventListener("click",generateJOR);
document.getElementById("generateRemBtn").addEventListener("click",generateREM);

;
(function(){
 const ids=['portalView','sunatView','laboralView','detraccionesMasivasView','trabajoView','calculatorView','planContableView','plameView'];
 const hideAll=()=>ids.forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none';});
 ['showPortal','showTrabajoHub','showLaboral','showCalculator','showSunat','showPlanContable','showDetracciones'].forEach(name=>{
   const original=window[name];if(typeof original!=='function')return;
   window[name]=function(){hideAll();return original.apply(this,arguments);};
 });
 window.showPlame=function(){hideAll();const el=document.getElementById('plameView');if(el)el.style.display='block';window.scrollTo(0,0);};
})();
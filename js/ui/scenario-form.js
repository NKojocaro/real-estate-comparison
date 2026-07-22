// ARCHITECTURE NOTE:
// Responsible only for generating the current scenario-input interface.
// Does not calculate business results.
// Future UI redesigns must preserve the input contract with scenarios.
// Any future refactoring touching this module must explicitly review this note.

import { el, raw, esc } from '../core/dom.js';

let slotCount = 3;
let typeNames = {};
let calculateAll = () => {};
let addInputListeners = () => {};
let changeSlotType = () => {};
let handleInputChange = () => {};

export function configureScenarioForm(deps){
  slotCount = deps.slotCount;
  typeNames = deps.typeNames;
  calculateAll = deps.calculateAll;
  addInputListeners = deps.addInputListeners;
  changeSlotType = deps.changeSlotType;
  handleInputChange = deps.handleInputChange;
}

const defaultsByType={
  none:{},
  case1:{price:2200000,equity:700000,ltvLimit:75,mortgageYears:30,manualMortgage:'',manualPayment:'',taxStatus:'single',manualPurchaseTax:'',brokerPct:'',lawyerPct:'',mortgageFixedCost:'',registryFixedCost:'',manualRequiredCosts:'',inspectionCost:0,advisorCost:0,renovationCost:0,furnitureCost:0,extraCosts:0,manualMaintenance:'',manualSelling:'',endTaxes:0,monthlyInvestment:0},
  case2:{price:2200000,equity:650000,ltvLimit:75,mortgageYears:30,manualMortgage:'',manualPayment:'',waitMonths:36,rentUntilDelivery:6500,mortgageStartMonth:24,bridgeMonthlyCost:1500,taxStatus:'single',manualPurchaseTax:'',brokerPct:0,lawyerPct:'',mortgageFixedCost:'',registryFixedCost:'',contractorLegalCost:'',manualRequiredCosts:'',inspectionCost:0,advisorCost:0,upgrades:0,renovationCost:0,furnitureCost:0,extraCosts:0,manualMaintenance:'',manualSelling:'',endTaxes:0,monthlyInvestment:0},
  case3:{price:1500000,equity:450000,ltvLimit:75,mortgageYears:25,manualMortgage:'',manualPayment:'',rentReceived:4800,manualVacancy:'',manualRentTax:'',rentPaid:7000,moveCost:25000,moveCount:'',taxStatus:'single',manualPurchaseTax:'',brokerPct:'',lawyerPct:'',mortgageFixedCost:'',registryFixedCost:'',manualRequiredCosts:'',inspectionCost:0,advisorCost:0,renovationCost:0,furnitureCost:0,extraCosts:0,manualMaintenance:'',manualSelling:'',endTaxes:0,monthlyInvestment:0},
  case4:{rentPaid:7000,moveCost:25000,moveCount:'',extraCosts:0,monthlyInvestment:0}
};

export function fieldHtml(slot,field,label,value,opts={}){const id=`alt${slot}_${field}`;const rowCls=opts.calc?' class="calc-row"':'';const ro=opts.readonly?' readonly':'';const ph=opts.placeholder?` placeholder="${opts.placeholder}"`:'';const small=opts.small?`<small>${opts.small}</small>`:'';return `<tr${rowCls}><td class="label"><label for="${id}">${label}</label>${small}</td><td class="input-cell"><input id="${id}" inputmode="decimal" type="text" value="${value??''}"${ph}${ro} oninput="handleInputChange(event)"></td></tr>`}

export function selectHtml(slot,field,label,value,options){const id=`alt${slot}_${field}`;return `<tr><td class="label"><label for="${id}">${label}</label></td><td class="input-cell"><select id="${id}" onchange="handleInputChange(event)">${options.map(o=>`<option value="${o[0]}" ${o[0]===value?'selected':''}>${o[1]}</option>`).join('')}</select></td></tr>`}

export function sectionRow(title){return `<tr class="section-row"><td colspan="2">${title}</td></tr>`}

export function detailsRows(title,rows){return `<tr class="detail-row"><td colspan="2"><details class="inner-details"><summary>${title}</summary><div class="inner-content"><table class="case-subtable"><tbody>${rows}</tbody></table></div></details></td></tr>`}

export function renderSlots(){const root=el('slots');const prev=[];for(let i=1;i<=slotCount;i++)prev[i]={type:raw(`slot${i}_type`),name:raw(`slot${i}_name`)};root.innerHTML='';for(let i=1;i<=slotCount;i++){const type=prev[i].type||defaultSlotType(i);const name=prev[i].name||typeNames[type];root.insertAdjacentHTML('beforeend',`<div class="slot-card" id="slot${i}Card"><div class="slot-head"><h3>חלופה ${i}</h3><div class="slot-controls"><label><span class="subtle">סוג מקרה</span><select id="slot${i}_type" onchange="changeSlotType(${i})">${Object.entries(typeNames).map(([k,v])=>`<option value="${k}" ${k===type?'selected':''}>${v}</option>`).join('')}</select></label><label><span class="subtle">שם חלופה, אופציונלי</span><input id="slot${i}_name" type="text" value="${esc(name)}" oninput="handleInputChange(event)"></label></div></div><div class="slot-body"><div class="table-wrap"><table class="case-table"><tbody id="slot${i}Fields"></tbody></table></div><div class="note" id="slot${i}Warnings" style="display:none"></div></div></div>`);renderFields(i,type)}addInputListeners();calculateAll()}

export function defaultSlotType(i){return i===1?'case1':i===2?'case3':'case4'}

export function getDefault(slot,type,field){const existing=raw(`alt${slot}_${field}`);if(existing!=='')return existing;return defaultsByType[type]?.[field]??''}


export function renderFields(slot,type){
  const root=el(`slot${slot}Fields`);
  if(!root)return;
  root.innerHTML='';
  if(type==='none'){
    root.innerHTML='<tr><td colspan="2" class="subtle">החלופה לא משתתפת בהשוואה.</td></tr>';
    return;
  }
  const block=(title,mainRows,optionalRows='',additionRows='',advancedRows='')=>{
    let html=sectionRow(title)+mainRows;
    if(optionalRows)html+=detailsRows('אופציונלי',optionalRows);
    if(additionRows)html+=detailsRows('תוספות',additionRows);
    if(advancedRows)html+=detailsRows('מתקדם / נתונים מחושבים',advancedRows);
    return html;
  };
  const investmentBlock=()=>block(
    'השקעות וקופות',
    fieldHtml(slot,'monthlyInvestment','השקעה חודשית נוספת לקופות ₪',getDefault(slot,type,'monthlyInvestment'),{small:'מתווספת להשקעות בכל חודש, בנוסף לעודף תקציבי אוטומטי אם קיים.'}),
    '',
    '',
    fieldHtml(slot,'investStart_calc','יתרת הון התחלתית להשקעות ₪',0,{readonly:true,calc:true})
  );
  const fundingAdvanced=()=>(
    fieldHtml(slot,'bankMax_calc','משכנתה מקסימלית לפי בנק ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'minEquity_calc','הון עצמי מינימלי לפי בנק ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'requiredMortgage_calc','משכנתה נדרשת לפי ההון שהוזן ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'mortgage_calc','סכום משכנתה שנכנס לחישוב ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'fundingGap_calc','גירעון/פער הון מול דרישת הבנק ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'actualEquity_calc','הון שננעל בפועל בנדל״ן ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'payment_calc','החזר חודשי משכנתה ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'balance_calc','יתרת חוב בסוף ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'totalPaid_calc','סך החזרים ששולמו לבנק ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'principalRepaid_calc','קרן שנפרעה מתוך המשכנתה ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'interestPaid_calc','ריבית משוערת ששולמה ₪',0,{readonly:true,calc:true})+
    fieldHtml(slot,'repaymentRatio_calc','יחס החזר לכל 1 ₪ לאורך המשכנתה',0,{readonly:true,calc:true})
  );
  const saleAdvanced=()=>(
    fieldHtml(slot,'manualSelling','עלות מכירה ידנית בסוף ₪, אופציונלי',getDefault(slot,type,'manualSelling'),{placeholder:'ריק = לפי הנחה כללית'})+
    fieldHtml(slot,'endTaxes','מס שבח / קנסות בסוף ₪',getDefault(slot,type,'endTaxes'))+
    fieldHtml(slot,'manualMaintenance','תחזוקה שנתית ידנית ₪, אופציונלי',getDefault(slot,type,'manualMaintenance'),{placeholder:'ריק = לפי הנחה כללית'})
  );

  if(type==='case1'){
    root.innerHTML=
      block('על הנכס',
        fieldHtml(slot,'price','מחיר/שווי דירה ₪',getDefault(slot,type,'price'))+
        fieldHtml(slot,'equity','הון עצמי לעסקה ₪',getDefault(slot,type,'equity')),
        '',
        purchaseCostsRows(slot,type),
        saleAdvanced()
      )+
      block('מימון',
        fieldHtml(slot,'mortgageYears','תקופת משכנתה בשנים',getDefault(slot,type,'mortgageYears')),
        fieldHtml(slot,'ltvLimit','אחוז מימון מקסימלי לפי בנק %',getDefault(slot,type,'ltvLimit'))+
        fieldHtml(slot,'manualMortgage','משכנתה ידנית ₪, אופציונלי',getDefault(slot,type,'manualMortgage'),{placeholder:'ריק = מחושב'})+
        fieldHtml(slot,'manualPayment','החזר חודשי ידני ₪, אופציונלי',getDefault(slot,type,'manualPayment'),{placeholder:'ריק = שפיצר'}),
        '',
        fundingAdvanced()
      )+
      investmentBlock();
  }

  if(type==='case2'){
    root.innerHTML=
      block('על הנכס',
        fieldHtml(slot,'price','מחיר חוזה דירה על הנייר ₪',getDefault(slot,type,'price'))+
        fieldHtml(slot,'equity','הון עצמי לעסקה ₪',getDefault(slot,type,'equity')),
        '',
        purchaseCostsRows(slot,type),
        saleAdvanced()
      )+
      block('מימון',
        fieldHtml(slot,'mortgageYears','תקופת משכנתה בשנים',getDefault(slot,type,'mortgageYears')),
        fieldHtml(slot,'ltvLimit','אחוז מימון מקסימלי לפי בנק %',getDefault(slot,type,'ltvLimit'))+
        fieldHtml(slot,'manualMortgage','משכנתה ידנית ₪, אופציונלי',getDefault(slot,type,'manualMortgage'),{placeholder:'ריק = מחושב'})+
        fieldHtml(slot,'manualPayment','החזר חודשי ידני ₪, אופציונלי',getDefault(slot,type,'manualPayment'),{placeholder:'ריק = שפיצר'})+
        fieldHtml(slot,'mortgageStartMonth','תחילת תשלום משכנתה בחודש',getDefault(slot,type,'mortgageStartMonth'))+
        fieldHtml(slot,'bridgeMonthlyCost','עלות מימון ביניים חודשית ₪',getDefault(slot,type,'bridgeMonthlyCost')),
        '',
        fundingAdvanced()
      )+
      block('שכירות',
        fieldHtml(slot,'waitMonths','חודשים עד מסירה',getDefault(slot,type,'waitMonths'))+
        fieldHtml(slot,'rentUntilDelivery','שכירות חודשית עד מסירה ₪',getDefault(slot,type,'rentUntilDelivery')),
        '',
        '',
        ''
      )+
      investmentBlock();
  }

  if(type==='case3'){
    root.innerHTML=
      block('על הנכס',
        fieldHtml(slot,'price','מחיר נכס ₪',getDefault(slot,type,'price'))+
        fieldHtml(slot,'equity','הון עצמי לעסקה ₪',getDefault(slot,type,'equity')),
        '',
        purchaseCostsRows(slot,type),
        saleAdvanced()
      )+
      block('מימון',
        fieldHtml(slot,'mortgageYears','תקופת משכנתה בשנים',getDefault(slot,type,'mortgageYears')),
        fieldHtml(slot,'ltvLimit','אחוז מימון מקסימלי לפי בנק %',getDefault(slot,type,'ltvLimit'))+
        fieldHtml(slot,'manualMortgage','משכנתה ידנית ₪, אופציונלי',getDefault(slot,type,'manualMortgage'),{placeholder:'ריק = מחושב'})+
        fieldHtml(slot,'manualPayment','החזר חודשי ידני ₪, אופציונלי',getDefault(slot,type,'manualPayment'),{placeholder:'ריק = שפיצר'}),
        '',
        fundingAdvanced()
      )+
      block('שכירות',
        fieldHtml(slot,'rentReceived','שכירות חודשית מתקבלת ברוטו ₪',getDefault(slot,type,'rentReceived'))+
        fieldHtml(slot,'rentPaid','שכירות חודשית למגורים ₪',getDefault(slot,type,'rentPaid')),
        fieldHtml(slot,'manualVacancy','חודשי ריקנות ידניים בשנה',getDefault(slot,type,'manualVacancy'),{placeholder:'ריק = לפי הנחה כללית'})+
        fieldHtml(slot,'manualRentTax','מס/הוצאות שכירות ידניים %',getDefault(slot,type,'manualRentTax'),{placeholder:'ריק = לפי הנחה כללית'}),
        fieldHtml(slot,'moveCost','עלות מעבר לכל מעבר ₪',getDefault(slot,type,'moveCost'))+
        fieldHtml(slot,'moveCount','מספר מעברים ידני',getDefault(slot,type,'moveCount'),{placeholder:'ריק = לפי כלל 2 מעברים ל-10 שנים'}),
        fieldHtml(slot,'netRentAvg_calc','שכירות נטו חודשית ממוצעת ₪',0,{readonly:true,calc:true})+
        fieldHtml(slot,'rentGap_calc','פער שכירות נטו מול החזר ₪',0,{readonly:true,calc:true})
      )+
      investmentBlock();
  }

  if(type==='case4'){
    root.innerHTML=
      block('שכירות',
        fieldHtml(slot,'rentPaid','שכירות חודשית למגורים ₪',getDefault(slot,type,'rentPaid'),{small:'השכירות עולה לאורך השנים לפי עליית השכירות בהנחות השוק.'})+
        fieldHtml(slot,'avgRent_calc','שכירות חודשית ממוצעת בתקופה ₪',0,{readonly:true,calc:true}),
        '',
        fieldHtml(slot,'moveCost','עלות מעבר לכל מעבר ₪',getDefault(slot,type,'moveCost'))+
        fieldHtml(slot,'moveCount','מספר מעברים ידני',getDefault(slot,type,'moveCount'),{placeholder:'ריק = לפי כלל 2 מעברים ל-10 שנים'})+
        fieldHtml(slot,'extraCosts','עלויות נוספות חד־פעמיות ₪',getDefault(slot,type,'extraCosts'))+
        fieldHtml(slot,'moveCountUsed_calc','מספר מעברים שנכנס לחישוב',0,{readonly:true,calc:true})+
        fieldHtml(slot,'movingTotal_calc','עלות מעברים ועלויות חד־פעמיות כוללת ₪',0,{readonly:true,calc:true}),
        ''
      )+
      block('השקעות וקופות',
        fieldHtml(slot,'monthlyInvestment','השקעה חודשית נוספת לקופות ₪',getDefault(slot,type,'monthlyInvestment'),{small:'מתווספת בכל חודש בנוסף לעודף תקציבי אם קיים.'})+
        fieldHtml(slot,'investmentStart_calc','הון התחלתי בשוק ההון ₪',0,{readonly:true,calc:true}),
        '',
        '',
        ''
      );
  }
}

export function computedFields(slot){return sectionRow('נתונים מחושבים')+
fieldHtml(slot,'bankMax_calc','משכנתה מקסימלית לפי בנק ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'minEquity_calc','הון עצמי מינימלי לפי בנק ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'requiredMortgage_calc','משכנתה נדרשת לפי ההון שהוזן ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'mortgage_calc','סכום משכנתה שנכנס לחישוב ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'fundingGap_calc','גירעון/פער הון מול דרישת הבנק ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'actualEquity_calc','הון שננעל בפועל בנדל״ן ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'payment_calc','החזר חודשי משכנתה ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'balance_calc','יתרת חוב בסוף ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'totalPaid_calc','סך החזרים ששולמו לבנק ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'principalRepaid_calc','קרן שנפרעה מתוך המשכנתה ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'interestPaid_calc','ריבית משוערת ששולמה ₪',0,{readonly:true,calc:true})+
fieldHtml(slot,'repaymentRatio_calc','יחס החזר לכל 1 ₪ לאורך המשכנתה',0,{readonly:true,calc:true})+
fieldHtml(slot,'investStart_calc','יתרת הון התחלתית להשקעות ₪',0,{readonly:true,calc:true});}

export function purchaseCostsRows(slot,type){const req=selectHtml(slot,'taxStatus','סטטוס מס רכישה',getDefault(slot,type,'taxStatus')||'single',[['single','דירה יחידה / משפר דיור'],['additional','דירה נוספת'],['none','ללא מס רכישה'],['manual','מס רכישה ידני']])+fieldHtml(slot,'manualPurchaseTax','מס רכישה ידני ₪',getDefault(slot,type,'manualPurchaseTax'),{placeholder:'ריק = חישוב לפי סטטוס'})+fieldHtml(slot,'brokerPct','תיווך % לפני מע״מ',getDefault(slot,type,'brokerPct'),{placeholder:'ריק = לפי הנחה כללית; 0 = אין תיווך'})+fieldHtml(slot,'lawyerPct','עו״ד רוכש % לפני מע״מ',getDefault(slot,type,'lawyerPct'),{placeholder:'ריק = לפי הנחה כללית'})+fieldHtml(slot,'mortgageFixedCost','עלויות משכנתה בסיסיות ₪',getDefault(slot,type,'mortgageFixedCost'),{placeholder:'ריק = לפי הנחה כללית'})+fieldHtml(slot,'registryFixedCost','שמאות/אגרות/רישום ₪',getDefault(slot,type,'registryFixedCost'),{placeholder:'ריק = לפי הנחה כללית'})+(type==='case2'?fieldHtml(slot,'contractorLegalCost','עו״ד קבלן/רישום זכויות ₪',getDefault(slot,type,'contractorLegalCost'),{placeholder:'ריק = לפי הנחה כללית'}):'')+fieldHtml(slot,'manualRequiredCosts','דריסה ידנית של עלויות חובה ₪',getDefault(slot,type,'manualRequiredCosts'),{placeholder:'ריק = חישוב אוטומטי'})+fieldHtml(slot,'purchaseTax_calc','מס רכישה שנכנס לחישוב ₪',0,{readonly:true,calc:true})+fieldHtml(slot,'brokerCost_calc','עלות תיווך כולל מע״מ ₪',0,{readonly:true,calc:true})+fieldHtml(slot,'lawyerCost_calc','עלות עו״ד כולל מע״מ ₪',0,{readonly:true,calc:true})+fieldHtml(slot,'requiredPurchase_calc','סה״כ עלויות חובה ₪',0,{readonly:true,calc:true});const opt=(type==='case2'?fieldHtml(slot,'upgrades','שדרוגים/חיבורים/התאמות ₪',getDefault(slot,type,'upgrades'),{small:'תוספת רשות. ריק/0 לא מנפח את העסקה.'}):'')+fieldHtml(slot,'inspectionCost','בדק בית / בדיקה הנדסית ₪',getDefault(slot,type,'inspectionCost'))+fieldHtml(slot,'advisorCost','ליווי משקיעים / ייעוץ נוסף ₪',getDefault(slot,type,'advisorCost'))+fieldHtml(slot,'renovationCost','שיפוץ / התאמות ₪',getDefault(slot,type,'renovationCost'))+fieldHtml(slot,'furnitureCost','ריהוט / מוצרי חשמל ₪',getDefault(slot,type,'furnitureCost'))+fieldHtml(slot,'extraCosts','אחר / תוספות רשות נוספות ₪',getDefault(slot,type,'extraCosts'))+fieldHtml(slot,'optionalPurchase_calc','סה״כ תוספות רשות ₪',0,{readonly:true,calc:true});return sectionRow('עלויות רכישה וכניסה')+fieldHtml(slot,'entryCosts_calc','סה״כ עלויות רכישה וכניסה לחישוב ₪',0,{readonly:true,calc:true,small:'עלויות חובה מחושבות + תוספות רשות שהוזנו.'})+detailsRows('פירוט עלויות חובה מחושבות',req)+detailsRows('תוספות רשות לקנייה',opt)}


export function renderInitialSlots(){const root=el('slots');root.innerHTML='';for(let i=1;i<=slotCount;i++){const hidden=document.createElement('input');hidden.type='hidden';hidden.id=`slot${i}_type`;hidden.value=defaultSlotType(i);root.appendChild(hidden)}renderSlots()}

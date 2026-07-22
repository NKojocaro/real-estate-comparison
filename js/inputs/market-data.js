import { getInput } from '../core/dom.js';
import { createMarketData } from '../contracts/market-data.js';

const assumptionDefs=[
  ['appreciation','עליית ערך נדל״ן שנתית %',1,3,5,'משפיעה על שווי נכסי נדל״ן בסוף התקופה'],
  ['inflation','אינפלציה שנתית להצגה ריאלית %',3,2.5,2,'משמשת להצגת הון נטו ריאלי'],
  ['mortgageRate','ריבית משכנתה ממוצעת %',6.2,5.2,4.5,'משמשת בחישובי שפיצר ויתרת חוב'],
  ['altReturn','תשואת שוק ההון / קופות שנתית %',3,6,8,'משפיעה על הון שלא הושקע בנדל״ן ועל חיסכון חודשי'],
  ['capitalGainsTax','מס רווחי הון על השקעות %',25,25,25,'מחושב רק על רווח חיובי בהשקעות'],
  ['rentGrowth','עליית שכירות שנתית %',3.5,3,2.5,'משפיעה על שכירות משולמת ומתקבלת'],
  ['constructionIndex','מדד תשומות בנייה שנתי %',4.5,3,2,'ייחודי לדירה על הנייר'],
  ['maintenancePct','תחזוקה שנתית משווי הנכס %',0.6,0.5,0.4,'אם לא הוזנה תחזוקה ידנית'],
  ['vacancyMonths','חודשי ריקנות בשנה',1,0.5,0,'משפיע על שכירות נטו מנכס מושכר'],
  ['rentTaxPct','מס/הוצאות שכירות מתקבלת %',15,10,7,'מפחית שכירות ברוטו לשכירות נטו'],
  ['sellingCostPct','עלות מכירה רעיונית בסוף %',2,2,2,'מיושם בכל המקרים שיש בהם נכס נדל״ן'],
  ['vatPct','מע״מ על שירותים %',18,18,18,'נוסף לעו״ד, תיווך ושירותים מקצועיים'],
  ['brokerPct','תיווך ברירת מחדל % לפני מע״מ',2,1.5,1,'ריק בשדה החלופה = שימוש בערך הזה. אפשר להזין 0 אם אין מתווך'],
  ['lawyerPct','עו״ד רוכש % לפני מע״מ',1,0.75,0.5,'ריק בשדה החלופה = שימוש בערך הזה'],
  ['mortgageFixedCost','עלויות משכנתה בסיסיות ₪',30000,15000,7500,'ייעוץ, שמאות, פתיחת תיק ועלויות בנקאיות משוערות'],
  ['registryFixedCost','שמאות/אגרות/רישום בסיסי ₪',20000,10000,7500,'אגרות, נסחים, רישומים ובדיקות בסיסיות שאינן תלויות ישירות במחיר'],
  ['contractorLegalCost','עו״ד קבלן/רישום זכויות בדירה חדשה ₪',7000,7000,7000,'רלוונטי בעיקר לדירה על הנייר; ניתן לשנות ידנית בחלופה']
];
const assumptionMap=Object.fromEntries(assumptionDefs.map(r=>[r[0],r]));

// UI/input-boundary builder: reads active `*_used` fields into the MarketData contract.
// Assumption Manager decides which profile values land in those fields; this only materializes MarketData.
export function readMarketData(){
  const values={};
  for(const def of assumptionDefs)values[def[0]]=getInput(def[0]+'_used');
  return createMarketData(values);
}

export { assumptionDefs, assumptionMap, createMarketData };

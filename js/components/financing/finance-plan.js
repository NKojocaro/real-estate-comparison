import { parseInputNumber } from '../../core/numbers.js';

function financePlan(price,plannedEquity,ltv,manualMortgageRaw,g){const bankMax=price*(ltv/100);const desired=manualMortgageRaw!==''?parseInputNumber(manualMortgageRaw):Math.max(0,price-plannedEquity);const mortgage=Math.max(0,Math.min(desired,bankMax));const equityNeeded=Math.max(0,price-mortgage);const actualEquityUsed=Math.min(g.equityAvailable,equityNeeded);const fundingGap=Math.max(0,equityNeeded-g.equityAvailable);const plannedGap=Math.max(0,equityNeeded-plannedEquity);return{bankMax,minEquity:Math.max(0,price-bankMax),desired,mortgage,equityNeeded,actualEquityUsed,fundingGap,plannedGap,status:desired>bankMax?'המשכנתה הנדרשת גבוהה ממגבלת הבנק':'תקין מול מגבלת הבנק'}}

export { financePlan };

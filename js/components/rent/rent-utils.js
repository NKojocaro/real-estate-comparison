// ARCHITECTURE NOTE:
// Contains shared rent and moving helpers from version 22.
// One-time moving costs remain part of scenario cashflow events.
// Future changes must explicitly review event timing and rounding.
// Any future refactoring touching this module must explicitly review this note.

function avgGrowing(base,monthlyGrowth,months){if(months<=0)return 0;if(monthlyGrowth===0)return base;let sum=0;for(let m=0;m<months;m++)sum+=base*Math.pow(1+monthlyGrowth,m);return sum/months}
function oneTimeEventsFromMoving(moveCost,moveCount,months,extra=0){const events=[];if(extra>0)events.push({month:0,amount:extra,reason:'עלויות נוספות'});const count=Math.max(0,Math.round(moveCount));if(moveCost>0&&count>0){for(let i=0;i<count;i++){const month=count===1?0:Math.round(i*(months-1)/Math.max(1,count-1));events.push({month,amount:moveCost,reason:'עלויות מעבר'});}}return events}
function defaultMoves(years){return Math.max(0,Math.round((years/10)*2))}

export { avgGrowing, oneTimeEventsFromMoving, defaultMoves };

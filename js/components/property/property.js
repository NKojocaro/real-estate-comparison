// ARCHITECTURE NOTE:
// This module currently handles property value, maintenance, and exit costs.
// Construction-index logic remains outside because it is case-specific in version 22.
// Any future refactoring touching this area must explicitly review this note.

export function calculateProperty({price,years,appreciation,maintenancePct,manualMaintenance,hasManualMaintenance,sellingCostPct,manualSelling,hasManualSelling,endTaxes}){
  const annualMaint=hasManualMaintenance?manualMaintenance:(price*maintenancePct/100);
  const maintMonthly=annualMaint/12;
  const propertyFinal=price*Math.pow(1+appreciation/100,years);
  let selling=hasManualSelling?manualSelling:(propertyFinal*sellingCostPct/100);
  selling+=endTaxes;
  return{propertyFinal,annualMaint,maintMonthly,selling};
}

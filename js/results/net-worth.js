// ARCHITECTURE NOTE:
// This module calculates the final nominal and real net worth for one comparison scenario.
// It receives already calculated outputs from the scenario components.
// It must not know how property, mortgage, rent, cashflow, or investments were calculated.
// Future additions may extend the input model, but any change to the final formula must be deliberate and separately verified.
// Any future refactoring touching this module must explicitly review this note.

export function calculateNetWorth({propertyFinal,mortgageBalance,selling,investmentNet,deficit,inflation,years}){
  const netWorth=propertyFinal-mortgageBalance-selling+investmentNet-deficit;
  const realNet=netWorth/Math.pow(1+inflation/100,years);
  return{netWorth,realNet};
}

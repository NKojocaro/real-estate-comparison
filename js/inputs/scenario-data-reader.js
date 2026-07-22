// ARCHITECTURE NOTE:
// This module is a UI boundary.
// It is temporarily responsible for reading existing HTML slot fields into ScenarioData.
// The engine must eventually receive ScenarioData without knowing its source.
// Future sources may include another UI, API, database, or agent.
// It must preserve empty-vs-zero semantics (hasInput / raw !== '' vs numeric 0).
// It must not apply market fallbacks or calculate business results.
// HTML field IDs remain unchanged; this layer only maps them into the contract.

import { getInput, raw, hasInput } from '../core/dom.js';
import {
  createScenarioData,
  optionalNumber,
  optionalRaw
} from '../contracts/scenario-data.js';

function fieldId(slot, field) {
  return `alt${slot}_${field}`;
}

function readNumber(slot, field) {
  return getInput(fieldId(slot, field));
}

function readRaw(slot, field) {
  return raw(fieldId(slot, field));
}

function readProvided(slot, field) {
  return hasInput(fieldId(slot, field));
}

function readOptionalNumber(slot, field) {
  return optionalNumber(readNumber(slot, field), readProvided(slot, field));
}

function readOptionalRaw(slot, field) {
  return optionalRaw(readRaw(slot, field));
}

function readProperty(slot) {
  return {
    price: readNumber(slot, 'price'),
    plannedEquity: readNumber(slot, 'equity'),
    endTaxes: readNumber(slot, 'endTaxes'),
    manualMaintenance: readOptionalNumber(slot, 'manualMaintenance'),
    manualSelling: readOptionalNumber(slot, 'manualSelling')
  };
}

function readFinancing(slot, { includeMortgageStartMonth = false } = {}) {
  const financing = {
    mortgageYears: readNumber(slot, 'mortgageYears'),
    ltvLimit: readNumber(slot, 'ltvLimit'),
    manualMortgage: readOptionalRaw(slot, 'manualMortgage'),
    manualPayment: readOptionalNumber(slot, 'manualPayment')
  };
  if (includeMortgageStartMonth) {
    financing.mortgageStartMonth = readNumber(slot, 'mortgageStartMonth');
  }
  return financing;
}

function readPurchaseCosts(slot, type) {
  const purchaseCosts = {
    taxStatus: readRaw(slot, 'taxStatus') || 'single',
    manualPurchaseTax: readOptionalRaw(slot, 'manualPurchaseTax'),
    brokerPct: readOptionalNumber(slot, 'brokerPct'),
    lawyerPct: readOptionalNumber(slot, 'lawyerPct'),
    mortgageFixedCost: readOptionalNumber(slot, 'mortgageFixedCost'),
    registryFixedCost: readOptionalNumber(slot, 'registryFixedCost'),
    manualRequiredCosts: readOptionalRaw(slot, 'manualRequiredCosts'),
    inspectionCost: readNumber(slot, 'inspectionCost'),
    advisorCost: readNumber(slot, 'advisorCost'),
    renovationCost: readNumber(slot, 'renovationCost'),
    furnitureCost: readNumber(slot, 'furnitureCost'),
    extraCosts: readNumber(slot, 'extraCosts')
  };
  if (type === 'case2') {
    purchaseCosts.contractorLegalCost = readOptionalNumber(slot, 'contractorLegalCost');
    purchaseCosts.upgrades = readNumber(slot, 'upgrades');
  }
  return purchaseCosts;
}

function readInvestment(slot) {
  return {
    monthlyInvestment: readNumber(slot, 'monthlyInvestment')
  };
}

function readResidentialRent(slot) {
  return {
    rentPaid: readNumber(slot, 'rentPaid')
  };
}

function readMoving(slot, { includeExtraCosts = false } = {}) {
  const moving = {
    moveCost: readNumber(slot, 'moveCost'),
    moveCount: readOptionalNumber(slot, 'moveCount')
  };
  if (includeExtraCosts) {
    moving.extraCosts = readNumber(slot, 'extraCosts');
  }
  return moving;
}

function readCase1(slot) {
  return createScenarioData('case1', {
    property: readProperty(slot),
    financing: readFinancing(slot),
    purchaseCosts: readPurchaseCosts(slot, 'case1'),
    investment: readInvestment(slot)
  });
}

function readCase2(slot) {
  return createScenarioData('case2', {
    property: readProperty(slot),
    financing: readFinancing(slot, { includeMortgageStartMonth: true }),
    purchaseCosts: readPurchaseCosts(slot, 'case2'),
    delivery: {
      waitMonths: readNumber(slot, 'waitMonths')
    },
    temporaryHousing: {
      rentUntilDelivery: readNumber(slot, 'rentUntilDelivery'),
      bridgeMonthlyCost: readNumber(slot, 'bridgeMonthlyCost')
    },
    investment: readInvestment(slot)
  });
}

function readCase3(slot) {
  return createScenarioData('case3', {
    property: readProperty(slot),
    financing: readFinancing(slot),
    purchaseCosts: readPurchaseCosts(slot, 'case3'),
    rentalIncome: {
      rentReceived: readNumber(slot, 'rentReceived'),
      manualVacancy: readOptionalNumber(slot, 'manualVacancy'),
      manualRentTax: readOptionalNumber(slot, 'manualRentTax')
    },
    residentialRent: readResidentialRent(slot),
    moving: readMoving(slot),
    investment: readInvestment(slot)
  });
}

function readCase4(slot) {
  return createScenarioData('case4', {
    residentialRent: readResidentialRent(slot),
    moving: readMoving(slot, { includeExtraCosts: true }),
    investment: readInvestment(slot)
  });
}

/**
 * Reads one slot's editable fields into ScenarioData for the given case type.
 * Returns null for type "none" or unknown types.
 */
export function readScenarioData(slot, type) {
  if (type === 'case1') return readCase1(slot);
  if (type === 'case2') return readCase2(slot);
  if (type === 'case3') return readCase3(slot);
  if (type === 'case4') return readCase4(slot);
  return null;
}

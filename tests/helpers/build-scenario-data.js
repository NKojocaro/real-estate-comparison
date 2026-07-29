// ARCHITECTURE NOTE (tests only):
// Shapes the flat DOM-field-style "inputs" objects stored in the golden baseline's
// `cases.*` entries into ScenarioData, mirroring the grouping performed by
// js/inputs/scenario-data-reader.js (property/financing/purchaseCosts/etc.).
// This is plain data construction only — no business calculation, no warning
// generation, no reimplementation of any calculation or presentation logic.

import { createUserInputs } from '../../js/contracts/user-inputs.js';
import { createMarketData } from '../../js/contracts/market-data.js';
import {
  createCase1ScenarioData,
  createCase3ScenarioData,
  createCase4ScenarioData,
  optionalNumber,
  optionalRaw
} from '../../js/contracts/scenario-data.js';

function isProvided(v) {
  return v !== '' && v !== null && v !== undefined;
}

function optNum(v) {
  const provided = isProvided(v);
  return optionalNumber(provided ? Number(v) : 0, provided);
}

function optRaw(v) {
  const provided = isProvided(v);
  return optionalRaw(provided ? String(v) : '');
}

export function buildUserInputs(userInputs) {
  return createUserInputs(userInputs);
}

export function buildMarketData(marketDataActive) {
  return createMarketData(marketDataActive);
}

function property(inputs) {
  return {
    price: inputs.price,
    plannedEquity: inputs.equity,
    endTaxes: inputs.endTaxes,
    manualMaintenance: optNum(inputs.manualMaintenance),
    manualSelling: optNum(inputs.manualSelling)
  };
}

function financing(inputs) {
  return {
    mortgageYears: inputs.mortgageYears,
    ltvLimit: inputs.ltvLimit,
    manualMortgage: optRaw(inputs.manualMortgage),
    manualPayment: optNum(inputs.manualPayment)
  };
}

function purchaseCosts(inputs) {
  return {
    taxStatus: inputs.taxStatus,
    manualPurchaseTax: optRaw(inputs.manualPurchaseTax),
    brokerPct: optNum(inputs.brokerPct),
    lawyerPct: optNum(inputs.lawyerPct),
    mortgageFixedCost: optNum(inputs.mortgageFixedCost),
    registryFixedCost: optNum(inputs.registryFixedCost),
    manualRequiredCosts: optRaw(inputs.manualRequiredCosts),
    inspectionCost: inputs.inspectionCost,
    advisorCost: inputs.advisorCost,
    renovationCost: inputs.renovationCost,
    furnitureCost: inputs.furnitureCost,
    extraCosts: inputs.extraCosts
  };
}

export function buildCase1ScenarioData(inputs) {
  return createCase1ScenarioData({
    property: property(inputs),
    financing: financing(inputs),
    purchaseCosts: purchaseCosts(inputs),
    investment: { monthlyInvestment: inputs.monthlyInvestment }
  });
}

export function buildCase3ScenarioData(inputs) {
  return createCase3ScenarioData({
    property: property(inputs),
    financing: financing(inputs),
    purchaseCosts: purchaseCosts(inputs),
    rentalIncome: {
      rentReceived: inputs.rentReceived,
      manualVacancy: optNum(inputs.manualVacancy),
      manualRentTax: optNum(inputs.manualRentTax)
    },
    residentialRent: { rentPaid: inputs.rentPaid },
    moving: {
      moveCost: inputs.moveCost,
      moveCount: optNum(inputs.moveCount)
    },
    investment: { monthlyInvestment: inputs.monthlyInvestment }
  });
}

export function buildCase4ScenarioData(inputs) {
  return createCase4ScenarioData({
    residentialRent: { rentPaid: inputs.rentPaid },
    moving: {
      moveCost: inputs.moveCost,
      moveCount: optNum(inputs.moveCount),
      extraCosts: inputs.extraCosts
    },
    investment: { monthlyInvestment: inputs.monthlyInvestment }
  });
}

export { optNum, optRaw };

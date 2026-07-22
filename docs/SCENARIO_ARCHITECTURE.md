# Scenario Architecture

## Why Scenarios exist

This calculator does not compare assets in isolation.
It compares complete financial strategies over a chosen period.

Each strategy is represented by a Scenario.
A Scenario answers one question:

**If the user follows this strategy for the selected period, what will the final financial result be?**

That result is expressed mainly as final net worth, with supporting detail from the components that produced it.

---

## Components vs Scenarios

**Business Components** are reusable calculation engines.
Examples:

- Financing
- Mortgage
- Property
- Purchase Costs
- Rent
- Cashflow
- Investment Account
- Net Worth

Each component owns one business domain.
It knows how to calculate that domain from clear inputs and return clear outputs.

A Scenario does not replace those calculations.
A Scenario **assembles** them.

---

## Responsibility of a Scenario

A Scenario is responsible only for:

- deciding which components participate
- determining the calculation order
- passing outputs from one component to the next
- returning one complete result object

It must not re-implement business math that already lives inside a component.
If a formula belongs to Financing, Mortgage, Rent, or another domain, it stays in that component.

---

## Existing Version 22 Scenarios

Version 22 includes four scenarios.
They are different combinations of the same reusable components, not four separate calculation engines.

Detailed assembly of each scenario is documented in the Scenario Architecture Mapping review produced for this project.
This document states the philosophy only; that mapping holds the per-scenario detail.

---

## Future Scenarios

New scenarios should be built by composing existing components whenever possible.

Create a new business component only when the product needs an entirely new calculation domain.
Examples of domains that would justify a new component:

- pension
- commercial property
- private lending
- alternative investments

Do not invent new components for strategy variants that can already be expressed by wiring existing ones differently.

---

## Long-term vision

The project is moving toward this flow:

```text
User Inputs
↓
Scenario
↓
Business Components
↓
Result
↓
User Interface
```

This separation supports:

- easier maintenance
- easier testing
- easier addition of new scenarios
- easier addition of future business components

---

## Guiding Principles

- Components calculate.
- Scenarios compose.
- Results summarize.
- UI presents.
- Every responsibility belongs in one place only.

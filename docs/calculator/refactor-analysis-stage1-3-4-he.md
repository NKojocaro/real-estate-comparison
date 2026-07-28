# מפרט תכנון לריפקטור מערכת השוואת נדל״ן ושוק ההון

**היקף המסמך:** מיפוי חוזי הנתונים הקיימים, הגדרת ארכיטקטורת בלוקים, הגדרה הצהרתית של ארבעת המקרים, כללי תאימות לגרסה 22 ושאלות עסקיות שדורשות הכרעה.

**מצב:** מסמך תכנון בלבד. לא בוצע שינוי בקוד. ההכרעות לגבי `plannedEquity`, ביטול `monthlyInvestment`, חריגה תזרימית ואירועים הוניים עתידיים עודכנו במסמך.

---

## 1. עקרונות מחייבים לתהליך

1. בשלב הארכיטקטוני הראשון התוצאה המספרית והתצוגתית חייבת להישאר זהה לגרסה 22.
2. יש להפריד בין:
   - **הגדרת מקרה** — אילו מרכיבים כלכליים קיימים ובאילו תנאים.
   - **בלוק עסקי** — חישוב של מרכיב כלכלי אחד והפקת השפעות סטנדרטיות.
   - **מדיניות מימון** — כיצד הון ותזרים מממנים את ההשפעות.
   - **מנוע זמן והשקעה** — סדר החודשים, אירועים חד־פעמיים, השקעת יתרות וגירעונות.
   - **אגרגציית תוצאה** — יצירת `ScenarioResult` אחיד.
3. כל בלוק עסקי חדש יהיה טהור: ללא DOM, ללא `window`, ללא `localStorage` וללא בניית מזהי HTML.
4. ההבדל בין שדה ריק לבין `0` נשמר בכל שדה Override.
5. `case2` יוגדר במפרט, אך כל עוד נדרשת תאימות מלאה יש להתייחס אליו כאל Legacy ולהימנע משיפור חלקי של הנוסחאות.
6. במהלך המעבר יש לשמור Adapter שמחזיר את מבנה `ScenarioResult` הקיים, כדי שהממשק, ה־CSV ונקודות האיזון ימשיכו לעבוד.

---

# שלב 1 — מיפוי חוזי הנתונים הקיימים

## 1.1 לפי מה קובעים את מעמדו של כל שדה

לכל שדה יש לקבוע תשעה מאפיינים:

| מאפיין | השאלה שנבדקת |
|---|---|
| בעלות | מי שולט בערך: משתמש, הנחת שוק, מקרה, מנוע או תוצאה? |
| משמעות עסקית | מה הערך מייצג בעולם הכלכלי? |
| תזמון | קבוע, התחלתי, חד־פעמי בחודש מסוים, חודשי או סופי? |
| מקור מימון | הון, תזרים חודשי, הכנסה חודשית, נכס/חוב או תצוגה בלבד? |
| חובה/רשות | האם המקרה יכול לפעול בלעדיו? |
| Fallback | מה קורה כשהשדה ריק, אפס או לא תקין? |
| צרכנים | אילו פונקציות או בלוקים משתמשים בו? |
| יעד ארכיטקטוני | לאיזה חוזה או בלוק הוא צריך להשתייך במבנה החדש? |
| החלטת מעבר | נשמר, נגזר, משנה שם, מתאחד, מוסר או נשאר זמנית לתאימות? |

## 1.2 עטיפות Optional — כלל רוחבי

### `OptionalNumber`

```js
{ value: number, provided: boolean }
```

- `provided: false` — השדה נשאר ריק, ולכן מותר להפעיל ברירת מחדל.
- `provided: true, value: 0` — המשתמש הזין במפורש אפס, ולכן אין להפעיל ברירת מחדל.

### `OptionalRaw`

```js
{ raw: string, provided: boolean }
```

משמש כיום בשדות שנפרסים מאוחר יותר באמצעות `parseInputNumber`, ובהם משכנתה ידנית, מס רכישה ידני ועלויות חובה ידניות.

**החלטה:** בשלב שמירת התאימות העטיפות נשמרות. במבנה הסופי מומלץ שה־UI Adapter יבצע Parsing ויעביר למנוע `OptionalNumber`, אבל רק לאחר בדיקות רגרסיה.

---

## 1.3 חוזה `UserInputs`

| שדה | משמעות נוכחית | סיווג נוכחי | שימוש עיקרי | יעד חדש | החלטה |
|---|---|---|---|---|---|
| `years` | תקופת ההשוואה בשנים | קלט גלובלי | נכס, אינפלציה, מעברים, תצוגה | `ComparisonInput.horizonYears` | נשמר; אפשר לשנות שם פנימי בלבד |
| `months` | מספר חודשי הסימולציה | נגזר | כל מנוע הזמן והמשכנתה | `ComparisonInput.horizonMonths` | נגזר תמיד מ־`years`; לא קלט משתמש |
| `equityAvailable` | הון זמין כולל | קלט גלובלי הוני | תכנון מימון ויתרה להשקעה | `FundingInput.totalAvailableCapital` | משנה שם ומשמעות מוגדרת היטב |
| `monthlyHousingBudget` | תקציב חודשי שמושווה לעלות הדיור נטו | קלט גלובלי חודשי | `simulateInvestment` | `FundingInput.monthlyCashflowCapacity` | מוחלף במודל החדש |
| `freeMonthlyCash` | תזרים נוסף מעבר לתקציב הדיור | קלט גלובלי חודשי | מופקד להשקעה או מכסה חריגה | מתאחד לתוך `monthlyCashflowCapacity` | מוסר לאחר Migration |

### משמעות היעד החדש

```js
{
  horizonYears,
  horizonMonths,
  totalAvailableCapital,
  monthlyCashflowCapacity
}
```

- `totalAvailableCapital` הוא מקור לכל שימוש הוני וחד־פעמי.
- `monthlyCashflowCapacity` הוא מקור חודשי לכל הוצאה חודשית.
- הכנסות חודשיות, כגון שכירות נכנסת, מצטרפות לתזרים החודשי.
- יתרות חיוביות מופנות להשקעה כברירת מחדל.

---

## 1.4 חוזה `MarketData`

| שדה | משמעות | בעלים | בלוק יעד | תזמון/השפעה | החלטה |
|---|---|---|---|---|---|
| `appreciation` | עליית ערך נכס שנתית | הנחת שוק | `property` | שווי סופי | נשמר |
| `inflation` | אינפלציה להצגת ערך ריאלי | הנחת שוק | `resultAggregator` | שווי ריאלי סופי | נשמר |
| `mortgageRate` | ריבית משכנתה שנתית | הנחת שוק | `mortgage` | תשלום ויתרה | נשמר |
| `altReturn` | תשואה שנתית בשוק ההון | הנחת שוק | `capitalMarket` | צמיחה חודשית | נשמר |
| `monthlyAlt` | תשואה חודשית נגזרת | מנוע | `capitalMarket` | כל חודש | נגזר; לא נשמר כקלט |
| `capitalGainsTax` | מס רווחי הון | הנחת שוק | `capitalMarket` | סיום התקופה | נשמר |
| `rentGrowth` | עליית שכירות שנתית | הנחת שוק | בלוקי שכירות | צמיחה חודשית | נשמר |
| `monthlyRentGrowth` | עליית שכירות חודשית נגזרת | מנוע | בלוקי שכירות | כל חודש | נגזר; לא נשמר כקלט |
| `constructionIndex` | מדד תשומות בנייה | הנחת שוק | `offPlanDelivery` | אירוע חד־פעמי עתידי | נשמר |
| `maintenancePct` | תחזוקה שנתית כאחוז מהמחיר | הנחת שוק | `property` | הוצאה חודשית נגזרת | נשמר |
| `vacancyMonths` | חודשי ריקנות בשנה | הנחת שוק | `rentalIncome` | הפחתת הכנסה חודשית | נשמר |
| `rentTaxPct` | מס/הוצאות על שכירות נכנסת | הנחת שוק | `rentalIncome` | הפחתת הכנסה חודשית | נשמר |
| `sellingCostPct` | עלות מכירה בסוף | הנחת שוק | `property` | עלות סופית | נשמר |
| `vatPct` | מע״מ על שירותי רכישה | הנחת שוק | `purchaseCosts` | הוצאה הונית | נשמר |
| `brokerPct` | תיווך ברירת מחדל | הנחת שוק | `purchaseCosts` | הוצאה הונית | נשמר |
| `lawyerPct` | עו״ד ברירת מחדל | הנחת שוק | `purchaseCosts` | הוצאה הונית | נשמר |
| `mortgageFixedCost` | עלויות משכנתה קבועות | הנחת שוק | `purchaseCosts` | הוצאה הונית | נשמר |
| `registryFixedCost` | אגרות ורישום | הנחת שוק | `purchaseCosts` | הוצאה הונית | נשמר |
| `contractorLegalCost` | עו״ד קבלן/רישום זכויות | הנחת שוק | `purchaseCosts` ב־case2 | הוצאה הונית | נשמר |

**החלטה:** `MarketData` יישאר חוזה גלובלי נפרד. בלוקים יקבלו רק את תת־קבוצת ההנחות שהם צריכים, דרך Context או Selector, ולא את כל האובייקט ללא הבחנה.

---

## 1.5 חוזי `ScenarioData` לפי קבוצות

### קבוצה `property`

| שדה | משמעות | תזמון | חובה | Fallback | בלוק יעד | החלטה |
|---|---|---|---|---|---|---|
| `price` | מחיר/שווי נכס בתחילת הדרך | התחלתי | כן במקרי נכס | 0 כיום | `property`, `purchaseFunding`, `purchaseCosts` | נשמר |
| `plannedEquity` | הון שהמשתמש מתכנן להקצות לעסקה | התחלתי | כן במקרי רכישה בשלב הנוכחי | 0 | `purchaseFunding` | נשמר כקלט ידני; בעתיד ניתן להמירו להקצאה באחוזים מתוך ההון הכולל ולמילוי אוטומטי |
| `endTaxes` | מס שבח/קנסות בסוף | סופי | לא | 0 | `property` | נשמר; יש לשנות שם ל־`terminalTaxes` |
| `manualMaintenance` | תחזוקה שנתית ידנית | חודשי לאחר המרה | לא | `maintenancePct` | `property` | נשמר כ־Optional |
| `manualSelling` | עלות מכירה ידנית | סופי | לא | `sellingCostPct` | `property` | נשמר כ־Optional |

### קבוצה `financing`

| שדה | משמעות | תזמון | חובה | Fallback | בלוק יעד | החלטה |
|---|---|---|---|---|---|---|
| `mortgageYears` | תקופת המשכנתה | קבוע | כן אם יש משכנתה | 0 | `mortgage` | נשמר |
| `ltvLimit` | מגבלת מימון בנקאית | התחלתי | לא | 75% בתרחיש | `purchaseFunding` | נשמר |
| `manualMortgage` | סכום משכנתה ידני | התחלתי | לא | מחיר פחות הון מתוכנן | `purchaseFunding` | נשמר כ־Optional |
| `manualPayment` | החזר חודשי ידני | חודשי | לא | שפיצר | `mortgage` | נשמר כ־Optional |
| `mortgageStartMonth` | חודש תחילת המשכנתה | חודשי/תזמון | רק case2 | 0 | `mortgage` / `offPlanDelivery` | נשמר בפרופיל תזמון, לא בליבת המימון |

### קבוצה `purchaseCosts`

| שדה | משמעות | סוג | Fallback | בלוק יעד | החלטה |
|---|---|---|---|---|---|
| `taxStatus` | סטטוס מס רכישה | כלל חישוב | `single` | `purchaseCosts` | נשמר |
| `manualPurchaseTax` | מס רכישה ידני | הוצאה הונית | חישוב מדרגות | `purchaseCosts` | נשמר Optional |
| `brokerPct` | אחוז תיווך | הוצאה הונית | הנחת שוק | `purchaseCosts` | נשמר Optional; 0 מבטל |
| `lawyerPct` | אחוז עו״ד | הוצאה הונית | הנחת שוק | `purchaseCosts` | נשמר Optional |
| `mortgageFixedCost` | עלויות משכנתה קבועות | הוצאה הונית | הנחת שוק | `purchaseCosts` | נשמר Optional |
| `registryFixedCost` | אגרות ורישום | הוצאה הונית | הנחת שוק | `purchaseCosts` | נשמר Optional |
| `contractorLegalCost` | עו״ד קבלן | הוצאה הונית | הנחת שוק | `purchaseCosts` | case2 בלבד |
| `manualRequiredCosts` | דריסה של כל עלויות החובה | הוצאה הונית | חישוב אוטומטי | `purchaseCosts` | נשמר Optional |
| `inspectionCost` | בדק בית | הוצאה הונית | 0 | `purchaseCosts` | נשמר |
| `advisorCost` | ייעוץ/ליווי | הוצאה הונית | 0 | `purchaseCosts` | נשמר |
| `renovationCost` | שיפוץ/התאמות | הוצאה הונית | 0 | `purchaseCosts` | נשמר |
| `furnitureCost` | ריהוט/מוצרי חשמל | הוצאה הונית | 0 | `purchaseCosts` | נשמר |
| `extraCosts` | תוספות רכישה אחרות | הוצאה הונית | 0 | `purchaseCosts` | לשנות שם ל־`otherPurchaseCosts` |
| `upgrades` | שדרוגי דירה חדשה | הוצאה הונית | 0 | `purchaseCosts` | case2 בלבד |

### קבוצה `investment`

| שדה | משמעות נוכחית | התנהגות נוכחית | יעד | החלטה |
|---|---|---|---|---|
| `monthlyInvestment` | השקעה חודשית נוספת מעבר לעודף התקציבי ול־`freeMonthlyCash` | מתווספת כל חודש במודל Legacy | `capitalMarket` או `FundingPolicy` | נשמר לתאימות `legacy-v22` בלבד; מוסר ב־`unified-v1`, משום שכל יתרה חודשית מושקעת אוטומטית |

### קבוצה `residentialRent`

| שדה | משמעות | תזמון | בלוק יעד | החלטה |
|---|---|---|---|---|
| `rentPaid` | שכירות התחלתית למגורים | הוצאה חודשית צומחת | `residentialRent` | נשמר |

### קבוצה `rentalIncome`

| שדה | משמעות | תזמון | Fallback | בלוק יעד | החלטה |
|---|---|---|---|---|---|
| `rentReceived` | שכירות ברוטו התחלתית מהנכס | הכנסה חודשית צומחת | 0 | `rentalIncome` | נשמר |
| `manualVacancy` | ריקנות ידנית בחודשים לשנה | מפחית הכנסה חודשית | `vacancyMonths` | `rentalIncome` | נשמר Optional |
| `manualRentTax` | מס/הוצאות ידניים באחוזים | מפחית הכנסה חודשית | `rentTaxPct` | `rentalIncome` | נשמר Optional |

### קבוצה `moving`

| שדה | משמעות | תזמון | Fallback | בלוק יעד | החלטה |
|---|---|---|---|---|---|
| `moveCost` | עלות לכל מעבר | אירוע הוני | 0 | `movingCosts` | נשמר |
| `moveCount` | מספר מעברים | קובע מספר אירועים | `defaultMoves(years)` | `movingCosts` | נשמר Optional |
| `extraCosts` | עלויות חד־פעמיות נוספות ב־case4 | אירוע הוני בחודש 0 | 0 | `movingCosts` | לשנות שם ל־`initialExtraMovingCosts` כדי למנוע התנגשות סמנטית |

### קבוצה `delivery` — case2

| שדה | משמעות | תזמון | בלוק יעד | החלטה |
|---|---|---|---|---|
| `waitMonths` | חודשים עד מסירה | מגדיר שלב זמני | `offPlanDelivery` | נשמר |

### קבוצה `temporaryHousing` — case2

| שדה | משמעות | תזמון | בלוק יעד | החלטה |
|---|---|---|---|---|
| `rentUntilDelivery` | שכירות לפני מסירה | הוצאה חודשית צומחת עד המסירה | `temporaryHousing` | נשמר |
| `bridgeMonthlyCost` | עלות מימון ביניים | הוצאה חודשית עד המסירה | `bridgeFinancing` או `offPlanDelivery` | נשמר |

---

## 1.6 חוזה `ScenarioInput`

| שדה | תפקיד נוכחי | יעד | החלטה |
|---|---|---|---|
| `user` | `UserInputs` גלובלי | `comparisonInput` / `fundingInput` | נשמר במבנה חדש |
| `market` | הנחות שוק פעילות | `marketData` | נשמר |
| `slot` | מספר חלופה בממשק | `scenarioMeta.slot` | נשאר Metadata בלבד |
| `type` | מזהה case1–case4 | `scenarioDefinitionId` | נשמר לתאימות; מנוע טוען Definition |
| `name` | שם תצוגה | `scenarioMeta.name` | נשאר Metadata |
| `scenarioData` | קלט פרטני למקרה | `blockInputs` | יומר לפי הגדרת המקרה |
| `monthlyTargetInvestment` | שכפול של `scenarioData.investment.monthlyInvestment` | אין צורך בכפילות | מוסר לאחר case2 Migration |
| `globals` | Merge שטוח של user + market | אין במנוע החדש | מוסר לאחר case2/case4 Migration |

### מבנה יעד מוצע

```js
{
  meta: { slot, name, definitionId },
  comparison: { horizonYears, horizonMonths },
  funding: { totalAvailableCapital, monthlyCashflowCapacity },
  market: { ... },
  blockInputs: { ... }
}
```

---

## 1.7 חוזה `ScenarioResult`

### שדות ליבה שיישארו בתוצאה פנימית

| קבוצה | שדות | מקור עתידי |
|---|---|---|
| שורה תחתונה | `netWorth`, `realNet` | `resultAggregator` |
| נכס | `propertyFinal`, `selling` | `property` |
| חוב | `mortgageBalance` | `mortgage` |
| השקעה | `investmentGross`, `investmentNet`, `investmentTax`, `investmentGain` | `capitalMarket` |
| מימון הוני | `actualEquity`, `entryCosts`, `initialInvest` | `capitalFunding` + בלוקים |
| תזרים | `monthlyDeposits`, `deficit`, `deficitReasons`, `monthsOver`, `maxMonthlyOver`, `totalMonthlyOver`, `totalHousing`, `totalFreeCash`, `totalHousingSurplus`, `totalNetMonthlyToInvest` | `FundingPolicy` |
| משכנתה | `mortgagePayment` | `mortgage` |
| מדדי case3 | `netRentAvg`, `rentGap` | `rentalIncome` + Definition metric |
| מדדי case4 | `moveCountUsed`, `movingTotal`, `avgRent` | בלוקי שכירות/מעבר |

### שדות מעבר ותצוגה

| שדה | מצב | יעד |
|---|---|---|
| `calculatedFields` | Mapping לשדות readonly בממשק | Adapter תצוגה; לא מנוע עסקי |
| `warnings` | מערך HTML | בשלב ראשון נשמר; בהמשך Warning objects + renderer |
| `details` | אובייקט פנימי לא אחיד | `trace` או `blockResults`; לא חוזה UI קבוע |
| `plan`, `stats`, `sim`, `manualPayment` | משמשים את orchestration לבניית אזהרות ושדות | יישמרו ב־`blockResults`/`diagnostics`, לא Top-level ציבורי |

### כלל תאימות

בשלב הריפקטור הראשון מנוע הבלוקים יחזיר תוצאה פנימית חדשה, ולאחר מכן `LegacyV22ResultAdapter` יבנה את כל המפתחות הקיימים באותם שמות ובאותם ערכים.

---

# שלב 2 — כללים עסקיים ואינווריאנטים שיש להקפיא לפני קוד

זהו שלב תכנון שאינו דורש שינוי קוד.

## 2.1 אינווריאנטים של תאימות V22

1. אותה קלטה חייבת להחזיר אותם ערכים עבור כל שדות `ScenarioResult` המוצגים.
2. סדר האירועים בחודש נשמר: אירועים חד־פעמיים → חישוב תזרים חודשי → הפקדה/משיכה → צמיחת השקעה.
3. אירוע שחורג מטווח החודשים נצמד כיום לחודש האחרון; אין לשנות זאת בשלב התאימות.
4. `0` ידני ממשיך לבטל Fallback בשדות Optional.
5. נוסחאות משכנתה, מס רכישה, עליית נכס, ריקנות, מס שכירות ומס רווחי הון אינן משתנות בריפקטור.
6. `case2` שומר את ההתנהגות המיוחדת שלו, גם אם היא אינה אידאלית.
7. נקודת האיזון ממשיכה לשכפל `ScenarioInput`, לשנות רק שכירות למגורים ולבצע 35 איטרציות.

## 2.2 הפרדת מושגים במודל החדש

- **הון זמין:** מלאי התחלתי ויתרה שנצברת/נמשכת דרך השקעות.
- **שימוש הוני:** רכישת נכס, עלויות רכישה, מעבר, מדד תשומות וכל הוצאה שאינה חודשית.
- **יכולת תזרימית חודשית:** הסכום שהמשתמש יכול להעמיד בכל חודש.
- **הכנסה חודשית:** תוספת לתזרים של אותו חודש, למשל שכירות נכנסת.
- **הוצאה חודשית:** משכנתה, שכירות, תחזוקה, מימון ביניים.
- **עודף חודשי:** יכולת + הכנסות − הוצאות; מופנה להשקעה.
- **חוסר חודשי:** אינו מצב מתוכנן במודל החדש. בחירת משכנתה והוצאות חודשיות צריכה לעמוד ביכולת התזרימית; חריגה תיחשב כשל התאמה או אזהרת תקינות ולא כמקור מימון רגיל.
- **יתרת הון:** לאחר שימושים הוניים; מופנית להשקעה.

---

# שלב 3 — ארכיטקטורת הבלוקים

## 3.1 חלוקת המערכת לשכבות

```text
UI / Storage / CSV
        ↓ adapters
ScenarioInput + ScenarioDefinition
        ↓
Scenario Compiler / Dependency Resolver
        ↓
Business Blocks
        ↓ standard economic effects
Funding Policy + Timeline Engine
        ↓
Capital Market Account
        ↓
Result Aggregator
        ↓
Legacy V22 Result Adapter / UI
```

## 3.2 מהו בלוק

בלוק מייצג מרכיב כלכלי אחד. הוא:

- מקבל קלט מוגדר ותוצאות של תלויות.
- מפעיל פונקציות עסקיות קיימות.
- אינו יודע איזה Case מפעיל אותו.
- אינו יודע מהו DOM.
- מחזיר השפעות כלכליות במבנה אחיד.

### חוזה מוצע לבלוק

```js
{
  id: 'mortgage',
  version: 1,
  dependsOn: ['purchaseFunding'],

  validate({ input, context, dependencies }) => ValidationIssue[],

  prepare({ input, context, dependencies }) => ({
    values: {},
    diagnostics: {}
  }),

  emit({ state, context, dependencies }) => ({
    initialCapitalUses: [],
    capitalEvents: [],
    monthlyFlows: [],
    terminalPositions: [],
    metrics: {},
    warnings: []
  })
}
```

## 3.3 מבני ההשפעות האחידים

### שימוש הוני התחלתי

```js
{
  id,
  sourceBlock,
  amount,
  category,
  description
}
```

נועד לסכום שננעל לפני יצירת יתרת ההשקעה, לדוגמה הון עצמי בפועל בנכס.

### אירוע הוני

```js
{
  id,
  sourceBlock,
  month,
  direction: 'income' | 'expense',
  amount,
  category,
  description
}
```

דוגמאות: עלויות רכישה, מעבר, מדד תשומות.

### תזרים חודשי

```js
{
  id,
  sourceBlock,
  direction: 'income' | 'expense',
  category,
  startMonth,
  endMonthExclusive,
  amountAt(month, context),
  description
}
```

דוגמאות: החזר משכנתה, שכירות למגורים, תחזוקה, שכירות נכנסת.

### פוזיציה סופית

```js
{
  id,
  sourceBlock,
  kind: 'asset' | 'liability' | 'cost',
  amount,
  category,
  description
}
```

דוגמאות: שווי נכס, יתרת משכנתה, עלות מכירה.

## 3.4 קטלוג הבלוקים העסקיים

### 1. `purchaseFunding`

- קלט: מחיר, הון מתוכנן, LTV, משכנתה ידנית, הון זמין.
- משתמש ב־`financePlan`.
- מייצא: `bankMax`, `desiredMortgage`, `mortgage`, `equityNeeded`, `actualEquityUsed`, `fundingGap`.
- מפיק שימוש הוני התחלתי: `actualEquityUsed`.
- אינו מחשב תשלום משכנתה.

### 2. `purchaseCosts`

- קלט: מחיר, סוג רכישה, הנחות שוק, Overrides ותוספות.
- משתמש ב־`calcPurchaseCosts`.
- מפיק אירוע הוני של סך עלויות הרכישה.
- מייצא פירוט עלויות לצורכי תצוגה.

### 3. `mortgage`

- תלוי ב־`purchaseFunding`.
- קלט: סכום משכנתה, ריבית, שנים, חודש התחלה, החזר ידני.
- משתמש ב־`mortgageStats`.
- מפיק הוצאה חודשית לפי טווח התשלום.
- מפיק פוזיציה סופית מסוג Liability עבור יתרת החוב.

### 4. `property`

- קלט: מחיר, אופק, עליית ערך, תחזוקה, עלות מכירה ומסי סוף.
- משתמש ב־`calculateProperty`.
- מפיק הוצאת תחזוקה חודשית, עם חודש התחלה שמגיע מהגדרת המקרה.
- מפיק נכס סופי ועלות סופית של מכירה/מסים.

### 5. `residentialRent`

- קלט: שכירות התחלתית וצמיחת שכירות.
- משתמש ב־`calculateRentPaid`.
- מפיק הוצאה חודשית.
- מייצא שכירות ממוצעת.

### 6. `rentalIncome`

- קלט: שכירות ברוטו, צמיחה, ריקנות ומס/הוצאות.
- משתמש ב־`calculateRentalIncome`.
- מפיק הכנסה חודשית נטו.
- מייצא שכירות נטו ממוצעת.

### 7. `movingCosts`

- קלט: עלות מעבר, מספר מעברים, אופק ועלויות נוספות.
- משתמש ב־`oneTimeEventsFromMoving` ו־`defaultMoves`.
- מפיק אירועים הוניים בתזמון הקיים.
- מייצא מספר מעברים וסכום כולל.

### 8. `temporaryHousing`

- קלט: שכירות עד מסירה, חודש מסירה וצמיחת שכירות.
- מפיק הוצאה חודשית עד המסירה.

### 9. `bridgeFinancing`

- קלט: עלות חודשית וחודש מסירה.
- מפיק הוצאה חודשית עד המסירה.

### 10. `offPlanDelivery`

- קלט: מחיר, זמן המתנה ומדד תשומות.
- מפיק אירוע הוני של מדד תשומות בחודש המסירה.
- מייצא `deliveryMonth` שמגדיר תחילת תחזוקה.
- אינו אחראי לשכירות הזמנית או למשכנתה, אלא רק לתזמון ולמדד.

## 3.5 בלוקי ליבה גלובליים — מופעלים בכל מקרה

### `capitalFunding`

- מקבל את ההון הכולל.
- מחיל שימושים הוניים ואירועים הוניים לפי מדיניות.
- קובע את היתרה להשקעה ואת החוסר ההוני.

### `monthlyFunding`

- מקבל יכולת חודשית.
- בכל חודש מצרף הכנסות ומפחית הוצאות.
- מייצר עודף להשקעה או חוסר תזרימי.

### `capitalMarket`

- מנהל חשבון השקעה, בסיס מס, הפקדות, משיכות, צמיחה ומס סופי.
- במודל החדש מקבל את יתרת ההון ואת העודפים החודשיים כברירת מחדל.
- נחשב בלוק חובה גלובלי, לא רכיב שכל Case צריך לשכפל.

### `resultAggregator`

- אוסף נכסים, התחייבויות, עלויות סופיות, השקעות וחוסרים.
- מחשב שווי נטו נומינלי וריאלי.

## 3.6 מדיניות מימון נפרדת מהבלוקים

```js
fundingPolicy: 'legacy-v22' | 'unified-v1'
```

### `legacy-v22`

מחקה במדויק את `simulateInvestment` הנוכחי:

- יתרת ההון לאחר `actualEquity` היא ההשקעה ההתחלתית.
- אירועים חד־פעמיים נמשכים מחשבון ההשקעה.
- `housingGap = monthlyHousingBudget - netHousingCost`.
- `monthlyToInvest = housingGap + freeMonthlyCash + monthlyInvestment`.
- חוסר חודשי נמשך מחשבון ההשקעה ורק לאחר התרוקנותו הופך לגירעון.

### `unified-v1`

המודל החדש המתוכנן:

- כל שימוש הוני ממומן מ־`totalAvailableCapital`.
- יתרת ההון מושקעת.
- אירוע הוני עתידי ממומן ממאגר ההון הכולל במועד התרחשותו; כל עוד אין קופת רזרבה נפרדת, המשמעות המעשית היא משיכה מחשבון ההשקעה שמחזיק את יתרת ההון.
- בכל חודש: `monthlyCashflowCapacity + monthlyIncome - monthlyExpenses`.
- יתרה חיובית מושקעת אוטומטית.
- אין קלט נפרד של `monthlyInvestment`.
- חוסר חודשי אינו חלק מתכנון תקין של המקרה; הוא מסומן כחריגה או כשל התאמה ולא ממומן אוטומטית מההון.

הפרדה זו מאפשרת להעביר את כל המקרים לבלוקים בלי לשנות תוצאות, ורק לאחר מכן להחליף את מדיניות המימון.

---

# שלב 4 — הגדרה הצהרתית של המקרים

## 4.1 מבנה כללי של `ScenarioDefinition`

```js
{
  id,
  version,
  label,
  requiredInputGroups,
  blocks,
  timing,
  metrics,
  compatibility
}
```

- `requiredInputGroups` קובע מה ה־UI או מקור נתונים אחר חייב לספק.
- `blocks` קובע אילו בלוקים מופעלים ואילו תלויות יש ביניהם.
- `timing` מחבר בין אירועים לשלבים בזמן.
- `metrics` מגדיר מדדים ייחודיים למקרה, ללא שכפול נוסחאות בלוקים.
- `compatibility` מגדיר את מדיניות המימון ו־Adapter התוצאה בשלב המעבר.

---

## 4.2 `case1` — קניית דירה יד שנייה למגורים

### הגדרה עסקית

המשתמש רוכש נכס למגורים, משתמש בהון ובמשכנתה, משלם עלויות רכישה, החזר משכנתה ותחזוקה, ומשקיע את היתרות.

### קבוצות קלט נדרשות

```text
property
financing
purchaseCosts
investment (Legacy בלבד; מוסר ב־`unified-v1`)
```

### בלוקים

```text
purchaseFunding
purchaseCosts
mortgage
property
+ core: capitalFunding, monthlyFunding, capitalMarket, resultAggregator
```

### תלויות

```text
purchaseFunding ← property + financing + total capital
mortgage ← purchaseFunding
purchaseCosts ← property.price + purchaseCosts + market
property ← property + market
```

### תזמון V22

- הון שננעל בנכס: בתחילת הדרך.
- עלויות רכישה: אירוע בחודש 0.
- פער הון מול הבנק: אירוע בחודש 0.
- משכנתה: מתחילה בחודש 0.
- תחזוקה: מתחילה בחודש 0.
- נכס, יתרת חוב ועלות מכירה: סוף התקופה.

### תזרים חודשי V22

```text
הוצאה נטו = החזר משכנתה + תחזוקה
```

---

## 4.3 `case2` — דירה על הנייר ולאחר מכן מגורים

### הגדרה עסקית

רכישת נכס לפני מסירה, תשלום שכירות ומימון ביניים בתקופת ההמתנה, התחלת משכנתה במועד מוגדר, תוספת מדד תשומות ותחזוקה לאחר המסירה.

### קבוצות קלט נדרשות

```text
property
financing (כולל mortgageStartMonth)
purchaseCosts (כולל contractorLegalCost, upgrades)
delivery
temporaryHousing
investment (Legacy בלבד; מוסר ב־`unified-v1`)
```

### בלוקים

```text
purchaseFunding
purchaseCosts
mortgage
offPlanDelivery
temporaryHousing
bridgeFinancing
property
+ core blocks
```

### תלויות

```text
purchaseFunding ← property + financing + total capital
mortgage ← purchaseFunding + financing.mortgageStartMonth
purchaseCosts ← property.price + purchaseCosts + market
offPlanDelivery ← property.price + delivery + constructionIndex
temporaryHousing ← delivery + rentUntilDelivery + rentGrowth
bridgeFinancing ← delivery + bridgeMonthlyCost
property ← deliveryMonth + property + market
```

### תזמון V22 שחייב להישמר בשלב התאימות

- הון ועלויות רכישה: תחילת הדרך.
- שכירות זמנית: חודשים `0..waitMonths-1`, עם צמיחת שכירות.
- מימון ביניים: חודשים `0..waitMonths-1`.
- משכנתה: מתחילה ב־`mortgageStartMonth`, גם אם הוא שונה מחודש המסירה.
- תחזוקה: מתחילה בחודש המסירה.
- מדד תשומות: אירוע הוני בחודש המסירה.
- עליית ערך הנכס מחושבת כיום על כל תקופת ההשוואה מההתחלה, לא רק מהמסירה.

### תזרים חודשי V22

```text
לפני מסירה:
שכירות זמנית + מימון ביניים + משכנתה, אם התחילה

אחרי מסירה:
משכנתה + תחזוקה
```

### הערת סיכון

זהו המקרה היחיד שעדיין קורא חלק מהשדות ישירות מה־DOM. ההגדרה ההצהרתית צריכה לתאר את ההתנהגות הקיימת, אך המימוש שלו בבלוקים צריך להתבצע כמיגרציה מלאה ולא כתיקון חלקי.

---

## 4.4 `case3` — קניית נכס להשקעה ומגורים בשכירות

### הגדרה עסקית

המשתמש רוכש נכס להשקעה עם משכנתה, מקבל ממנו שכירות נטו, ממשיך לשכור דירת מגורים, משלם תחזוקה ועלויות מעבר ומשקיע יתרות.

### קבוצות קלט נדרשות

```text
property
financing
purchaseCosts
rentalIncome
residentialRent
moving
investment (Legacy בלבד; מוסר ב־`unified-v1`)
```

### בלוקים

```text
purchaseFunding
purchaseCosts
mortgage
property
rentalIncome
residentialRent
movingCosts
+ core blocks
```

### תלויות

```text
purchaseFunding ← property + financing + total capital
mortgage ← purchaseFunding
purchaseCosts ← property.price + purchaseCosts + market
property ← property + market
rentalIncome ← rentalIncome + rent assumptions
residentialRent ← residentialRent + rent assumptions
movingCosts ← moving + horizon
```

### תזמון V22

- הון ועלויות רכישה: תחילת הדרך.
- מעבר: אירועים פרוסים לפי `oneTimeEventsFromMoving`.
- משכנתה, תחזוקה, שכירות למגורים והכנסה מהנכס: חודשיים מתחילת התקופה.
- נכס, חוב ומכירה: סוף התקופה.

### תזרים חודשי V22

```text
הוצאה נטו =
משכנתה
+ שכירות למגורים
+ תחזוקת הנכס
- שכירות נטו מהנכס
```

### מדדים ייחודיים

```text
netRentAvg = שכירות נטו ממוצעת
rentGap = שכירות נטו ממוצעת - החזר משכנתה
```

המדד `rentGap` אינו כולל כיום תחזוקה או שכירות למגורים; יש לשמר זאת בשלב התאימות.

---

## 4.5 `case4` — שכירות ושוק ההון בלבד

### הגדרה עסקית

אין רכישת נכס ואין משכנתה. כל ההון מתחיל בשוק ההון, המשתמש משלם שכירות ועלויות מעבר, ויתרות חודשיות מושקעות.

### קבוצות קלט נדרשות

```text
residentialRent
moving
investment (Legacy בלבד; מוסר ב־`unified-v1`)
```

### בלוקים

```text
residentialRent
movingCosts
+ core: capitalFunding, monthlyFunding, capitalMarket, resultAggregator
```

### תזמון V22

- כל ההון הוא השקעה התחלתית.
- עלויות נוספות: אירוע בחודש 0.
- מעברים: אירועים פרוסים על פני התקופה.
- שכירות: הוצאה חודשית צומחת.
- אין נכס, משכנתה או עלות מכירה.

### תזרים חודשי V22

```text
הוצאה נטו = שכירות למגורים
```

### מדדים ייחודיים

```text
moveCountUsed
movingTotal
avgRent
```

---

# שלב 5 — מטריצת בלוקים למקרים

| בלוק | case1 | case2 | case3 | case4 |
|---|:---:|:---:|:---:|:---:|
| `capitalFunding` | חובה | חובה | חובה | חובה |
| `monthlyFunding` | חובה | חובה | חובה | חובה |
| `capitalMarket` | חובה | חובה | חובה | חובה |
| `resultAggregator` | חובה | חובה | חובה | חובה |
| `purchaseFunding` | כן | כן | כן | לא |
| `purchaseCosts` | כן | כן | כן | לא |
| `mortgage` | כן | כן | כן | לא |
| `property` | כן | כן | כן | לא |
| `offPlanDelivery` | לא | כן | לא | לא |
| `temporaryHousing` | לא | כן | לא | לא |
| `bridgeFinancing` | לא | כן | לא | לא |
| `residentialRent` | לא | זמני דרך `temporaryHousing` | כן | כן |
| `rentalIncome` | לא | לא | כן | לא |
| `movingCosts` | לא | לא | כן | כן |

---

# שלב 6 — סדר מעבר מומלץ ללא כתיבת קוד במסמך זה

1. לאשר את מיפוי השדות והשאלות העסקיות הפתוחות.
2. לאשר את חוזי ההשפעות: שימוש הוני, אירוע הוני, תזרים חודשי ופוזיציה סופית.
3. לאשר אילו בלוקים הם גלובליים ואילו נבחרים על ידי Case.
4. לאשר את ארבע הגדרות המקרים במצב `legacy-v22`.
5. ליצור מפרט Golden Baseline לכל מקרה ולשדות התוצאה.
6. רק לאחר מכן לייצר פרומפטים ממוקדים לקורסר עבור:
   - יצירת חוזי הבלוקים.
   - יצירת Registry והגדרות Case.
   - עטיפת הפונקציות הקיימות ללא שינוי נוסחאות.
   - מעבר case1, case4, case3 ולבסוף case2.
   - הכנסת `unified-v1` כמדיניות מימון נפרדת.

---

# הכרעות עסקיות שאושרו

## 1. `plannedEquity`

- נשאר בשלב הנוכחי כקלט ידני במקרי רכישה.
- הוא מגדיר את סכום ההון שהמשתמש מתכנן להקצות לעסקה.
- בעתיד ניתן יהיה להחליפו או להשלים אותו בהקצאה באחוזים מתוך `totalAvailableCapital`, כך שהמערכת תמלא את סכום ההון באופן אוטומטי.

## 2. `monthlyInvestment`

- נשמר רק לצורך תאימות לתוצאות `legacy-v22`.
- במודל `unified-v1` הוא מבוטל לחלוטין.
- אין קלט נפרד להשקעה חודשית, משום שכל יתרה חודשית חיובית מועברת אוטומטית לשוק ההון.
- באותו אופן, כל יתרת הון שאינה נדרשת למהלך הכלכלי מועברת לשוק ההון.

## 3. חוסר תזרימי חודשי

- חוסר חודשי אינו אמור להיות חלק ממקרה שתוכנן נכון.
- סכום המשכנתה ויתר ההתחייבויות החודשיות צריכים להיבחר כך שיעמדו ב־`monthlyCashflowCapacity`.
- המשכנתה היא רכיב קבוע, ושכירות משולמת ושכירות נכנסת משתנות לפי הנחות הצמיחה הרלוונטיות.
- אם בכל זאת נוצרת חריגה בגלל קלטים, תזמון או מצב קצה, היא תסומן כאזהרה או כשל התאמה; היא לא תוגדר כמנגנון מימון שוטף מההון.

## 4. אירועים הוניים עתידיים

- בשלב הנוכחי הוצאות כגון מעבר או מדד תשומות ממומנות ממאגר ההון הכולל במועד התרחשותן.
- מאחר שכל יתרת ההון מושקעת כברירת מחדל, אירוע עתידי יתבטא בפועל במשיכה מחשבון ההשקעה שמחזיק את יתרת ההון.
- בשלב עתידי ניתן להוסיף קופה ייעודית, רזרבה עתידית או תוספת הון מתוזמנת.

## 5. הכנסה משכירות

- הכנסה נטו משכירות מצטרפת ליכולת התזרימית של אותו חודש.
- הנוסחה העקרונית היא:

```text
יכולת תזרימית חודשית + הכנסות חודשיות - הוצאות חודשיות
```

- כל יתרה חיובית מועברת לשוק ההון.

## שאלות שעדיין פתוחות

1. האם תחזוקה נשארת תמיד הוצאה חודשית, גם כאשר הקלט שלה שנתי? ההנחה הנוכחית היא כן, באמצעות חלוקה ל־12.
2. האם בעתיד תתווסף אפשרות מפורשת להחזיק רזרבה שאינה מושקעת, או שכל קופה עתידית תהיה בלוק נפרד?
3. מהו כלל האימות המדויק שיקבע מראש כי משכנתה או מקרה אינם עומדים ביכולת התזרימית?

---

# החלטות ארכיטקטוניות מאושרות

1. הבלוקים מייצרים השפעות כלכליות; הם אינם מנהלים את מקורות המימון בעצמם.
2. הגדרת המקרה בוחרת בלוקים, תלויות ותזמון, אך אינה משכפלת נוסחאות.
3. `capitalFunding`, `monthlyFunding`, `capitalMarket` ו־`resultAggregator` הם בלוקי ליבה גלובליים.
4. נשמרת מדיניות `legacy-v22` עד שכל ארבעת המקרים מחזירים תוצאות זהות.
5. רק לאחר התאימות מופעלת `unified-v1` עם שלושת הקלטים החדשים, ללא `monthlyInvestment`, כאשר כל יתרת הון וכל יתרה חודשית מושקעות אוטומטית.
6. `case2` עובר אחרון ובמהלך אחד מלא.
7. שמות השדות החיצוניים ו־`ScenarioResult` נשמרים דרך Adapters עד לעדכון הממשק.

# Phase 1 Manual Test Plan

## 1. First load

- Open the application in a private/incognito browser window.
- Confirm the dashboard shows an empty state.
- Confirm desktop sidebar and mobile bottom navigation work.
- Confirm no horizontal overflow at 320 px width.

## 2. Demo data

- Open **Iestatījumi**.
- Select **Ielādēt demo datus**.
- Confirm the dashboard displays income, expenses, reserve, and spendable amount.
- Reload the page and confirm data persists.

## 3. Add income

- Add an income transaction with a valid date and amount.
- Confirm it appears in **Darījumi**.
- Confirm annual income and reserve values increase.

## 4. Add deductible expense

- Add an expense and leave the deductible checkbox selected.
- Confirm deductible expenses and estimated profit update.
- Confirm the transaction has the **Atskaitāms** label.

## 5. Add non-deductible expense

- Add an expense and clear the deductible checkbox.
- Confirm total expenses increase.
- Confirm deductible expenses do not increase by the same amount.

## 6. Search and filtering

- Filter by income.
- Filter by expense.
- Search by partner, category, and note.

## 7. Exports

- Export CSV and inspect columns and Latvian characters.
- Export JSON.
- Delete local data.
- Import the JSON and confirm data is restored.

## 8. Settings

- Change the IIN, VSAOI, and safety buffer percentages.
- Save settings.
- Confirm reserve values change.
- Reload and confirm settings persist.

## 9. Destructive actions

- Delete one transaction.
- Confirm a confirmation prompt appears.
- Reset all local data.
- Confirm a confirmation prompt appears.

## 10. Browser matrix

Minimum:
- Chrome desktop
- Edge desktop
- Firefox desktop
- Chrome Android
- Safari iPhone

## Known Phase 1 risks

- `localStorage` is readable by scripts running on the same origin and is not appropriate for production financial records.
- Dates and deadlines are indicative.
- The estimator is not complete enough for tax filing.
- Browser clearing removes data unless a JSON backup was exported.

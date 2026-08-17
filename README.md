# Pocket Self-Bookkeeper

A Latvia-first product prototype that helps freelancers and self-employed people answer one operational question:

> How much should I reserve, and how much is safe to spend?

[Open the Phase 1 demo](https://romanmamrukov.github.io/pocket-self-bookkeeper/) · [Review the test checklist](./docs/TESTING.md)

## Product focus

The project is not positioned as accounting software and does not replace VID guidance or a qualified accountant. It is a focused cash-separation and record-keeping workflow designed to reduce uncertainty between income received, deductible expenses, and an indicative tax reserve.

## Phase 1 capability

- Latvian-language mobile-first dashboard;
- manual income and expense entry;
- deductible expense flag;
- configurable indicative reserve calculation;
- quarterly reserve overview;
- deadline list;
- search and transaction filtering;
- CSV export;
- JSON backup and restore;
- browser persistence with no backend dependency;
- demonstration dataset.

## Status and risk boundary

**Status:** Phase 1 product demo.

The calculation in `src/tax-engine.js` is deliberately isolated and has not been legally or professionally validated. It must not be used for filing returns or making financial decisions without verification.

The current version also has no authentication, encryption, cloud backup, multi-device sync, OCR, bank integration, VAT engine, invoice generation, or VID EDS integration.

## Run locally

Serve the repository over HTTP; JavaScript modules will not work reliably through a direct `file://` URL.

```bash
python -m http.server 8080
```

Open `http://localhost:8080`.

## Product validation priorities

Before expanding the feature set, validate:

1. whether users understand the reserve and safe-to-spend distinction;
2. whether manual entry remains useful after two weeks;
3. which export an accountant actually needs;
4. which deadlines cause the most risk or anxiety;
5. whether users will pay for verified rules, backups, and reminders.

## Recommended Phase 2 architecture

- React or Next.js PWA
- PostgreSQL with managed authentication
- versioned Latvia rules with effective dates and reviewed test fixtures
- immutable calculation snapshots
- encrypted transport and controlled storage
- accountant-oriented export
- asynchronous receipt processing only after the core workflow is validated

## Production gates

- validate every rule and example with a Latvian tax professional;
- store rule versions and effective dates;
- add automated tests for threshold and boundary cases;
- create backup, restore, retention, and deletion policies;
- complete privacy and security review before storing financial records;
- publish limitations beside every indicative result.

## Security

Do not enter real financial or identifying data into the public demo. See [`SECURITY.md`](./SECURITY.md) for reporting guidance.

## Licence

No open-source licence is currently declared. The source is public for evaluation only.

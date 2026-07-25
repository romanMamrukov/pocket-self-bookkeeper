# Pocket Self-Bookkeeper — Latvia Phase 1 Demo

A mobile-first static product demo for freelancers, self-employed people, and micro-business operators in Latvia.

The demo answers the core product question:

> How much money should I reserve, and how much is safe to spend?

## Included in Phase 1

- Latvian-language mobile-first dashboard
- Manual income and expense entry
- Deductible expense flag
- Simplified configurable tax-reserve estimate
- Quarterly reserve overview
- Indicative deadline list
- Browser-based persistence using `localStorage`
- Demo dataset
- Search and transaction filtering
- CSV export
- JSON backup and restore
- Zero backend dependencies
- GitHub Pages deployment workflow

## Explicitly not included

- User accounts or authentication
- Cloud database
- Receipt OCR
- Bank or payment-provider integrations
- VID EDS integration
- VAT calculations
- Invoice generation
- Legally validated tax calculation
- Encryption of locally stored browser data
- Multi-device synchronization

## Run locally

### Simplest method: Python

```bash
git clone https://github.com/YOUR_USERNAME/pocket-self-bookkeeper.git
cd pocket-self-bookkeeper
python -m http.server 8080
```

Open:

```text
http://localhost:8080
```

On Windows, use `py -m http.server 8080` if `python` is not recognized.

### Node.js alternative

```bash
npx serve .
```

Do not open `index.html` directly with a `file://` URL. The application uses JavaScript modules and should be served over HTTP.

## Deploy to GitHub Pages

1. Create a GitHub repository.
2. Copy this project into the repository root.
3. Commit and push to the `main` branch.
4. Open **Settings → Pages**.
5. Under **Build and deployment**, select **GitHub Actions**.
6. The included `.github/workflows/pages.yml` workflow will deploy the site.
7. The URL will normally be:

```text
https://YOUR_USERNAME.github.io/REPOSITORY_NAME/
```

All asset URLs are relative, so the demo works from a GitHub Pages project subdirectory.

## Suggested repository commands

```bash
git init
git add .
git commit -m "feat: add Latvia Phase 1 bookkeeping demo"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/pocket-self-bookkeeper.git
git push -u origin main
```

## Test checklist

See [`docs/TESTING.md`](docs/TESTING.md).

## Tax calculation warning

The implementation in `src/tax-engine.js` is a product-demo estimator. It is deliberately isolated so it can later be replaced with a versioned and professionally validated Latvia rules engine.

Do not use the calculated values for filing tax returns or making financial decisions without verification by VID guidance and a qualified Latvian tax professional.

## Recommended Phase 2 architecture

- Frontend: React/Next.js PWA
- API: NestJS or Next.js API
- Database: PostgreSQL
- Authentication: managed identity provider
- Storage: S3-compatible object storage
- Rules: versioned Latvia tax engine with effective dates and test fixtures
- Audit: immutable calculation snapshots
- OCR: asynchronous receipt-processing pipeline
- Deployment: Docker and managed cloud platform

# Ananya's Coffee Review Insights

A Next.js MVP for turning small batches of customer reviews into evidence-linked product insights.

## What works

- Add a batch name and optional product name.
- Paste 10–30 reviews, one per line, select their source, and edit each review before analysis.
- Generate review-level sentiment and intent classifications, recurring themes, and product-team suggestions with Gemini Flash.
- If Gemini Flash reports a high-demand 503, automatically try Gemini 3.5 Flash-Lite and then 3.1 Flash-Lite; the report identifies the model used.
- Correct sentiment and intent labels, print the report, and reopen recent batches saved in this browser.
- No login or authentication is implemented.

## Run locally

Requires Node.js 20.9 or newer.

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `GEMINI_API_KEY` in `.env.local`, then start the app:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The model defaults to `gemini-3.8-flash`. Override it by setting `GEMINI_MODEL` in `.env.local`. Verify the model ID, free-tier quota, availability, and provider terms for your account before relying on it.

## Data and deployment notes

- The current draft and up to 20 analyzed batches are stored in the browser's local storage. They are not synced between browsers or devices and can be removed by clearing browser data.
- The app has no authentication or per-user access control. It is intended for local/internal use; do not expose it publicly or enter sensitive information until access control and data storage have been designed.
- Review text is sent to Google's Gemini API for analysis. Do not paste customer names, phone numbers, order IDs, or other personal information.
- The Gemini API key is read only by the server-side route and must never be added to client-side code.

## Validate

```powershell
npm run lint
npm run build
```

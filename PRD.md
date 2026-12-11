# Product Requirements Document: Ananya's Coffee Review Insights

**Status:** Draft for review  
**Version:** 0.1  
**Prepared:** December 8, 2026  
**Product:** Internal review-analysis system for Ananya's coffee brand  
**Proposed stack:** Next.js

## 1. Product summary

Build a simple internal system for Ananya's eight-person team to analyze batches of 10–30 customer reviews from Instagram, Amazon, and Flipkart. Team members provide reviews and identify their source; an LLM (initially Gemini Flash, subject to current free-tier limits and terms) helps classify sentiment and intent, extract recurring themes, and draft an actionable product report.

The report should help the product team understand what customers like, what is going wrong, what could be improved, and what to investigate next. AI-generated findings are decision support, not verified facts or a substitute for reading the original reviews.

## 2. Problem and opportunity

Reviews are spread across sales and social channels. Reading them one by one makes it difficult to spot recurring product feedback or communicate it consistently to the product team. A batch-based workflow can turn a small set of customer comments into a traceable, structured report while keeping the original review text available for verification.

## 3. Goals

- Let a team member submit and analyze a batch of 10–30 reviews.
- Classify reviews by sentiment and customer intent, with support for mixed or unclear feedback.
- Summarize repeated themes and surface specific, evidence-backed product improvement opportunities.
- Produce a readable report that links conclusions to the reviews they came from.
- Keep the workflow understandable and usable by a small, non-technical team.
- Make AI output reviewable and correctable before it is treated as a team report.

## 4. Non-goals for the first release

- Automatically scraping or importing reviews from Instagram, Amazon, or Flipkart.
- Posting replies to reviews, managing customer support, or changing marketplace listings.
- Making product, pricing, or operational decisions automatically.
- Comparing products or time periods across batches, unless explicitly prioritized after MVP.
- Supporting arbitrary large-scale review ingestion or real-time monitoring.
- Claiming statistically representative conclusions from a small, manually collected batch.

## 5. Users and roles

### Primary users

- **Review analyst / team member:** Collects or pastes reviews, selects the source, runs analysis, checks the results, and shares the report.
- **Product team member:** Reads the report and uses the evidence to decide what to investigate or improve.
- **Workspace administrator:** Not in MVP; the first release has no user accounts, login, roles, or invitation management.

The brand has a team of eight. The MVP is an unauthenticated internal tool; authentication and per-user access control are explicitly out of scope for this release.

## 6. Proposed user journey

1. A team member opens the tool. No sign-in is required in the MVP.
2. They create a batch and enter a descriptive name, such as a product name or review period.
3. They add 10–30 reviews, each with its text and source (Instagram, Amazon, or Flipkart). Optional metadata may include product/variant, date, and a source link or reference.
4. The system validates the batch, shows a preview, and flags blank or exact-duplicate entries before analysis.
5. The user starts analysis and sees a clear processing state.
6. The system presents the generated report alongside individual review classifications and evidence.
7. The user can correct classifications, mark questionable findings, and approve or regenerate the report.
8. The user saves the batch and shares or exports the final report.

**MVP assumption:** Reviews are entered or pasted manually, either one at a time or in a simple bulk-entry format. Platform APIs and automated collection are not part of the first release.

## 7. Functional requirements

### 7.1 Batch creation and review input

- Create a named batch with an optional reporting period and product/variant label.
- Accept 10–30 reviews per batch for analysis.
- Require review text and one supported source per review: Instagram, Amazon, or Flipkart. Allow an “Other / unknown” source only if the team wants it.
- Support adding reviews individually and pasting multiple reviews using a clearly documented format.
- Allow the user to review and edit entries before analysis.
- Validate the minimum and maximum batch size, required fields, and configured text-length limits.
- Detect exact duplicate review text within a batch and let the user remove or keep duplicates.
- Preserve the original review text; analysis must not silently rewrite the source text.
- Do not require personal customer details. Warn users not to include names, phone numbers, addresses, order IDs, or other sensitive information.

### 7.2 AI analysis

For each review, generate:

- **Sentiment:** Positive, Negative, Mixed, or Neutral / unclear.
- **Intent / feedback type:** One or more categories from the proposed taxonomy below.
- **Short rationale:** A concise explanation grounded in the review text.
- **Evidence:** Relevant phrase(s) from the review, or a reference to the original review.
- **Confidence / uncertainty indication:** Flag unclear or ambiguous cases for human review rather than presenting them as certain.

For the batch, generate:

- An executive summary of the overall feedback.
- A count and percentage by sentiment, including the denominator used.
- A breakdown by intent and recurring theme.
- Strengths customers value, with evidence and the number of supporting reviews.
- Problems and improvement opportunities, with evidence and the number of supporting reviews.
- A prioritized product-team verdict: suggested actions or questions to investigate, each tied to source reviews.
- Important caveats, including the batch size and any unclear or mixed feedback.

The AI must not invent customer statements, product facts, causes, or trends unsupported by the submitted reviews. If the evidence is insufficient, it should say so. Report conclusions should be traceable to individual reviews.

### 7.3 Proposed intent taxonomy

Intent and sentiment are separate: a review can be positive about one aspect and negative about another. A review may receive multiple intent labels where appropriate.

- **Product praise:** Positive feedback about the coffee or experience.
- **Taste and aroma:** Flavor, bitterness, acidity, aroma, aftertaste, or taste consistency.
- **Quality and freshness:** Freshness, quality, roast, or consistency concerns/praise.
- **Preparation and usability:** Brewing instructions, ease of preparation, grind, or compatibility.
- **Packaging:** Protection, seal, design, size, or ease of opening.
- **Value and pricing:** Price, quantity, perceived value, or willingness to repurchase at the price.
- **Delivery and fulfillment:** Shipping, delivery speed, missing/damaged item, or marketplace fulfillment.
- **Customer service:** Support or issue-resolution feedback.
- **Purchase intent / loyalty:** Repurchase, recommendation, or intent not to buy again.
- **Suggestion / request:** A customer-requested change, variant, size, or feature.
- **Other / unclear:** Relevant feedback that does not fit the categories or cannot be confidently interpreted.

**Open decision:** Confirm whether this taxonomy is suitable for the brand, and whether delivery/customer-service feedback should be included in the product report or separated from product feedback.

### 7.4 Report review and sharing

- Display an overview and detailed review-level classifications.
- Let a team member edit a classification, sentiment, or rationale and mark a finding as accepted, corrected, or uncertain.
- Clearly distinguish AI-generated content from human-edited or approved content.
- Allow report regeneration after corrections without losing the original analysis or review text.
- Save batch status and analysis time.
- Provide an export/share option. **MVP proposal:** downloadable PDF or print-friendly report; confirm whether CSV is also required.
- Keep the report readable on desktop and mobile.

### 7.5 Batch history

- List saved batches by name, product, date, and status.
- Open a past batch and its final report.
- Allow users of the tool to delete a batch according to the agreed retention policy.
- Do not imply that different batches are statistically comparable unless a future comparison feature explicitly accounts for product, source, timeframe, and sample differences.

## 8. Report outline

1. **Header:** Brand, product/variant, batch name, date analyzed, review count, and source mix.
2. **Executive summary:** A short, balanced overview of the strongest positive and negative signals.
3. **Sentiment snapshot:** Counts and percentages for Positive, Negative, Mixed, and Neutral / unclear.
4. **Intent and theme breakdown:** Categories, counts, representative evidence, and links/IDs to supporting reviews.
5. **What customers value:** Repeated strengths and notable individual praise.
6. **Issues and improvement opportunities:** Repeated problems, isolated but potentially important issues, and what evidence supports each.
7. **Product-team verdict:** A short prioritized list of suggested investigations/actions, with evidence and uncertainty noted.
8. **Review-level appendix:** Original text with source and editable labels.
9. **Limitations:** Batch size, source mix, missing metadata, and a reminder that collected reviews may not represent all customers.

## 9. Product and UX principles

- **Evidence before conclusions:** Each insight should point to one or more submitted reviews.
- **Balanced reporting:** Do not let a single overall sentiment score conceal mixed experiences or important negative feedback.
- **Human review:** Make corrections and uncertainty visible; avoid an “AI said so” final verdict.
- **Clear language:** Use simple, actionable wording appropriate for a small product team.
- **No false precision:** Show counts and denominators; do not imply statistical significance.
- **Source awareness:** Keep source labels visible, but do not assume platform-specific causes.

## 10. Technical direction (high level)

- Build the application with **Next.js** as the full-stack web framework.
- Build for the team's internal workflow, without authentication or user accounts in the MVP.
- **MVP implementation:** Save the current draft and up to 20 analyzed batches in the current browser's local storage. This is not shared or synced across devices; a database is a future decision.
- Call Gemini Flash from a server-side component/API route; never expose the provider API key to the browser.
- Keep model-specific logic behind a small provider boundary so a different model can be substituted if free-tier availability, quotas, pricing, or quality changes.
- Confirm current Gemini model availability, free-tier quotas, data-use terms, and regional availability at implementation time. The free tier must not be treated as guaranteed production capacity.
- If Gemini Flash reports a high-demand 503, try Gemini 3.5 Flash-Lite and then Gemini 3.1 Flash-Lite; identify the model used in the report.
- Use structured/validated model output and handle provider errors, rate limits, timeouts, malformed responses, and partial failures explicitly.
- Do not send unnecessary customer identifiers or unrelated batch metadata to the model.
- Record enough operational information to troubleshoot a batch (status, model/version where available, and failure reason) without logging API secrets or unnecessarily duplicating review text.

This section is directional, not a finalized architecture or vendor commitment.

## 11. Privacy, security, and trust

- Keep provider credentials server-side and out of client code, logs, and exported reports.
- Because the MVP has no authentication or per-user access control, do not expose it publicly or use it for sensitive review data. Authentication is a possible future enhancement, not an MVP requirement.
- Use HTTPS for hosted use and keep review text in the browser's local storage only until the user sends it for analysis.
- Explain to users that review text is sent to the configured AI provider for analysis.
- Minimize submitted data and discourage personal or order-identifying information.
- Explain that browser-stored drafts and reports can be removed by clearing the browser's local storage; confirm the AI provider's data-use and retention terms before launch.
- Do not use customer review content for unrelated purposes.
- Treat model output as untrusted input: validate its structure and safely render it.

## 12. Non-functional requirements

- A valid batch of up to 30 reviews should complete within a reasonable, communicated time; show progress or status and allow retry after recoverable failures.
- A failed analysis must not lose entered reviews or show a success-shaped empty report.
- The application should be usable on current desktop and mobile browsers.
- Meet basic accessibility expectations: keyboard navigation, readable contrast, labels, and clear validation/error messages.
- Support the expected team size without requiring enterprise-scale infrastructure.
- Preserve report and review traceability after edits and regeneration.

## 13. Success measures

Initial measures to validate with the team:

- A team member can create and submit a valid batch without assistance.
- A report is generated for valid batches and each reported theme can be traced to source reviews.
- Team members can correct AI classifications and identify uncertain outputs.
- The product team reports that the summary and verdict reduce review-reading and synthesis effort.
- Track analysis failure rate, average completion time, percentage of classifications corrected, and report usage. Avoid treating low correction rate alone as proof of model accuracy.

Targets should be set after a small pilot with real, permissioned review samples.

## 14. MVP acceptance criteria

- A team member can create a named batch containing 10–30 reviews from the supported sources without signing in.
- Invalid batch sizes or missing required review fields are explained before submission.
- The user can inspect and edit the reviews before starting analysis.
- Analysis produces the per-review sentiment and intent labels plus a batch report with summary, evidence-backed themes, and product-team verdict.
- Mixed and unclear reviews can be represented without forcing a positive/negative label.
- Report claims link back to the relevant submitted reviews.
- The user can correct output, see which content was edited, save the batch, and reopen it later.
- Provider failures or malformed output are clearly reported; review data remains available for retry.
- The application has no login or authentication flow, and does not expose the model API key in the browser.
- A report can be exported or printed in the format agreed for MVP.

## 15. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Gemini free-tier limits or availability change | Check current quotas before launch; handle rate limits; keep provider replaceable; establish a paid or alternate-provider decision before production use. |
| AI misclassifies sarcasm, Hinglish, or short comments | Flag uncertainty, retain original text, support human correction, and pilot on representative language. |
| Report overstates a small or biased sample | Show batch size/source mix and include representativeness caveat; avoid claims of statistical significance. |
| Platform data includes personal information | Warn during input, avoid collecting unnecessary metadata, and define deletion/retention. |
| Product issues are mixed with delivery/support issues | Use separate intent categories and confirm how the team wants them presented. |
| Model output is incomplete or invalid | Validate structured output, show explicit errors, and allow retry without losing inputs. |

## 16. Decisions needed before implementation

Please confirm or revise:

1. **Input method:** Is manual paste/entry sufficient for MVP, or do you require a spreadsheet/CSV upload?
2. **Team access:** Since authentication is out of scope for MVP, should all users of the tool be able to edit and delete every batch?
3. **Intent taxonomy:** Are the proposed categories right? Should delivery and customer service be reported separately from product feedback?
4. **Languages:** Will reviews include English, Hindi, Hinglish, or other languages? Which must be supported for the first release?
5. **Report output:** Is a downloadable/printable report enough, or do you need CSV, shareable links, or another format?
6. **Batch workflow:** Should reports be automatically considered final, or must a team member approve them before sharing?
7. **Products and metadata:** Should each review include a required product/variant and review date, or are batch-level details enough?
8. **Retention:** How long should review batches and reports be retained, and who can delete them?
9. **AI provider constraints:** Is Gemini Flash a preference or a strict requirement? Is a paid/alternate provider acceptable if the free tier cannot reliably support team usage?
10. **Meaning of “improvemental”:** This PRD treats it as suggestions, requests, and improvement opportunities. Confirm if you intend a different category.

## 17. Assumptions recorded

- The product is an internal tool for Ananya's coffee brand, not a public customer-facing application.
- Initial use is batch-based, with 10–30 manually collected reviews at a time.
- Instagram, Amazon, and Flipkart are source labels; the system will not connect to or scrape them in MVP.
- The main outcome is an insight report for the product team, not automated customer responses.
- Next.js is the selected application framework; database, hosting, and export implementation remain open. Authentication is explicitly excluded from the MVP.
- “Positive, negative, or improvemental” is expanded into a more useful, non-exclusive model: sentiment plus intent, with mixed and unclear options.

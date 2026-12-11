"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  INTENTS,
  SOURCES,
  type AnalysisReport,
  type IntentId,
  type ReviewDraft,
  type ReviewSource,
  type Sentiment,
  type SavedBatch,
} from "@/lib/review-analysis";

const STORAGE_KEY = "ananya-coffee-review-batches";
const DRAFT_STORAGE_KEY = "ananya-coffee-review-draft";

const sentimentLabels: Record<Sentiment, string> = {
  positive: "Positive",
  negative: "Negative",
  mixed: "Mixed",
  neutral: "Unclear",
};

function makeReview(text = "", source: ReviewSource = "Amazon"): ReviewDraft {
  return { id: crypto.randomUUID(), text, source };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default function Home() {
  const [batchName, setBatchName] = useState("");
  const [productName, setProductName] = useState("");
  const [reviews, setReviews] = useState<ReviewDraft[]>([]);
  const [pasteText, setPasteText] = useState("");
  const [pasteSource, setPasteSource] = useState<ReviewSource>("Amazon");
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [history, setHistory] = useState<SavedBatch[]>([]);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeBatchId, setActiveBatchId] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) setHistory(JSON.parse(saved) as SavedBatch[]);
        const savedDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        if (savedDraft) {
          const draft = JSON.parse(savedDraft) as Record<string, unknown>;
          if (typeof draft.batchName === "string") setBatchName(draft.batchName);
          if (typeof draft.productName === "string") setProductName(draft.productName);
          if (Array.isArray(draft.reviews)) setReviews(draft.reviews as ReviewDraft[]);
          if (draft.report === null || typeof draft.report === "object") {
            setReport(draft.report as AnalysisReport | null);
          }
          if (typeof draft.activeBatchId === "string") {
            setActiveBatchId(draft.activeBatchId);
          }
        }
      } catch {
        setError("Saved data could not be read from this browser.");
      } finally {
        setDraftLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ batchName, productName, reviews, report, activeBatchId }),
      );
    } catch {
      window.setTimeout(
        () => setError("Your latest changes could not be saved in this browser."),
        0,
      );
    }
  }, [activeBatchId, batchName, draftLoaded, productName, report, reviews]);

  const validReviews = useMemo(
    () => reviews.filter((review) => review.text.trim().length > 0),
    [reviews],
  );
  const sourceCount = useMemo(
    () => new Set(validReviews.map((review) => review.source)).size,
    [validReviews],
  );
  const duplicateCount = useMemo(() => {
    const uniqueTexts = new Set(validReviews.map((review) => review.text.trim()));
    return validReviews.length - uniqueTexts.size;
  }, [validReviews]);
  const canAnalyze =
    batchName.trim().length > 0 &&
    validReviews.length >= 10 &&
    validReviews.length <= 30 &&
    !isAnalyzing;

  function persistBatch(batch: SavedBatch) {
    const updated = [
      batch,
      ...history.filter((item) => item.id !== batch.id),
    ].slice(0, 20);
    setHistory(updated);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      setError("This report is ready, but could not be saved in this browser.");
    }
  }

  function applyPastedReviews() {
    const lines = pasteText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!lines.length) {
      setError("Paste at least one review, with one review per line.");
      return;
    }
    if (reviews.length + lines.length > 30) {
      setError("A batch can contain at most 30 reviews.");
      return;
    }

    setReviews((current) => [
      ...current,
      ...lines.map((text) => makeReview(text, pasteSource)),
    ]);
    setPasteText("");
    setError("");
    setNotice(`${lines.length} ${lines.length === 1 ? "review" : "reviews"} added.`);
  }

  function updateReview(id: string, update: Partial<ReviewDraft>) {
    setReviews((current) =>
      current.map((review) =>
        review.id === id ? { ...review, ...update } : review,
      ),
    );
    setReport(null);
  }

  function removeReview(id: string) {
    setReviews((current) => current.filter((review) => review.id !== id));
    setReport(null);
  }

  async function analyzeBatch() {
    setError("");
    setNotice("");

    const nonEmptyReviews = reviews.filter((review) => review.text.trim());
    if (!batchName.trim()) {
      setError("Add a name for this batch before analyzing.");
      return;
    }
    if (nonEmptyReviews.length < 10 || nonEmptyReviews.length > 30) {
      setError("Add between 10 and 30 non-empty reviews to continue.");
      return;
    }
    if (nonEmptyReviews.some((review) => review.text.trim().length < 4)) {
      setError("Each review must contain at least 4 characters.");
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchName: batchName.trim(),
          productName: productName.trim(),
          reviews: nonEmptyReviews.map(({ text, source }) => ({
            text: text.trim(),
            source,
          })),
        }),
      });
      const result = (await response.json()) as
        | { report: AnalysisReport }
        | { error: string };
      if (!response.ok || !("report" in result)) {
        throw new Error(
          "error" in result ? result.error : "Analysis could not be completed.",
        );
      }

      setReviews(nonEmptyReviews);
      setReport(result.report);
      const batch: SavedBatch = {
        id: activeBatchId || crypto.randomUUID(),
        name: batchName.trim(),
        productName: productName.trim(),
        reviews: nonEmptyReviews,
        report: result.report,
        updatedAt: new Date().toISOString(),
      };
      setActiveBatchId(batch.id);
      persistBatch(batch);
      setNotice(
        result.report.fallbackUsed
          ? `Primary model was busy; report generated with ${result.report.model}. Review the findings before sharing.`
          : "Analysis complete. Review the findings before sharing.",
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong while analyzing this batch.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function openBatch(batch: SavedBatch) {
    setActiveBatchId(batch.id);
    setBatchName(batch.name);
    setProductName(batch.productName);
    setReviews(batch.reviews);
    setReport(batch.report);
    setPasteText("");
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateSentiment(reviewId: string, sentiment: Sentiment) {
    if (!report) return;
    const nextReport = {
      ...report,
      reviews: report.reviews.map((review) =>
        review.id === reviewId ? { ...review, sentiment } : review,
      ),
    };
    saveEditedReport(nextReport);
  }

  function updateIntent(reviewId: string, intentId: IntentId) {
    if (!report) return;
    const nextReport = {
      ...report,
      reviews: report.reviews.map((review) => {
        if (review.id !== reviewId) return review;
        const intents = review.intents.includes(intentId)
          ? review.intents.filter((intent) => intent !== intentId)
          : [...review.intents, intentId];
        return { ...review, intents };
      }),
    };
    saveEditedReport(nextReport);
  }

  function saveEditedReport(nextReport: AnalysisReport) {
    setReport(nextReport);
    persistBatch({
      id: activeBatchId || crypto.randomUUID(),
      name: batchName.trim() || "Untitled batch",
      productName: productName.trim(),
      reviews,
      report: nextReport,
      updatedAt: new Date().toISOString(),
    });
  }

  function startNewBatch() {
    setActiveBatchId("");
    setBatchName("");
    setProductName("");
    setReviews([]);
    setReport(null);
    setPasteText("");
    setError("");
    setNotice("");
  }

  const sentimentCounts = report
    ? report.reviews.reduce(
        (counts, review) => {
          counts[review.sentiment] += 1;
          return counts;
        },
        { positive: 0, negative: 0, mixed: 0, neutral: 0 },
      )
    : null;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand-lockup" href="/" aria-label="Ananya's Coffee home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M7 12h16v8a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7v-8Z" />
              <path d="M23 14h2a4 4 0 0 1 0 8h-3M11 5c0 2 2 2 2 4m5-4c0 2 2 2 2 4" />
            </svg>
          </span>
          <span>
            <strong>Ananya&apos;s</strong>
            <small>COFFEE CO.</small>
          </span>
        </Link>

        <div className="sidebar-label">WORKSPACE</div>
        <button className="side-link active" onClick={startNewBatch}>
          <span className="side-icon">✳</span> Review insights
        </button>
        <button className="side-link" onClick={startNewBatch}>
          <span className="side-icon">＋</span> New analysis
        </button>

        <div className="sidebar-history">
          <div className="sidebar-label history-label">RECENT BATCHES</div>
          {history.length ? (
            history.slice(0, 5).map((batch) => (
              <button
                className={`history-item ${activeBatchId === batch.id ? "selected" : ""}`}
                key={batch.id}
                onClick={() => openBatch(batch)}
                title={batch.name}
              >
                <span className="history-dot" />
                <span className="history-text">
                  <strong>{batch.name}</strong>
                  <small>{formatDate(batch.updatedAt)}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="history-empty">Your saved reports will show up here.</p>
          )}
        </div>

        <div className="sidebar-note">
          <span className="note-spark">✳</span>
          <p>Every review has a story. Find the patterns that matter.</p>
        </div>
        <div className="sidebar-footer">
          <span className="status-dot" /> Internal tool · no sign-in
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>Review insights</strong>
          </div>
          <div className="topbar-right">
            <span className="no-login-label">Internal tool · no sign-in</span>
            <span className="avatar">A</span>
          </div>
        </header>

        <div className="page-wrap">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span /> CUSTOMER VOICE, BREWED CLEARLY</div>
              <h1>Review insights<span className="title-period">.</span></h1>
              <p className="welcome-copy">
                Turn customer feedback into your next great cup.
              </p>
            </div>
            {report && (
              <button className="button button-outline" onClick={startNewBatch}>
                <span>＋</span> New batch
              </button>
            )}
          </section>

          <section className="metrics-row" aria-label="Batch progress">
            <div className="metric-card">
              <div className="metric-top">
                <span>REVIEWS ADDED</span>
                <span className="metric-icon">▤</span>
              </div>
              <div className="metric-value">
                {validReviews.length}<span> / 30</span>
              </div>
              <div className="metric-foot">
                {validReviews.length < 10
                  ? `${10 - validReviews.length} more to reach minimum`
                  : "Batch size is in range"}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-top">
                <span>SOURCES</span>
                <span className="metric-icon">◎</span>
              </div>
              <div className="metric-value">
                {sourceCount}<span> / 3</span>
              </div>
              <div className="metric-foot">Instagram · Amazon · Flipkart</div>
            </div>
            <div className="metric-card metric-card-highlight">
              <div className="metric-top">
                <span>REPORT STATUS</span>
                <span className="metric-icon">✳</span>
              </div>
              <div className="metric-value status-value">
                {isAnalyzing ? "Brewing…" : report ? "Ready to review" : "Not started"}
              </div>
              <div className="metric-foot">
                {report ? "AI-assisted · check insights before sharing" : "Add reviews to get started"}
              </div>
            </div>
          </section>

          <section className="panel batch-panel">
            <div className="section-heading">
              <div className="section-number">01</div>
              <div>
                <h2>Set up your batch</h2>
                <p>Give this group of reviews a name your team will recognize.</p>
              </div>
            </div>
            <div className="batch-fields">
              <label className="field">
                <span>Batch name <b>*</b></span>
                <input
                  value={batchName}
                  onChange={(event) => setBatchName(event.target.value)}
                  placeholder="e.g. Monsoon blend — June feedback"
                  maxLength={120}
                />
              </label>
              <label className="field">
                <span>Product or variant <small>OPTIONAL</small></span>
                <input
                  value={productName}
                  onChange={(event) => setProductName(event.target.value)}
                  placeholder="e.g. House Blend, 250g"
                  maxLength={120}
                />
              </label>
            </div>
          </section>

          <section className="panel reviews-panel">
            <div className="section-heading section-heading-spread">
              <div className="heading-left">
                <div className="section-number">02</div>
                <div>
                  <h2>Bring in the reviews</h2>
                  <p>Paste one review per line. You can set each source below.</p>
                </div>
              </div>
              <span className={`count-pill ${validReviews.length >= 10 ? "count-ready" : ""}`}>
                {validReviews.length} {validReviews.length === 1 ? "review" : "reviews"}
              </span>
            </div>

            <div className="paste-area">
              <textarea
                value={pasteText}
                onChange={(event) => setPasteText(event.target.value)}
                placeholder={"Paste customer reviews here, one review per line…\n\nExample: Smooth, chocolatey coffee. Will definitely order again!"}
                rows={4}
                aria-label="Paste multiple reviews, one per line"
              />
              <div className="paste-controls">
                <label className="source-select-label">
                  <span>Default source</span>
                  <select
                    value={pasteSource}
                    onChange={(event) => setPasteSource(event.target.value as ReviewSource)}
                  >
                    {SOURCES.map((source) => <option key={source}>{source}</option>)}
                  </select>
                </label>
                <button
                  className="button button-dark button-small"
                  onClick={applyPastedReviews}
                  disabled={!pasteText.trim()}
                >
                  Add pasted reviews <span>↗</span>
                </button>
              </div>
            </div>

            {reviews.length > 0 && (
              <div className="review-list">
                <div className="review-list-header">
                  <span>REVIEW TEXT</span>
                  <span>SOURCE</span>
                  <span />
                </div>
                {reviews.map((review, index) => (
                  <div className="review-row" key={review.id}>
                    <div className="review-index">{String(index + 1).padStart(2, "0")}</div>
                    <textarea
                      value={review.text}
                      onChange={(event) => updateReview(review.id, { text: event.target.value })}
                      aria-label={`Review ${index + 1} text`}
                      placeholder="Type or paste a review"
                      rows={2}
                      maxLength={2000}
                    />
                    <select
                      value={review.source}
                      onChange={(event) =>
                        updateReview(review.id, { source: event.target.value as ReviewSource })
                      }
                      aria-label={`Review ${index + 1} source`}
                    >
                      {SOURCES.map((source) => <option key={source}>{source}</option>)}
                    </select>
                    <button
                      className="remove-review"
                      onClick={() => removeReview(review.id)}
                      aria-label={`Remove review ${index + 1}`}
                      title="Remove review"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {reviews.length < 30 && (
                  <button
                    className="add-one-button"
                    onClick={() => setReviews((current) => [...current, makeReview("", pasteSource)])}
                  >
                    ＋ Add one review
                  </button>
                )}
              </div>
            )}

            {duplicateCount > 0 && (
              <div className="duplicate-hint" role="status">
                <span>!</span>
                {duplicateCount} exact duplicate {duplicateCount === 1 ? "review" : "reviews"} found. Remove extras if they were pasted by mistake, or keep them if they are separate customer responses.
              </div>
            )}

            <div className="privacy-hint">
              <span>ⓘ</span>
              Please remove customer names, phone numbers, order IDs, or other personal details before pasting.
            </div>
          </section>

          {error && <div className="alert alert-error" role="alert"><span>!</span>{error}</div>}
          {notice && <div className="alert alert-success" role="status"><span>✓</span>{notice}</div>}

          <div className="analyze-row">
            <div className="analyze-help">
              <span className="secure-mark">✳</span>
              <span>Review text is sent to Gemini for analysis. Your API key stays server-side.</span>
            </div>
            <button
              className="button button-primary"
              onClick={analyzeBatch}
              disabled={!canAnalyze}
            >
              {isAnalyzing ? (
                <><span className="spinner" /> Analyzing reviews…</>
              ) : (
                <>Generate insights <span>↗</span></>
              )}
            </button>
          </div>
          {!report && (
            <p className="minimum-note">
              <span>✦</span> Add a batch name and at least 10 reviews to generate your report.
            </p>
          )}

          {report && sentimentCounts && (
            <section className="report-section" aria-live="polite">
              <div className="report-title-row">
                <div>
                  <div className="eyebrow"><span /> YOUR CUSTOMER PULSE</div>
                  <h2>Here&apos;s what customers are saying<span className="title-period">.</span></h2>
                  <p>
                    {report.reviews.length} reviews analyzed · {batchName}
                    {report.model && ` · ${report.fallbackUsed ? "Fallback: " : ""}${report.model}`}
                  </p>
                </div>
                <button
                  className="button button-outline"
                  onClick={() => window.print()}
                >
                  <span>↓</span> Print report
                </button>
              </div>

              <div className="sentiment-grid">
                {(Object.keys(sentimentLabels) as Sentiment[]).map((sentiment) => {
                  const count = sentimentCounts[sentiment];
                  const percentage = Math.round((count / report.reviews.length) * 100);
                  return (
                    <div className={`sentiment-card sentiment-${sentiment}`} key={sentiment}>
                      <div className="sentiment-label">
                        <span className="sentiment-dot" /> {sentimentLabels[sentiment]}
                      </div>
                      <div className="sentiment-count">{count}</div>
                      <div className="sentiment-percent">{percentage}% of reviews</div>
                      <div className="sentiment-bar"><span style={{ width: `${percentage}%` }} /></div>
                    </div>
                  );
                })}
              </div>

              <article className="insight-card summary-card">
                <div className="insight-label"><span>✳</span> THE BIG PICTURE</div>
                <p>{report.summary}</p>
              </article>

              <div className="report-columns">
                <section className="insight-card">
                  <div className="insight-label"><span className="label-green">↗</span> WHAT CUSTOMERS VALUE</div>
                  {report.themes.filter((theme) => theme.type === "strength").length ? (
                    <div className="theme-list">
                      {report.themes.filter((theme) => theme.type === "strength").map((theme, index) => (
                        <article className="theme-item" key={`${theme.title}-${index}`}>
                          <div className="theme-heading">
                            <strong>{theme.title}</strong>
                            <span>{theme.reviewIds.length} {theme.reviewIds.length === 1 ? "mention" : "mentions"}</span>
                          </div>
                          <p>{theme.description}</p>
                          <small>{theme.reviewIds.join(" · ")}</small>
                        </article>
                      ))}
                    </div>
                  ) : <p className="empty-report-copy">No clear recurring strengths surfaced in this batch.</p>}
                </section>

                <section className="insight-card">
                  <div className="insight-label"><span className="label-amber">↗</span> ROOM TO IMPROVE</div>
                  {report.themes.filter((theme) => theme.type !== "strength").length ? (
                    <div className="theme-list">
                      {report.themes.filter((theme) => theme.type !== "strength").map((theme, index) => (
                        <article className="theme-item" key={`${theme.title}-${index}`}>
                          <div className="theme-heading">
                            <strong>{theme.title}</strong>
                            <span>{theme.reviewIds.length} {theme.reviewIds.length === 1 ? "mention" : "mentions"}</span>
                          </div>
                          <p>{theme.description}</p>
                          <small>{theme.reviewIds.join(" · ")}</small>
                        </article>
                      ))}
                    </div>
                  ) : <p className="empty-report-copy">No improvement themes identified from this batch.</p>}
                </section>
              </div>

              <section className="verdict-card">
                <div className="verdict-top">
                  <div className="verdict-icon">✳</div>
                  <div>
                    <div className="insight-label">A NOTE FOR THE PRODUCT TEAM</div>
                    <p className="verdict-intro">A few thoughtful next steps, grounded in your customers&apos; words.</p>
                  </div>
                </div>
                <div className="verdict-list">
                  {report.verdict.map((item, index) => (
                    <article className="verdict-item" key={`${item.action}-${index}`}>
                      <span className={`priority priority-${item.priority}`}>{item.priority}</span>
                      <div>
                        <strong>{item.action}</strong>
                        <p>{item.rationale}</p>
                        <small>{item.reviewIds.join(" · ")}</small>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {report.caveats.length > 0 && (
                <div className="caveat-box">
                  <strong>Keep in mind</strong>
                  <ul>{report.caveats.map((caveat, index) => <li key={index}>{caveat}</li>)}</ul>
                </div>
              )}

              <section className="panel analyzed-reviews">
                <div className="section-heading">
                  <div className="section-number">03</div>
                  <div>
                    <h2>Review-by-review</h2>
                    <p>Read the original feedback and adjust sentiment if needed.</p>
                  </div>
                </div>
                <div className="analyzed-review-list">
                  {report.reviews.map((review) => {
                    const original = reviews.find((item) => item.id === review.id);
                    return (
                      <article className="analyzed-review" key={review.id}>
                        <div className="analyzed-review-top">
                          <span className="review-id">{review.id}</span>
                          <span className="source-tag">{original?.source}</span>
                          <select
                            className={`sentiment-select select-${review.sentiment}`}
                            value={review.sentiment}
                            onChange={(event) => updateSentiment(review.id, event.target.value as Sentiment)}
                            aria-label={`Sentiment for ${review.id}`}
                          >
                            {(Object.keys(sentimentLabels) as Sentiment[]).map((sentiment) => (
                              <option key={sentiment} value={sentiment}>{sentimentLabels[sentiment]}</option>
                            ))}
                          </select>
                        </div>
                        <p className="original-review">{original?.text}</p>
                        <div className="intent-tags">
                          {INTENTS.map((intent) => {
                            const isSelected = review.intents.includes(intent.id);
                            return (
                              <button
                                className={`intent-tag ${isSelected ? "selected" : ""}`}
                                key={intent.id}
                                onClick={() => updateIntent(review.id, intent.id)}
                                aria-pressed={isSelected}
                                aria-label={`${isSelected ? "Remove" : "Add"} ${intent.label} for ${review.id}`}
                              >
                                {intent.label}
                              </button>
                            );
                          })}
                        </div>
                        {review.evidence && <blockquote>{review.evidence}</blockquote>}
                        <p className="review-rationale">{review.rationale}</p>
                      </article>
                    );
                  })}
                </div>
              </section>
              <p className="report-disclaimer">
                AI-generated analysis is a starting point, not a verified conclusion. Review the original feedback before making product decisions.
              </p>
            </section>
          )}
          <footer className="page-footer">
            <span>ANANYA&apos;S COFFEE CO.</span>
            <span>Made for better brews and better listening.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

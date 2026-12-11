export const SOURCES = ["Instagram", "Amazon", "Flipkart"] as const;
export type ReviewSource = (typeof SOURCES)[number];

export const INTENTS = [
  { id: "product_praise", label: "Product praise" },
  { id: "taste_and_aroma", label: "Taste & aroma" },
  { id: "quality_and_freshness", label: "Quality & freshness" },
  { id: "preparation_and_usability", label: "Preparation & usability" },
  { id: "packaging", label: "Packaging" },
  { id: "value_and_pricing", label: "Value & pricing" },
  { id: "delivery_and_fulfillment", label: "Delivery & fulfillment" },
  { id: "customer_service", label: "Customer service" },
  { id: "purchase_intent", label: "Purchase intent" },
  { id: "suggestion_or_request", label: "Suggestion / request" },
  { id: "other_or_unclear", label: "Other / unclear" },
] as const;
export type IntentId = (typeof INTENTS)[number]["id"];

export const SENTIMENTS = ["positive", "negative", "mixed", "neutral"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

export interface ReviewDraft {
  id: string;
  text: string;
  source: ReviewSource;
}

export interface AnalyzedReview {
  id: string;
  sentiment: Sentiment;
  intents: IntentId[];
  rationale: string;
  evidence: string;
}

export interface InsightTheme {
  title: string;
  description: string;
  type: "strength" | "issue" | "suggestion";
  reviewIds: string[];
}

export interface VerdictItem {
  priority: "high" | "medium" | "low";
  action: string;
  rationale: string;
  reviewIds: string[];
}

export interface AnalysisReport {
  summary: string;
  reviews: AnalyzedReview[];
  themes: InsightTheme[];
  verdict: VerdictItem[];
  caveats: string[];
  model?: string;
  fallbackUsed?: boolean;
}

export interface SavedBatch {
  id: string;
  name: string;
  productName: string;
  reviews: ReviewDraft[];
  report: AnalysisReport;
  updatedAt: string;
}

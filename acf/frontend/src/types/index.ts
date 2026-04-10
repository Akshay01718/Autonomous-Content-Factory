export interface FactSheet {
  product_name: string;
  tagline: string;
  core_features: string[];
  pricing: string;
  target_audience: string;
  value_proposition: string;
  ambiguous_statements: string[];
}

export interface Drafts {
  blog: string;
  social: string;
  email: string;
}

export type Verdict = "approved" | "rejected" | "pending" | "reviewing";

export interface EditorVerdict {
  blog_verdict: "approved" | "rejected";
  social_verdict: "approved" | "rejected";
  email_verdict: "approved" | "rejected";
  correction_notes: string;
  overall: "approved" | "needs_revision";
}

export type AgentState = "idle" | "active" | "done" | "error";
export type Tone = "professional" | "casual" | "bold" | "minimalist";

export interface LogEntry {
  timestamp: string;
  agent: string;
  message: string;
}

export interface CampaignRun {
  id: string;
  createdAt: string;
  productName: string;
  tone: Tone;
  language: string;
  factSheet: FactSheet;
  drafts: Drafts;
  verdict: EditorVerdict;
}

export interface PipelineState {
  status: "idle" | "running" | "done" | "error";
  agents: [AgentState, AgentState, AgentState];
  logs: LogEntry[];
  factSheet: FactSheet | null;
  drafts: Drafts | null;
  verdict: EditorVerdict | null;
  error: string | null;
  tone: Tone;
  language: string;
}

export const SUPPORTED_LANGUAGES = [
  "English", "Spanish", "French", "German", "Portuguese",
  "Italian", "Dutch", "Japanese", "Korean", "Chinese",
  "Arabic", "Hindi", "Turkish", "Polish", "Swedish",
];

export const SUPPORTED_TONES: { value: Tone; label: string; desc: string }[] = [
  { value: "professional", label: "Professional", desc: "Authoritative & precise" },
  { value: "casual",       label: "Casual",       desc: "Warm & conversational" },
  { value: "bold",         label: "Bold",         desc: "Punchy & direct" },
  { value: "minimalist",   label: "Minimalist",   desc: "Stripped down & sharp" },
];

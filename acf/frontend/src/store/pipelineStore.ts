import { create } from "zustand";
import type {
  PipelineState, AgentState, LogEntry,
  FactSheet, Drafts, EditorVerdict, Tone, CampaignRun,
} from "../types";

interface PipelineStore extends PipelineState {
  history: CampaignRun[];
  setAgentState: (index: 0 | 1 | 2, state: AgentState) => void;
  addLog: (entry: LogEntry) => void;
  setFactSheet: (fs: FactSheet) => void;
  setDrafts: (drafts: Drafts) => void;
  setVerdict: (verdict: EditorVerdict) => void;
  updateDraft: (type: keyof Drafts, content: string) => void;
  setStatus: (status: PipelineState["status"]) => void;
  setError: (error: string) => void;
  setTone: (tone: Tone) => void;
  setLanguage: (language: string) => void;
  saveToHistory: () => void;
  reset: () => void;
}

const initialState: PipelineState = {
  status: "idle",
  agents: ["idle", "idle", "idle"],
  logs: [],
  factSheet: null,
  drafts: null,
  verdict: null,
  error: null,
  tone: "professional",
  language: "English",
};

function loadHistory(): CampaignRun[] {
  try {
    return JSON.parse(localStorage.getItem("acf_history") || "[]");
  } catch {
    return [];
  }
}

function saveHistory(history: CampaignRun[]) {
  try {
    localStorage.setItem("acf_history", JSON.stringify(history.slice(0, 20)));
  } catch {}
}

export const usePipelineStore = create<PipelineStore>((set, get) => ({
  ...initialState,
  history: loadHistory(),

  setAgentState: (index, state) =>
    set((s) => {
      const agents = [...s.agents] as PipelineState["agents"];
      agents[index] = state;
      return { agents };
    }),

  addLog: (entry) => set((s) => ({ logs: [...s.logs, entry] })),
  setFactSheet: (factSheet) => set({ factSheet }),
  setDrafts: (drafts) => set({ drafts }),
  setVerdict: (verdict) => set({ verdict }),
  updateDraft: (type, content) =>
    set((s) => ({ drafts: s.drafts ? { ...s.drafts, [type]: content } : null })),
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error, status: "error" }),
  setTone: (tone) => set({ tone }),
  setLanguage: (language) => set({ language }),

  saveToHistory: () => {
    const { factSheet, drafts, verdict, tone, language } = get();
    if (!factSheet || !drafts || !verdict) return;
    const run: CampaignRun = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      productName: factSheet.product_name,
      tone,
      language,
      factSheet,
      drafts,
      verdict,
    };
    const history = [run, ...loadHistory()].slice(0, 20);
    saveHistory(history);
    set({ history });
  },

  reset: () => set({ ...initialState, history: get().history, tone: get().tone, language: get().language }),
}));

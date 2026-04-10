import { useCallback } from "react";
import { usePipelineStore } from "../store/pipelineStore";
import { streamPipeline } from "../services/api";
import type { FactSheet, Drafts, EditorVerdict, LogEntry, Tone } from "../types";

export function usePipeline() {
  const store = usePipelineStore();

  const run = useCallback((source: string, tone: Tone, language: string) => {
    store.reset();
    store.setStatus("running");

    const cancel = streamPipeline(source, tone, language, (event, agent, message, data) => {
      const timestamp = new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      });
      const entry: LogEntry = { timestamp, agent, message };

      switch (event) {
        case "log":
          store.addLog(entry);
          if (agent === "Research Agent")   store.setAgentState(0, "active");
          if (agent === "Copywriter Agent") store.setAgentState(1, "active");
          if (agent === "Editor Agent")     store.setAgentState(2, "active");
          break;
        case "fact_sheet":
          store.addLog(entry);
          store.setFactSheet((data as { fact_sheet: FactSheet }).fact_sheet);
          store.setAgentState(0, "done");
          store.setAgentState(1, "active");
          break;
        case "drafts":
          store.addLog(entry);
          store.setDrafts((data as { drafts: Drafts }).drafts);
          store.setAgentState(1, "done");
          store.setAgentState(2, "active");
          break;
        case "verdict":
          store.addLog(entry);
          store.setVerdict((data as { verdict: EditorVerdict }).verdict);
          store.setAgentState(2, "done");
          store.setStatus("done");
          store.saveToHistory();
          break;
        case "done":
          store.setStatus("done");
          break;
        case "error":
          store.addLog({ ...entry, agent: "System" });
          store.setError(message);
          [0, 1, 2].forEach((i) => {
            if (store.agents[i as 0|1|2] === "active") store.setAgentState(i as 0|1|2, "error");
          });
          break;
      }
    });

    return cancel;
  }, [store]);

  return { run, ...store };
}

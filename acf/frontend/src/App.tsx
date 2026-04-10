import { useRef, useState } from "react";
import { UploadPage } from "./pages/UploadPage";
import { PipelinePage } from "./pages/PipelinePage";
import { ToastContainer } from "./components/Toast";
import { usePipeline } from "./hooks/usePipeline";
import type { Tone } from "./types";

export default function App() {
  const [view, setView] = useState<"upload" | "pipeline">("upload");
  const cancelRef = useRef<(() => void) | null>(null);
  const { run, reset } = usePipeline();

  const handleSubmit = (source: string, tone: Tone, language: string) => {
    setView("pipeline");
    cancelRef.current = run(source, tone, language);
  };

  const handleReset = () => {
    cancelRef.current?.();
    reset();
    setView("upload");
  };

  return (
    <>
      {view === "upload"
        ? <UploadPage onSubmit={handleSubmit} />
        : <PipelinePage onReset={handleReset} />}
      <ToastContainer />
    </>
  );
}

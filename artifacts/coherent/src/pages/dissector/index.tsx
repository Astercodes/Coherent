import { useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getGetDissectorHistoryQueryKey, useAnalyzeContent, useGetDissectorHistory } from "@workspace/api-client-react";
import { apiFetch, errorMessage, postJson } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { Example } from "./example";
import { HistoryButton } from "./history";
import type { Analysis, AutoSaveResult } from "./look";
import { Report } from "./report";
import { EMPTY_DRAFT, Source, type Draft } from "./source";
import "./dissector.css";

export default function Dissector() {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [result, setResult] = useState<Analysis | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const { data: history = [] } = useGetDissectorHistory();
  const analyzeText = useAnalyzeContent();

  const autoSave = useMutation({
    mutationFn: async (id: number) => {
      const r = await apiFetch(`/api/dissector/${id}/auto-save`, { method: "POST" });
      return (await r.json()) as AutoSaveResult;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["vault-items"] });
      void client.invalidateQueries({ queryKey: ["vault-stats"] });
    },
  });

  const analyze = useMutation({
    mutationFn: async ({ mode, text, url, conversation, file, audio }: Draft): Promise<Analysis> => {
      if (mode === "url") return (await postJson("/api/dissector/from-url", { url }, { quiet: true })).json();
      const upload = mode === "file" ? file : mode === "audio" ? audio : null;
      if (upload) {
        const { id } = await uploadFile(upload, { quiet: true });
        return (await postJson(`/api/dissector/from-${mode}`, { fileId: id }, { quiet: true })).json();
      }
      return analyzeText.mutateAsync({ data: { text: mode === "conversation" ? conversation : text, source: "text" } });
    },
    onSuccess: (analysis) => {
      setResult(analysis);
      if (analysis.id) autoSave.mutate(analysis.id);
      void client.invalidateQueries({ queryKey: getGetDissectorHistoryQueryKey() });
    },
    onError: () => {}, // Shown beside the form.
  });

  const historyButton = (
    <HistoryButton
      history={history as Analysis[]}
      open={showHistory}
      onOpenChange={setShowHistory}
      onSelect={(item) => { setResult(item); setShowHistory(false); }}
    />
  );

  if (result) {
    // The save belongs to one dissection, not to another one opened from the history meanwhile.
    const mine = autoSave.variables === result.id;
    return (
      <Report
        key={result.id}
        result={result}
        saving={mine && autoSave.isPending}
        saved={mine ? autoSave.data : undefined}
        onBack={() => { setResult(null); analyze.reset(); }}
        history={historyButton}
      />
    );
  }

  return (
    <div className="grid gap-4 pb-12 lg:grid-cols-[7fr_5fr]">
      <div className="rounded-[2rem] bg-white p-6 text-[#0D0D0D] md:p-10" style={{ containerType: "inline-size" } as CSSProperties}>
        <div className="mb-4 flex min-h-11 justify-end empty:hidden">{historyButton}</div>
        <h1 className="ds-title font-bold">
          <span className="ds-half">Dissector</span>
          <span className="ds-half" aria-hidden="true">Dissector</span>
        </h1>
        <p className="mb-7 mt-5 max-w-lg text-lg font-semibold leading-snug text-pretty">
          See the patterns, phrases and structure that make a message work. What it finds is saved to your Vault.
        </p>
        <Source
          draft={draft}
          onChange={(change) => { setDraft((d) => ({ ...d, ...change })); if (change.mode) analyze.reset(); }}
          busy={analyze.isPending}
          error={analyze.error ? errorMessage(analyze.error) : null}
          onSubmit={() => analyze.mutate(draft)}
        />
      </div>
      <Example working={analyze.isPending} />
    </div>
  );
}

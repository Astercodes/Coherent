import { RequestError, announce, apiFetch, blobToBase64, errorMessage } from "@/lib/api";
import {
  getGetSimulationQueryKey, useCompleteSimulationSession, useGetSimulation, useGetSimulationSession, useSendSimulationMessage,
} from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";
import { useAudioPlayback } from "@workspace/integrations-openai-ai-react";
import { Link, useParams, useLocation } from "wouter";
import { useState, useRef, useEffect, useCallback, type CSSProperties } from "react";
import { ArrowUp, Flag, Keyboard, Lightbulb, Loader2, Mic, Square } from "lucide-react";
import { Person } from "@/components/practice/person";
import { BackButton, DifficultyMeter } from "@/components/practice/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { categoryLook, counterpart, moodFor } from "./look";
import { Stage } from "./stage";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const WORKLET_PATH = `${BASE}/audio-playback-worklet.js`;

/** True for about as long as it takes to say the newest line, so their mouth moves with it. */
function useSaying(line?: { id: number; content: string }) {
  const [saying, setSaying] = useState(false);
  const { id, content } = line ?? {};
  useEffect(() => {
    if (!content) return;
    setSaying(true);
    const t = setTimeout(() => setSaying(false), Math.min(9000, 800 + content.length * 45));
    return () => clearTimeout(t);
  }, [id, content]);
  return saying;
}

export default function SimulationSession() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const sessionId = id ? parseInt(id, 10) : 0;

  const { data: session, isLoading, refetch } = useGetSimulationSession(sessionId);

  const simulationId = session?.simulationId ?? 0;
  // Only for the look of the person, so the conversation doesn't fail with it.
  const { data: sim, isLoading: simLoading } = useGetSimulation(simulationId, {
    query: { queryKey: getGetSimulationQueryKey(simulationId), enabled: simulationId > 0, throwOnError: false },
  });

  const sendMessage = useSendSimulationMessage();
  const completeSession = useCompleteSimulationSession();

  const [content, setContent] = useState("");
  /** What was just sent, shown until the saved conversation comes back with it. */
  const [sending, setSending] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const transcriptRef = useRef<HTMLDivElement>(null);

  const recorder = useVoiceRecorder();
  const playback = useAudioPlayback(WORKLET_PATH);

  const lastMessage = session?.messages.at(-1);
  const saying = useSaying(lastMessage?.role === "ai" ? lastMessage : undefined);

  // Scrolls the conversation only, never the page around it.
  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [session?.messages, liveTranscript, sending]);

  const handleSend = () => {
    if (!content.trim() || !sessionId || sending) return;
    const msg = content;
    setContent("");
    setSending(msg);
    sendMessage.mutate({ id: sessionId, data: { content: msg } }, {
      onSuccess: () => void refetch().finally(() => setSending(null)),
      // Hand the words back, so a failed send doesn't lose them.
      onError: (error) => { setSending(null); setContent(msg); announce(error); },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleComplete = () => {
    if (!sessionId) return;
    completeSession.mutate({ id: sessionId }, {
      onSuccess: () => setLocation(`/simulations/session/${sessionId}/feedback`),
    });
  };

  const handleVoiceSend = useCallback(async () => {
    if (recorder.state === "recording") {
      // Stop recording and process
      setIsProcessingVoice(true);
      setVoiceError(null);
      setLiveTranscript("Transcribing…");

      try {
        const blob = await recorder.stopRecording();
        if (!blob || blob.size === 0) {
          setVoiceError("No audio recorded. Try again.");
          setIsProcessingVoice(false);
          setLiveTranscript("");
          return;
        }

        const base64 = await blobToBase64(blob);
        const mimeType = blob.type || "audio/webm";

        await playback.init();
        playback.clear();

        const response = await apiFetch(`${BASE}/api/simulations/sessions/${sessionId}/voice-messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audioBase64: base64, mimeType }),
          quiet: true,
        });

        if (!response.body) throw new RequestError("Voice isn't available in this browser.", 0);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const raw = line.slice(6).trim();
            if (!raw) continue;

            const event = JSON.parse(raw) as { type: string; data?: string };

            if (event.type === "user_transcript") {
              setLiveTranscript(event.data ?? "");
            } else if (event.type === "ai_audio" && event.data) {
              playback.pushAudio(event.data);
            } else if (event.type === "done") {
              playback.signalComplete();
            } else if (event.type === "error") {
              throw new RequestError(event.data ?? "Voice didn't work this time.", 0);
            }
          }
        }
      } catch (err) {
        setVoiceError(errorMessage(err));
      } finally {
        setIsProcessingVoice(false);
        setLiveTranscript("");
        // What was said is saved even when the reply fails.
        void refetch();
      }
    } else {
      // Start recording
      try {
        setVoiceError(null);
        await recorder.startRecording();
      } catch {
        setVoiceError("Microphone access denied. Please allow microphone permissions.");
      }
    }
  }, [recorder, playback, sessionId, refetch]);

  if (isLoading || simLoading) {
    return (
      <div className="grid h-full min-h-[640px] grid-rows-[12rem_1fr] gap-3 lg:grid-cols-[5fr_7fr] lg:grid-rows-1 lg:gap-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="rounded-[2rem] bg-card" />
        <Skeleton className="rounded-[2rem] bg-card" />
      </div>
    );
  }

  if (!session) return null;

  const finished = session.status === "completed";
  const recording = recorder.state === "recording";
  const isDisabled = sending !== null || finished || isProcessingVoice;
  const waiting = sending !== null || isProcessingVoice;
  const heard = liveTranscript && liveTranscript !== "Transcribing…" ? liveTranscript : null;

  const { hue } = categoryLook(sim?.category);
  const person = counterpart(session.simulationId, sim?.category);
  const speaking = !waiting && !recording && (playback.state === "playing" || saying);
  // They warm up when your last line used a pattern.
  const spotted = session.messages.findLast((m) => m.role === "user")?.patternTags ?? [];
  const emotion = recording ? "engaged" : spotted.length > 0 && !waiting ? "nodding" : moodFor(session.difficulty, session.tone);
  const used = [...new Set(session.messages.filter((m) => m.role === "user").flatMap((m) => m.patternTags ?? []))];

  return (
    <div className="flex h-full min-h-[640px] flex-col" style={{ "--hue": hue } as CSSProperties}>
      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-3 lg:grid-cols-[5fr_7fr] lg:grid-rows-1 lg:gap-4">
        {/* ── Them ── */}
        <Stage
          hue={hue}
          {...person}
          emotion={emotion}
          difficulty={session.difficulty}
          speaking={speaking}
          gaze={waiting ? [0.2, -1] : undefined}
          className="ar-open h-56 rounded-[2rem] [--at:74%] lg:h-auto lg:[--at:50%] lg:[--clear:200px]"
        >
          <div className="relative flex h-full flex-col p-5 lg:p-7">
            <BackButton onClick={() => setLocation(`/simulations/${session.simulationId}`)} className="-mt-2 w-fit lg:mb-2">Leave</BackButton>
            <h1 className="max-w-[48%] text-xl font-bold leading-[1.05] tracking-tight text-balance lg:max-w-none lg:text-4xl lg:leading-[0.98]">{session.simulationTitle}</h1>
            <p className="mt-2 flex max-w-[45%] flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold lg:max-w-none">
              <span className="first-letter:uppercase">{session.tone} tone</span>
              <DifficultyMeter level={session.difficulty} steps={3} plain />
            </p>
          </div>
        </Stage>

        {/* ── The conversation ── */}
        <div className="flex min-h-[360px] flex-col overflow-hidden rounded-[2rem] bg-card lg:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b border-border p-3 md:px-5">
            <p className="min-w-0 truncate pl-1 text-sm font-semibold" title={used.join(", ")}>
              {used.length > 0
                ? <><span className="text-secondary">{used.length} pattern{used.length !== 1 && "s"} used</span><span className="ml-2 hidden text-muted-foreground md:inline">{used.join(", ")}</span></>
                : <span className="text-muted-foreground">No patterns used yet</span>}
            </p>
            {finished ? (
              <Link href={`/simulations/session/${session.id}/feedback`} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-secondary px-5 font-bold text-[#0D0D0D]">See your score</Link>
            ) : (
              <button type="button" onClick={handleComplete} disabled={completeSession.isPending} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 font-bold text-[#0D0D0D] transition-colors duration-200 hover:bg-secondary disabled:opacity-70">
                {completeSession.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
                {completeSession.isPending ? "Scoring…" : "End and score"}
              </button>
            )}
          </div>

          <div ref={transcriptRef} className="flex-1 space-y-6 overflow-y-auto p-4 md:p-6" aria-live="polite">
            {session.messages.map((msg) => msg.role === "user" ? (
              <div key={msg.id} className="flex flex-col items-end">
                <p className="ar-say-me w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-primary px-5 py-3 text-[17px] font-semibold leading-snug text-[#0D0D0D]">{msg.content}</p>
                {(msg.patternTags?.length ?? 0) > 0 && (
                  <ul className="mt-2 flex flex-wrap justify-end gap-1.5" aria-label="Patterns you used">
                    {msg.patternTags?.map((tag) => <li key={tag} className="sm-spotted rounded-full bg-secondary px-3 py-1 text-[13px] font-bold text-[#0D0D0D]">{tag}</li>)}
                  </ul>
                )}
              </div>
            ) : (
              <div key={msg.id} className="ar-say grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-3 pr-[8%]">
                <Person {...person} emotion={moodFor(session.difficulty, session.tone)} className="h-10 w-10" />
                <p className="w-fit whitespace-pre-wrap break-words rounded-3xl rounded-bl-md bg-muted px-5 py-3 text-[17px] leading-relaxed">{msg.content}</p>
                <div className="col-start-2">
                  {(msg.patternTags?.length ?? 0) > 0 && <p className="mt-2 pl-1 text-[13px] font-semibold text-muted-foreground">They used {msg.patternTags?.join(", ")}</p>}
                  {msg.feedback && (
                    <p className="mt-2 flex items-start gap-2 pl-1 text-[15px] leading-snug text-secondary">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-label="Coach" /> {msg.feedback}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {heard && <p className="ar-say-me ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-primary px-5 py-3 text-[17px] font-semibold leading-snug text-[#0D0D0D]">{heard}</p>}
            {sending !== null && (
              <p className="ar-say-me ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-primary px-5 py-3 text-[17px] font-semibold leading-snug text-[#0D0D0D]">{sending}</p>
            )}
            {waiting && (
              <div className="flex items-end gap-3" role="status">
                <Person {...person} emotion={emotion} className="h-10 w-10" />
                <div className="sm-think flex min-h-12 items-center gap-1.5 rounded-3xl rounded-bl-md bg-muted px-5">
                  {[0, 1, 2].map((i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
                  <span className={liveTranscript === "Transcribing…" ? "ml-2 text-sm font-semibold" : "sr-only"}>{liveTranscript === "Transcribing…" ? liveTranscript : "They are thinking"}</span>
                </div>
              </div>
            )}
          </div>

          {/* ── You ── */}
          <div className="border-t border-border p-3 md:p-4">
            {voiceError && <p role="alert" className="mb-3 rounded-2xl bg-destructive px-4 py-2.5 text-sm font-semibold text-[#0D0D0D]">{voiceError}</p>}

            {finished ? (
              <p className="py-3 text-center font-semibold text-muted-foreground">This conversation is finished.</p>
            ) : voiceMode ? (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  aria-label={recording ? "Stop and send" : "Start recording"}
                  onClick={() => void handleVoiceSend()}
                  disabled={isDisabled && !recording}
                  className={cn("ar-mic h-16! w-16!", recording && "ar-mic-on animate-pulse")}
                  style={{ "--level": 0.4 } as CSSProperties}
                >
                  {isProcessingVoice ? <Loader2 className="h-7 w-7 animate-spin" /> : recording ? <Square className="h-6 w-6 fill-current" /> : <Mic className="h-7 w-7" />}
                </button>
                <p className="flex-1 font-semibold" role="status">
                  {recording ? "Recording. Tap to send." : isProcessingVoice ? "Thinking…" : "Tap the mic to speak your response"}
                </p>
                <button type="button" onClick={() => setVoiceMode(false)} disabled={recording} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold transition-colors duration-200 enabled:hover:bg-white enabled:hover:text-[#0D0D0D] disabled:opacity-40">
                  <Keyboard className="h-4 w-4" aria-hidden="true" /> Type
                </button>
              </div>
            ) : (
              <div className="flex items-end gap-3">
                <button type="button" onClick={() => setVoiceMode(true)} aria-label="Switch to voice" title="Switch to voice" className="ar-mic">
                  <Mic className="h-6 w-6" />
                </button>
                <div className="flex min-w-0 flex-1 items-end rounded-[1.75rem] bg-background p-1.5 ring-1 ring-border transition-shadow focus-within:ring-2 focus-within:ring-secondary">
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    aria-label="Your reply"
                    placeholder="What would you say?"
                    disabled={isDisabled}
                    rows={1}
                    className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-4 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={!content.trim() || isDisabled}
                    aria-label="Send"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-[#0D0D0D] transition-[background-color,color,transform] duration-200 enabled:hover:scale-105 disabled:bg-muted disabled:text-muted-foreground"
                  >
                    <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

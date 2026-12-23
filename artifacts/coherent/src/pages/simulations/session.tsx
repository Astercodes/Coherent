import { RequestError, announce, apiFetch, blobToBase64, errorMessage } from "@/lib/api";
import { useGetSimulationSession, useSendSimulationMessage, useCompleteSimulationSession } from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";
import { useAudioPlayback } from "@workspace/integrations-openai-ai-react";
import { useParams, useLocation } from "wouter";
import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Send, Flag, Tag, Mic, MicOff, MessageSquare, Volume2, Lightbulb } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const WORKLET_PATH = `${BASE}/audio-playback-worklet.js`;

export default function SimulationSession() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const sessionId = id ? parseInt(id, 10) : 0;

  const { data: session, isLoading, refetch } = useGetSimulationSession(sessionId);

  const sendMessage = useSendSimulationMessage();
  const completeSession = useCompleteSimulationSession();

  const [content, setContent] = useState("");
  const [voiceMode, setVoiceMode] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const recorder = useVoiceRecorder();
  const playback = useAudioPlayback(WORKLET_PATH);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages, liveTranscript]);

  const handleSend = () => {
    if (!content.trim() || !sessionId) return;
    const msg = content;
    setContent("");
    sendMessage.mutate({ id: sessionId, data: { content: msg } }, {
      onSuccess: () => refetch(),
      // Hand the words back, so a failed send doesn't lose them.
      onError: (error) => { setContent(msg); announce(error); },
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

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <Skeleton className="h-16 w-full mb-4" />
        <Skeleton className="flex-1 w-full" />
      </div>
    );
  }

  if (!session) return null;

  const isDisabled = sendMessage.isPending || session.status === "completed" || isProcessingVoice;

  return (
    <div className="flex flex-col h-full min-h-[420px] max-w-4xl mx-auto border border-border rounded-3xl overflow-hidden bg-card/50">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3 p-4 border-b border-border bg-card">
        <div>
          <h1 className="font-bold text-lg">{session.simulationTitle}</h1>
          <div className="flex gap-2 text-xs text-muted-foreground">
            <span className="capitalize">{session.tone} tone, {session.difficulty}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Voice / Text mode toggle */}
          <div className="flex items-center gap-1 border border-border rounded-lg p-1 bg-muted/30">
            <button
              onClick={() => setVoiceMode(false)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                !voiceMode ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              Text
            </button>
            <button
              onClick={() => setVoiceMode(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                voiceMode ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mic className="w-3 h-3" />
              Voice
            </button>
          </div>
          <Button size="sm" onClick={handleComplete} disabled={completeSession.isPending || session.status === "completed"}>
            <Flag />
            {completeSession.isPending ? "Scoring…" : "End and score"}
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {session.messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] space-y-2 ${msg.role === "user" ? "items-end flex flex-col" : "items-start"}`}>
              <Card className={`${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border"
              }`}>
                <CardContent className="p-4 whitespace-pre-wrap text-sm leading-relaxed">
                  {msg.content}
                </CardContent>
              </Card>

              {msg.feedback && msg.role === "ai" && (
                <div className="flex items-start gap-2 ml-1 text-xs text-muted-foreground max-w-[95%]">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" aria-label="Coach" />
                  <span>{msg.feedback}</span>
                </div>
              )}

              {msg.patternTags && msg.patternTags.length > 0 && (
                <div className={`flex flex-wrap gap-1 mt-1 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.patternTags.map(tag => (
                    <Badge key={tag} variant="secondary" className="bg-secondary/20 text-secondary border-none text-[11px]">
                      <Tag className="w-3 h-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Live voice transcript / pending state */}
        {(sendMessage.isPending || isProcessingVoice) && (
          <div className="flex justify-start">
            <div className="max-w-[80%] space-y-2">
              {liveTranscript && liveTranscript !== "Transcribing…" && (
                <div className="flex justify-end">
                  <Card className="bg-primary/70 text-primary-foreground border-primary/50">
                    <CardContent className="p-3 text-sm italic">{liveTranscript}</CardContent>
                  </Card>
                </div>
              )}
              <Card className="bg-card border-border">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    {isProcessingVoice && <Volume2 className="w-4 h-4 text-primary animate-pulse" />}
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-primary/50 animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "0.2s" }} />
                      <span className="w-2 h-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "0.4s" }} />
                    </div>
                    {isProcessingVoice && liveTranscript === "Transcribing…" && (
                      <span className="text-xs text-muted-foreground">Transcribing…</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-border bg-card">
        {voiceError && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-xs">
            {voiceError}
          </div>
        )}

        {voiceMode ? (
          /* Voice input */
          <div className="flex flex-col items-center gap-3 py-2">
            <button
              aria-label={recorder.state === "recording" ? "Stop and send" : "Start recording"}
              onClick={handleVoiceSend}
              disabled={isDisabled && recorder.state !== "recording"}
              className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg ${
                recorder.state === "recording"
                  ? "bg-destructive scale-110 animate-pulse"
                  : isProcessingVoice
                  ? "bg-muted cursor-not-allowed"
                  : "bg-primary hover:scale-105 active:scale-95"
              }`}
            >
              {recorder.state === "recording" ? (
                <MicOff className="w-8 h-8 text-white" />
              ) : (
                <Mic className="w-8 h-8 text-white" />
              )}
              {recorder.state === "recording" && (
                <span className="absolute inset-0 rounded-full border-2 border-destructive animate-ping opacity-60" />
              )}
            </button>
            <p className="text-xs text-muted-foreground text-center">
              {recorder.state === "recording"
                ? "Recording. Tap to send."
                : isProcessingVoice
                ? "Thinking…"
                : "Tap the mic to speak your response"}
            </p>
          </div>
        ) : (
          /* Text input */
          <div className="relative">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Your reply"
              placeholder="What would you say?"
              className="min-h-[80px] resize-none pr-14 pb-2"
              disabled={isDisabled}
            />
            <Button
              className="absolute bottom-2 right-2 h-8 w-8 p-0 rounded-full"
              aria-label="Send"
              onClick={handleSend}
              disabled={!content.trim() || isDisabled}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

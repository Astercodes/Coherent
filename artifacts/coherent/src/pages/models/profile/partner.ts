import { useEffect, useRef, useState } from "react";
import { readStored, store } from "@/lib/stored";
import { hush, speak } from "@/lib/speech";
import { postJson } from "@/lib/api";
import { Briefcase, Compass, Globe, Handshake, MessageSquareWarning, Mic, Rocket, Zap, type LucideIcon } from "lucide-react";
import type { FullModel } from "../data";

export type Scene = { id: string; label: string; emoji: string; icon: LucideIcon; desc: string; teaser: string };
/** `desc` is what the AI is told, and `teaser` is what you read. */
export const SCENES: Scene[] = [
  { id: "interview", label: "Job Interview", emoji: "💼", icon: Briefcase, teaser: "They interview you for a senior role", desc: "You are interviewing me for a senior role. Challenge my answers and press for specifics." },
  { id: "negotiation", label: "Negotiation", emoji: "🤝", icon: Handshake, teaser: "They push back on your terms", desc: "We are negotiating a business deal. Push back on my terms and defend your position firmly." },
  { id: "pitch", label: "Investor Pitch", emoji: "🚀", icon: Rocket, teaser: "You pitch, they doubt it", desc: "I am pitching my startup idea to you. Be a tough skeptical investor and probe hard." },
  { id: "feedback", label: "Difficult Feedback", emoji: "🎯", icon: MessageSquareWarning, teaser: "They tell you the hard part of your review", desc: "You are my manager and need to give me honest, tough but fair constructive feedback on my recent work." },
  { id: "networking", label: "Networking", emoji: "🌐", icon: Globe, teaser: "You just met at a conference", desc: "We just met at a conference. Start a meaningful, engaging conversation with me." },
  { id: "conflict", label: "Conflict Resolution", emoji: "⚡", icon: Zap, teaser: "You disagree on something that matters", desc: "We strongly disagree on a key decision. Work through it with me using your communication style." },
  { id: "mentorship", label: "Mentorship Session", emoji: "🧭", icon: Compass, teaser: "You ask them what to do next", desc: "I am a young professional seeking your guidance on my career path and next bold move." },
  { id: "persuasion", label: "Persuasion Challenge", emoji: "🎤", icon: Mic, teaser: "They try to change your mind", desc: "Try to convince me of something bold and unconventional. I will push back with hard questions." },
];

export type Line = { role: "user" | "model"; text: string; id: string };
export type Session = { id: string; scenarioId: string; scenarioLabel: string; scenarioEmoji: string; messages: Line[]; savedAt: string };

const FEMALE = ["samantha", "victoria", "zira", "moira", "tessa", "karen", "fiona", "serena", "female"];
const MALE = ["alex", "fred", "david", "daniel", "ralph", "google uk english male", "google us english"];

/** Reads which voice fits from the pronouns in the profile. */
function autoVoice(model: FullModel, voices: SpeechSynthesisVoice[]) {
  const text = `${model.overviewText} ${model.styleSummary} ${model.signatureTraits.join(" ")}`.toLowerCase();
  const she = (text.match(/\b(she|her|hers)\b/g) ?? []).length;
  const he = (text.match(/\b(he|him|his)\b/g) ?? []).length;
  const names = she > he ? FEMALE : he > she ? MALE : [];
  return voices.find((v) => names.some((n) => v.name.toLowerCase().includes(n) && !(names === MALE && v.name.toLowerCase().includes("female")))) ?? voices[0] ?? null;
}

/** The voice you talk with: your choice for this model, or the one that fits. */
export function useVoice(model: FullModel) {
  const key = `practice-voice-${model.slug}`;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [name, setName] = useState(() => { try { return localStorage.getItem(key) ?? ""; } catch { return ""; } });
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => setVoices(synth.getVoices().filter((v) => v.lang.startsWith("en")));
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);
  const choose = (next: string) => { setName(next); try { localStorage.setItem(key, next); } catch { /* private window */ } };
  return { voices, name, choose, voice: voices.find((v) => v.name === name) ?? autoVoice(model, voices) };
}

type Recognition = { continuous: boolean; interimResults: boolean; lang: string; start: () => void; stop: () => void; abort: () => void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void };
type Heard = { new (): Recognition };
const recognition = () => { const w = window as unknown as { SpeechRecognition?: Heard; webkitSpeechRecognition?: Heard }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const canListen = () => !!recognition();

/** A spoken conversation with the model. Every session is kept in this browser, the last ten of them. */
export function usePartner(model: FullModel, voice: SpeechSynthesisVoice | null) {
  const key = `practice-sessions-${model.slug}`;
  const [sessions, setSessions] = useState<Session[]>(() => readStored(key, []));
  const [scene, setScene] = useState<Scene | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [thinking, setThinking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const ear = useRef<Recognition | null>(null);
  /** The session on screen. An answer that comes back for another one is dropped. */
  const open = useRef("");
  const said = useRef<Line[]>([]);

  const quiet = () => { hush(); ear.current?.abort(); ear.current = null; setListening(false); setSpeaking(false); setHeard(""); };
  useEffect(() => () => { open.current = ""; hush(); ear.current?.abort(); }, []);

  const save = (next: Session[]) => { setSessions(next); store(key, next); };
  const write = (next: Line[], at: Scene) => {
    said.current = next;
    setLines(next);
    if (!next.length) return;
    const session: Session = { id: open.current, scenarioId: at.id, scenarioLabel: at.label, scenarioEmoji: at.emoji, messages: next, savedAt: new Date().toISOString() };
    setSessions((all) => { const list = [session, ...all.filter((s) => s.id !== session.id)].slice(0, 10); store(key, list); return list; });
  };

  /** Asks for the reply to the last thing you said, or for an opening line. */
  const ask = async (at: Scene) => {
    const id = open.current;
    const mine = said.current.at(-1);
    const before = mine ? said.current.slice(0, -1) : [];
    setThinking(true);
    setFailed(false);
    try {
      const { reply } = (await (await postJson(`/api/models/${model.slug}/voice-chat`, {
        scenario: at.desc, scenarioLabel: at.label, userMessage: mine?.text ?? "",
        history: before.slice(-12).map((l) => ({ role: l.role === "model" ? "assistant" : "user", content: l.text })),
      })).json()) as { reply: string };
      if (open.current !== id) return;
      write([...said.current, { role: "model", text: reply, id: crypto.randomUUID() }], at);
      speak(reply, { rate: 0.95, voice, onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
    } catch {
      if (open.current === id) setFailed(true);
    } finally {
      if (open.current === id) setThinking(false);
    }
  };

  const start = (at: Scene) => { open.current = `${model.slug}-${at.id}-${Date.now()}`; setScene(at); write([], at); void ask(at); };
  const resume = (session: Session) => {
    const at = SCENES.find((s) => s.id === session.scenarioId);
    if (!at) return;
    open.current = session.id;
    said.current = session.messages;
    setScene(at);
    setLines(session.messages);
    setFailed(session.messages.at(-1)?.role === "user");
  };
  const end = () => { quiet(); open.current = ""; said.current = []; setScene(null); setLines([]); setThinking(false); setFailed(false); };
  const say = (text: string) => {
    if (!scene || thinking || !text.trim()) return;
    hush();
    setSpeaking(false);
    write([...said.current, { role: "user", text: text.trim(), id: crypto.randomUUID() }], scene);
    void ask(scene);
  };

  const listen = () => {
    const Recogniser = recognition();
    if (!Recogniser) return;
    quiet();
    const rec = new Recogniser();
    let text = "";
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (e) => { text = Array.from(e.results).map((r) => r[0]?.transcript ?? "").join(""); setHeard(text); };
    rec.onend = () => { if (ear.current !== rec) return; ear.current = null; setListening(false); setHeard(""); say(text); };
    rec.onerror = () => { text = ""; };
    ear.current = rec;
    setListening(true);
    rec.start();
  };

  return {
    sessions, scene, lines, thinking, failed, speaking, listening, heard, start, resume, end, say, listen,
    retry: () => { if (scene) void ask(scene); },
    stopListening: () => ear.current?.stop(),
    stopSpeaking: () => { hush(); setSpeaking(false); },
    forget: (id: string) => save(sessions.filter((s) => s.id !== id)),
  };
}
export type Partner = ReturnType<typeof usePartner>;

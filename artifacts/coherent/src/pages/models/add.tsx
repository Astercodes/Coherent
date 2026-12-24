import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { Labelled } from "@/components/practice/form";
import { Modal } from "@/components/practice/modal";
import { postJson } from "@/lib/api";
import { COUNTRIES, countryName } from "./countries";
import { modelsKey, type Model } from "./data";
import { roomHue, type Room } from "./look";

const list = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);

export function AddModel({ rooms, room, country, onClose }: { rooms: Room[]; room?: string; country: string; onClose: () => void }) {
  const [, navigate] = useLocation();
  const client = useQueryClient();
  const [form, setForm] = useState({ name: "", category: room ?? rooms[0].key, country, styleSummary: "", overviewText: "", strengths: "", traits: "" });
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
    className: "ar-field",
  });
  const create = useMutation({
    mutationFn: async () => (await postJson("/api/models", {
      name: form.name.trim(), category: form.category, country: form.country, styleSummary: form.styleSummary.trim(), overviewText: form.overviewText.trim(),
      strengths: list(form.strengths), signatureTraits: list(form.traits),
    })).json() as Promise<Model>,
    onSuccess: ({ slug }) => { void client.invalidateQueries({ queryKey: modelsKey, exact: true }); navigate(`/models/${slug}`); },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); create.mutate(); };

  return (
    <Modal open onClose={onClose} title="Who do you want to learn from?" hue={roomHue(form.category)} paper>
      <form onSubmit={submit} className="space-y-5 p-6 md:p-8">
        <Labelled label="Their name"><input required autoComplete="off" placeholder="A speaker, a boss, your aunt" {...field("name")} /></Labelled>
        <Labelled label="Room">
          <select {...field("category")}>{rooms.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select>
        </Labelled>
        <Labelled label="Country" hint="Optional">
          <select {...field("country")}><option value="">Not saying</option>{COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select>
        </Labelled>
        <Labelled label="How do they communicate?"><textarea required rows={2} placeholder="Says hard things gently, and always with a story" {...field("styleSummary")} /></Labelled>
        <Labelled label="Who they are" hint="Optional"><textarea rows={2} {...field("overviewText")} /></Labelled>
        <Labelled label="Strengths" hint="Optional, with commas"><input placeholder="Storytelling, empathy, brevity" {...field("strengths")} /></Labelled>
        <Labelled label="Signature traits" hint="Optional, with commas"><input placeholder="Calm authority, direct" {...field("traits")} /></Labelled>
        <button type="submit" className="ar-enter" disabled={create.isPending || !form.name.trim() || !form.styleSummary.trim()}>
          {create.isPending ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Hanging the portrait…</> : "Add to the gallery"}
        </button>
      </form>
    </Modal>
  );
}

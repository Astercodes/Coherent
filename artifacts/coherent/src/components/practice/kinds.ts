export type Kind = "pattern" | "phrase" | "connector" | "structure" | "tone_shift" | "vocabulary" | "template";

/** What the app finds in a text and saves to the Vault. Each kind keeps its colour wherever it appears. */
export const KINDS: Record<Kind, { one: string; many: string; hue: string }> = {
  pattern: { one: "Pattern", many: "Patterns", hue: "#FF6A4A" },
  phrase: { one: "Phrase", many: "Phrases", hue: "#5AA2FF" },
  connector: { one: "Connector", many: "Connectors", hue: "#2DD4BF" },
  structure: { one: "Structure", many: "Structures", hue: "#B98CFF" },
  tone_shift: { one: "Tone shift", many: "Tone shifts", hue: "#FFC72C" },
  vocabulary: { one: "Vocabulary", many: "Vocabulary", hue: "#FF7AB8" },
  template: { one: "Template", many: "Templates", hue: "#4ADE80" },
};

/** The kind comes from the model, so an unknown one falls back to a pattern. */
export const kindLook = (type: string) => KINDS[type as Kind] ?? KINDS.pattern;

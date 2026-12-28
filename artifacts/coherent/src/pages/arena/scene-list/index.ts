import type { ArenaCategory, Difficulty, Participant, ParticipantRole, SceneType, SubScenario } from "../data";

/** What the files in this folder say, as written. README.md explains the lines. */
const FILES = import.meta.glob<string>("./*.txt", { query: "?raw", import: "default", eager: true });

const DIFFICULTY: Record<string, Difficulty> = { b: "beginner", i: "intermediate", a: "advanced", x: "expert" };
const COLORS = ["#F97316", "#3B82F6", "#10B981", "#8B5CF6", "#EF4444"];

const slug = (text: string) => text.normalize("NFD").toLowerCase().replace(/[\u0300-\u036f'’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function readPerson(text: string, i: number, shift: number): Participant {
  const [name, role, voice, ...manner] = text.split(",").map((part) => part.trim());
  return {
    id: `p${i + 1}`, name, role: role as ParticipantRole, personality: manner.join(", "), color: COLORS[(i + shift) % COLORS.length],
    initials: name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(),
    voice: voice === "f" ? "feminine" : "masculine",
  };
}

function readScene(room: string, line: string): SubScenario {
  const [label, difficulty, minutes, place, description, hint, people] = line.split(" | ").map((part) => part.trim());
  return {
    id: `${room}-${slug(label)}`, label, description, difficulty: DIFFICULTY[difficulty], duration: `${minutes.replace("-", "–")} min`,
    scene: place as SceneType, systemPromptHint: hint,
    participants: people.split(" ; ").map((person, i) => readPerson(person, i, label.length)),
  };
}

/** Every arena named in the files. Those with a label are new, and the others add to an arena that exists. */
const rooms: ArenaCategory[] = [];
for (const path of Object.keys(FILES).sort()) {
  for (const line of FILES[path].split("\n")) {
    if (line.startsWith("# ")) {
      const [id, label = "", description = ""] = line.slice(2).split(" | ").map((part) => part.trim());
      rooms.push({ id, label, description, subScenarios: [] });
    } else if (line.trim()) {
      const room = rooms[rooms.length - 1];
      room.subScenarios.push(readScene(room.id, line));
    }
  }
}

export const NEW_ROOMS = rooms.filter((r) => r.label);

/** The arena, with the scenes these files add to it. */
export const withMoreScenes = (room: ArenaCategory): ArenaCategory => ({
  ...room,
  subScenarios: [...room.subScenarios, ...rooms.filter((r) => r.id === room.id && !r.label).flatMap((r) => r.subScenarios)],
});

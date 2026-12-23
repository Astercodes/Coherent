import type { InsertVocabulary } from "@workspace/db";

export const VOCABULARY: InsertVocabulary[] = [
  { word: "Articulate", type: "word", definition: "To express an idea clearly and precisely.", exampleUsage: "Let me articulate the one risk that matters most.", context: "Professional" },
  { word: "Mitigate", type: "word", definition: "To make a risk or problem less severe.", exampleUsage: "We can mitigate the delay by releasing in two stages.", context: "Professional" },
  { word: "Nuanced", type: "word", definition: "Having small but important differences.", exampleUsage: "The feedback was more nuanced than a yes or no.", context: "Professional" },
  { word: "Candid", type: "word", definition: "Honest and direct, without being harsh.", exampleUsage: "Can I be candid about how that meeting felt?", context: "Conflict" },
  { word: "Compelling", type: "word", definition: "Strong enough to hold attention or change a mind.", exampleUsage: "The most compelling part of the pitch was the customer story.", context: "Persuasion" },
  { word: "Trade-off", type: "word", definition: "What you give up in order to gain something else.", exampleUsage: "The trade-off is speed now against flexibility later.", context: "Negotiation" },
  { word: "Concede", type: "word", definition: "To accept that a point is true, often after resisting it.", exampleUsage: "I'll concede the timeline was too optimistic.", context: "Negotiation" },
  { word: "Composure", type: "word", definition: "Calm and control under pressure.", exampleUsage: "Her composure in the Q&A won the room.", context: "Leadership" },
  { word: "With that in mind", type: "phrase", definition: "Links what was just said to what should follow.", exampleUsage: "With that in mind, I'd start with the smaller market.", context: "Professional" },
  { word: "Let me think out loud", type: "phrase", definition: "Signals that an idea is unfinished and open to input.", exampleUsage: "Let me think out loud: what if we moved the demo first?", context: "Professional" },
  { word: "Where I land is", type: "phrase", definition: "States a clear position after weighing the options.", exampleUsage: "Where I land is that we should wait for the data.", context: "Leadership" },
  { word: "I hear you, and", type: "phrase", definition: "Acknowledges someone without the push-back that \"but\" carries.", exampleUsage: "I hear you, and I want to find a date that works for both teams.", context: "Empathy" },
  { word: "What would need to be true", type: "phrase", definition: "Turns a no into a list of conditions.", exampleUsage: "What would need to be true for you to say yes this quarter?", context: "Negotiation" },
  { word: "How do you know each other?", type: "phrase", definition: "An easy way into a group conversation.", exampleUsage: "Hi, I'm Sam. How do you know each other?", context: "Social" },
  { word: "Point, reason, example, point", type: "structure", definition: "State your point, give a reason, show an example, then repeat the point.", exampleUsage: "We should delay. The tests aren't done. Last time that cost us a week. So let's delay.", context: "Professional" },
  { word: "Situation, task, action, result", type: "structure", definition: "The order for a clear behavioural interview answer.", exampleUsage: "We were losing sign-ups; I owned the fix; I rebuilt the form; completions doubled.", context: "Interview" },
  { word: "Past, present, future", type: "structure", definition: "A simple order for introducing yourself or telling a career story.", exampleUsage: "I began in support, I lead onboarding now, and I want to move into product.", context: "Interview" },
  { word: "Situation, behaviour, impact", type: "structure", definition: "Gives feedback on what happened without labelling the person.", exampleUsage: "In Tuesday's call, you cut in twice, and the client stopped sharing.", context: "Feedback" },
];

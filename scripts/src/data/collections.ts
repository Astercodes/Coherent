type Shelf = "essentials" | "leading" | "work" | "persuading" | "hard" | "stage";

export type CollectionSeed = {
  shelf: Shelf;
  name: string;
  emoji: string;
  description: string;
  /** Items with any of these tags go in, best match first. */
  tags: string[];
  /** Items that belong here by name, ahead of the tagged ones. */
  items?: string[];
};

/** Each shelf keeps to one colour, so you can find it at a glance. */
export const SHELF_COLORS: Record<Shelf, string> = {
  essentials: "orange", leading: "blue", work: "teal", persuading: "purple", hard: "yellow", stage: "pink",
};

type Row = [name: string, emoji: string, description: string, tags: string[], items?: string[]];
const shelf = (id: Shelf, rows: Row[]): CollectionSeed[] => rows.map(([name, emoji, description, tags, items]) => ({ shelf: id, name, emoji, description, tags, items }));

export const collections: CollectionSeed[] = [
  ...shelf("essentials", [
    ["Strategy", "♟️", "Show where you're going, and why this way", ["strategy", "mental models", "long-term thinking"]],
    ["Clarity", "🔍", "Say it so nobody has to ask twice", ["clarity", "simplicity"]],
    ["Storytelling", "📖", "Make the point through a person", ["storytelling"]],
    ["Persuasion", "🧲", "Move people without pushing them", ["persuasion"]],
    ["Confidence", "💪", "Sound sure, without sounding loud", ["confidence", "conviction", "assertiveness", "authority"]],
    ["Empathy", "🫶", "Show them you get it first", ["empathy", "connection"]],
    ["Credibility", "🏅", "Give people a reason to believe you", ["credibility", "intellectual honesty"]],
    ["Structure", "🧱", "Put your points in an order that works", ["structure", "logic"]],
    ["Simplicity", "✂️", "Cut it down to what matters", ["simplicity", "analogy", "positioning"]],
    ["Precision", "🎯", "Choose the exact word", ["precision", "description", "understatement"]],
    ["Logic", "🧩", "One step that leads to the next", ["logic", "analytical", "science"], ["Stepwise Transparency"]],
    ["Framing", "🖼️", "Change how they see it", ["framing", "reframing", "perspective"]],
    ["Humor", "😄", "Get a smile, then make the point", ["humour", "disarming"]],
    ["Rhythm and Repetition", "🥁", "Lines people remember by ear", ["rhetoric"], ["Prophetic Vision Escalation"]],
    ["Analogies", "🪞", "Explain the new with the familiar", ["analogy"], ["Folksy Analogy Teach", "Cultural Metaphor Anchor", "Plain Language Reframe", "Compound Principle"]],
    ["Authenticity", "🌱", "Sound like yourself", ["authenticity", "vulnerability", "emotional honesty"]],
    ["Curiosity", "❓", "Make them want to know more", ["curiosity", "wonder", "insight"]],
    ["Big Picture", "🔭", "Step back and show the whole thing", ["big picture", "perspective", "history", "global thinking"]],
  ]),
  ...shelf("leading", [
    ["Leadership", "🧭", "Words people will follow", ["leadership"]],
    ["Vision", "🌅", "Describe a future they want to reach", ["vision", "mission"]],
    ["Executive Presence", "👔", "Hold a senior room", ["authority", "composure", "conviction"]],
    ["Team Culture", "🌍", "Say how things are done here", ["culture", "inclusion", "integration"]],
    ["Motivation", "🔋", "Get people going again", ["inspiration", "optimism", "empowerment", "hope"]],
    ["Delegation", "🤲", "Hand it over and mean it", ["agency", "responsibility"], ["Know-It-All to Learn-It-All", "Golden Circle Structure"]],
    ["Accountability", "✅", "Own it, and ask others to", ["accountability", "responsibility"]],
    ["Decision-Making", "⚖️", "Explain the call you made", ["decision-making", "mental models"], ["First-Principles Dismantling", "Working Backwards Frame", "Multi-Decade Frame"]],
    ["Change Management", "🔄", "Bring people through something new", ["growth mindset", "innovation", "transformation"], ["Disruption Calm", "Infinite Game Reframe", "Hope Ladder"]],
    ["Coaching", "🏋️", "Help someone find their own answer", ["coaching", "growth mindset", "growth", "mindset"], ["Permission-to-Anger Frame"]],
    ["Mentoring", "🧑‍🏫", "Pass on what you learned the hard way", ["wisdom", "growth"], ["Suffering-as-Credential", "Own-Your-Story Frame"]],
    ["Purpose", "⭐", "Start with why it matters", ["purpose", "mission", "philosophy"], ["Working Backwards Frame"]],
    ["Crisis Communication", "🚨", "Steady words when it goes wrong", ["resolve", "composure", "resilience"], ["Disruption Calm"]],
    ["Giving Feedback", "📝", "Be honest and still kind", ["directness", "honesty"], ["Precise Emotional Naming", "Shame-Guilt Distinction", "Empathy-Before-Strategy"]],
    ["Receiving Feedback", "👂", "Take it in without defending", ["intellectual honesty", "growth mindset"], ["Vulnerability Courage Reframe"]],
    ["One-on-Ones", "☕", "Make the half hour count", ["connection", "coaching"], ["Human Inside the Role", "Empathy-Before-Strategy", "Professional-Personal Integration"]],
    ["Team Meetings", "🗓️", "Get everyone to the same place", ["communication", "inclusion"], ["Stepwise Transparency", "Day One Doctrine", "Performance With Purpose Bridge", "Golden Circle Structure"]],
  ]),
  ...shelf("work", [
    ["Job Interviews", "💼", "Tell them why it should be you", ["authenticity"], ["Own-Your-Story Frame", "Origin-to-Aspiration", "Story-Data-Principle", "Suffering-as-Credential"]],
    ["Performance Reviews", "📈", "Talk about results, yours or theirs", ["accountability"], ["Story-Data-Principle", "Performance With Purpose Bridge", "Self-Correction Credibility"]],
    ["Asking for a Raise", "💰", "Make the case and hold it", ["assertiveness"], ["Logic Chain Close", "Lean In Frame", "Story-Data-Principle", "Quiet Non-Negotiable"]],
    ["Getting Promoted", "🪜", "Show you're already doing the job", ["agency", "empowerment"], ["Public Self-Bet", "Origin-to-Aspiration", "Performance With Purpose Bridge"]],
    ["Presentations", "📊", "Keep the room with you", ["drama", "structure"], ["Golden Circle Structure", "Scale Revelation"]],
    ["Status Updates", "📣", "The news first, then the detail", ["analytical"], ["One Sentence Encapsulation", "Stepwise Transparency", "Uncomfortable Truth First", "Story-Data-Principle"]],
    ["Writing Emails", "✉️", "Get a reply", [], ["One Sentence Encapsulation", "Plain Language Reframe", "Conviction Declaration", "Working Backwards Frame"]],
    ["Managing Up", "⬆️", "Help your boss say yes", ["decision-making"], ["Concession-Then-Stand", "Uncomfortable Truth First", "Logic Chain Close", "Biology as Business Case"]],
    ["Stakeholders", "🤝", "Bring different sides along", ["diplomacy", "inclusion"], ["Multi-Perspective Voice", "Enemy-Into-Ally Frame", "Concession-Then-Stand", "Client-to-System Bridge"]],
    ["Board Meetings", "🏛️", "Few words, all of them earned", ["long-term thinking"], ["Multi-Decade Frame", "Story-Data-Principle", "Regret Minimisation Frame", "Stepwise Transparency", "Scientific Understatement"]],
    ["Cross-Team Work", "🔗", "Find the goal you share", ["global thinking", "integration"], ["Ubuntu Frame", "Multi-Perspective Voice", "Enemy-Into-Ally Frame"]],
    ["Brainstorming", "💡", "Open it up before you narrow it", ["innovation", "pattern recognition"], ["Inverse Wisdom", "Counterintuitive Setup", "Outsider Anthropology"]],
    ["Project Kickoffs", "🚀", "Start with a reason and a finish line", ["mission", "purpose"], ["Working Backwards Frame", "Day One Doctrine", "Villain-Hero Frame"]],
    ["Remote Meetings", "💻", "Hold attention through a screen", ["warmth"], ["One Sentence Encapsulation", "Humour-as-Opening", "Counterintuitive Setup"]],
    ["New Job", "👋", "Make a good first month", ["growth mindset", "warmth"], ["Origin-to-Aspiration", "Human Inside the Role", "Outsider Anthropology"]],
    ["Saying No", "🛑", "Turn it down and keep the relationship", ["assertiveness"], ["Quiet Non-Negotiable", "Concession-Then-Stand", "Conviction Declaration", "Direct Challenge Without Anger"]],
    ["Networking", "🌐", "Be someone they want to talk to again", ["warmth"], ["Origin-to-Aspiration", "Outsider Anthropology", "Humour-as-Opening", "One Sentence Encapsulation"]],
  ]),
  ...shelf("persuading", [
    ["Negotiation", "🪢", "Give a little, hold what matters", ["diplomacy"], ["Quiet Non-Negotiable", "Concession-Then-Stand", "Direct Challenge Without Anger", "Logic Chain Close"]],
    ["Sales", "🛍️", "Sell the change, not the thing", ["customer focus"], ["Villain-Hero Frame", "Client-to-System Bridge", "Build-to-Reveal Drama", "Story-Data-Principle"]],
    ["Investor Pitches", "🦄", "Make the bet feel obvious", ["innovation", "mission"], ["Villain-Hero Frame", "Public Self-Bet", "Scale Revelation"]],
    ["Product Launches", "🎁", "Make people wait for it, then show it", ["drama", "customer focus", "positioning"], ["Villain-Hero Frame"]],
    ["Elevator Pitch", "🛗", "Thirty seconds, one idea", ["positioning"], ["One Sentence Encapsulation", "Golden Circle Structure", "Origin-to-Aspiration", "Counterintuitive Setup"]],
    ["Handling Objections", "🛡️", "Welcome the pushback", ["disarming"], ["Concession-Then-Stand", "Logic Chain Close", "Self-Correction Credibility", "Dialectical Precision"]],
    ["Cold Outreach", "📬", "Earn a minute from a stranger", ["curiosity"], ["One Sentence Encapsulation", "Disarming Self-Deprecation", "Universal from Specific"]],
    ["Closing", "🔑", "Ask for the yes", ["decision-making"], ["Logic Chain Close", "Moral Indictment + Invitation", "Conviction Declaration"]],
    ["Customer Conversations", "🎧", "Hear the problem behind the problem", ["customer focus", "coaching"], ["Empathy-Before-Strategy", "Precise Emotional Naming", "Folksy Analogy Teach"]],
    ["Marketing", "📢", "Say it so they repeat it", ["positioning", "framing"], ["Rhythmic Saxon Triad", "Shared Fiction Reveal"]],
    ["Fundraising", "💝", "One person's story, then the ask", ["advocacy"], ["Client-to-System Bridge", "Global Lens Local Story", "Moral Indictment + Invitation"]],
    ["Debate", "🥊", "Take on the argument, not the person", ["logic", "critique", "intellectual honesty"], ["When They Go Low"]],
    ["Influence", "🌊", "Change minds without a title", ["persuasion", "psychology"], ["Enemy-Into-Ally Frame"]],
    ["Asking Questions", "🙋", "Get a real answer", ["curiosity"], ["The Unavoidable Follow-up", "Aha Moment Architecture", "Dialectical Precision"]],
    ["Calls to Action", "⚡", "Tell them what to do now", ["urgency", "agency"], ["Moral Indictment + Invitation"]],
    ["Data and Evidence", "🔬", "Let the numbers carry a feeling", ["science", "research", "analytical"], ["Data-Fury Gap", "Story-Data-Principle", "Scale Revelation", "Scientific Understatement"]],
  ]),
  ...shelf("hard", [
    ["Conflict Resolution", "🕊️", "Get back on the same side", ["diplomacy", "philosophy"], ["Multi-Perspective Voice", "Enemy-Into-Ally Frame", "Precise Emotional Naming", "When They Go Low"]],
    ["Difficult Conversations", "🔥", "Start the talk you keep putting off", ["honesty", "courage", "directness"]],
    ["Setting Boundaries", "🚧", "Say where the line is, calmly", ["assertiveness", "authority"], ["Quiet Non-Negotiable", "Direct Challenge Without Anger", "Own-Your-Story Frame"]],
    ["Bad News", "🌧️", "Tell them straight, and stay with them", ["honesty", "grief"], ["Hope Ladder", "Iron Resolve Frame"]],
    ["Apologies", "🙏", "Own it without an excuse", ["vulnerability"], ["Self-Correction Credibility", "Burden Acknowledgement", "Shame-Guilt Distinction"]],
    ["Staying Calm", "🧘", "Slow down when it heats up", ["composure", "patience"], ["Direct Challenge Without Anger", "Disruption Calm", "Quiet Non-Negotiable"]],
    ["Emotional Intelligence", "💙", "Name what's in the room", ["emotional intelligence", "emotional honesty", "psychology"], ["Precise Emotional Naming", "Empathy-Before-Strategy"]],
    ["Honesty", "💎", "Say the true thing first", ["honesty", "intellectual honesty", "emotional honesty"]],
    ["Courage", "🦁", "Speak up when it costs you", ["courage", "conviction"]],
    ["Resilience", "🌵", "Keep going, and say why", ["resilience", "resolve", "hope", "joy"]],
    ["Vulnerability", "🫧", "Let them see the real you", ["vulnerability", "authenticity"]],
    ["De-escalation", "🧯", "Lower the temperature", ["composure", "disarming"], ["Precise Emotional Naming", "When They Go Low", "Empathy-Before-Strategy"]],
    ["Disagreeing Well", "↔️", "Push back and stay friends", ["directness", "critique"], ["Concession-Then-Stand", "Dialectical Precision", "Multi-Perspective Voice"]],
    ["Grief and Support", "🤍", "Something to say when nothing helps", ["grief", "hope"], ["Precise Emotional Naming", "Composed Emotional Presence", "Universal from Confession"]],
    ["Holding Your Ground", "⛰️", "Don't fold at the first push", ["conviction", "resolve", "authority"], ["When They Go Low"]],
    ["Listening", "🐚", "Show that you heard them", ["coaching", "connection"], ["The Unavoidable Follow-up", "Empathy-Before-Strategy", "Proximity Mandate"]],
  ]),
  ...shelf("stage", [
    ["Public Speaking", "🎤", "Own the first minute and the last", ["rhetoric", "drama", "inspiration"]],
    ["Strong Openings", "🎬", "Get them in one line", ["curiosity"], ["Humour-as-Opening", "Anecdote-First Principle", "Thick Description Gateway", "Counterintuitive Setup"]],
    ["Memorable Endings", "🏁", "Leave them with one thing", [], ["Logic Chain Close", "Prophetic Vision Escalation", "Anaphoric Escalation", "Long Arc Declaration", "Hope Ladder"]],
    ["Keynotes", "🏟️", "An idea big enough for the room", ["big picture", "vision", "drama"]],
    ["Toasts and Weddings", "🥂", "Warm, short and a little funny", ["warmth", "joy"], ["Universal from Specific", "Disarming Self-Deprecation", "Specific Universality"]],
    ["Panels and Q&A", "🪑", "Think out loud and land it", ["precision"], ["Stepwise Transparency", "Concession-Then-Stand", "One Sentence Encapsulation"]],
    ["Podcasts and Interviews", "🎙️", "Answer with a story", ["humour"], ["Anecdote-First Principle", "Universal from Confession", "Origin-to-Aspiration"]],
    ["Inspiration", "✨", "Lift the room", ["inspiration", "hope", "wonder", "optimism"]],
    ["Advocacy", "✊", "Speak for someone who can't", ["advocacy"]],
    ["Social Justice", "📜", "Name what's wrong and what's right", ["moral authority", "advocacy"]],
    ["Teaching", "🍎", "Make it click", ["simplicity", "analogy", "insight"], ["Aha Moment Architecture", "Pattern-Across-Cases"]],
    ["Community", "🏘️", "Turn a group into an us", ["inclusion", "philosophy", "connection", "universality"]],
    ["Small Talk", "💬", "Easy ways in", ["warmth", "humour"]],
    ["Family", "🏡", "The people you can't walk away from", ["patience"], ["Precise Emotional Naming", "Burden Acknowledgement", "Own-Your-Story Frame", "Shame-Guilt Distinction"]],
    ["Relationships", "❤️", "Say what you feel, and hear it back", ["vulnerability", "connection"], ["Precise Emotional Naming", "Shame-Guilt Distinction"]],
    ["Faith and Values", "🕯️", "Speak from what you believe", ["moral authority", "philosophy", "purpose", "wisdom"]],
  ]),
];

/**
 * Copy for the landing page. Counts and names match the starter content and the
 * app's own screens, so change them here when those change.
 */

/** Each before-and-after uses one of the patterns people learn in the app. */
export const REWRITES = [
  {
    situation: "Asking for a raise",
    before: "So, um, I was kind of hoping we could maybe talk about, like, my pay at some point?",
    after: "I ran the spring launch and cut our response time in half. I'd like us to agree on a new salary by Friday.",
    pattern: "Evidence Stack",
  },
  {
    situation: "Pushing back",
    before: "No, that's not really going to work. We already tried it and it was a mess.",
    after: "That's a fair point about speed. What I'd add is the cost of fixing it later. Can we compare both?",
    pattern: "Validation First",
  },
  {
    situation: "Giving feedback",
    before: "You always send things late and it makes everything harder for everyone.",
    after: "I noticed the last two reports came in after the review. That left us guessing. What would help?",
    pattern: "Neutral Framing",
  },
];

/** Real titles from the simulation library. */
export const SCENARIOS = [
  { area: "Interviews", titles: ["Explaining a Career Gap", "Handling “You Lack Experience”", "Salary Expectation Discussion", "Closing the Interview Strongly"] },
  { area: "Work", titles: ["Disagreeing with Your Boss", "Asking for Deadline Extension", "Handling Interruptions", "Explaining a Mistake"] },
  { area: "Leadership", titles: ["Giving Constructive Feedback", "Handling Team Burnout", "Motivating a Low-Performing Employee", "Running a Team Meeting"] },
  { area: "Conflict", titles: ["Addressing a Rude Colleague", "Setting Boundaries at Work", "Apologizing After Conflict"] },
  { area: "Negotiation", titles: ["Negotiating Salary Increase", "Getting Buy-In from Team", "Client Price Negotiation"] },
  { area: "Social", titles: ["Starting a Conversation with a Stranger", "Joining an Ongoing Conversation", "Handling Awkward Silence"] },
  { area: "On stage", titles: ["Opening a Presentation Strongly", "Handling Audience Questions", "Engaging a Bored Audience"] },
  { area: "Under pressure", titles: ["Delivering Bad News", "Handling Angry Client", "Crisis Communication to Team"] },
];

/** The page follows this passage from the talk it came from to a meeting it gets used in. */
export const PASSAGE =
  "I know this year has asked a lot of you. But we are not short of ideas. We are short of the nerve to pick one. So let's choose today, together, and fix it as we go.";

/** What the Dissector finds in PASSAGE. `match` is the exact text it points to. */
export const FINDINGS = [
  {
    type: "Structure",
    match: "we are not short of ideas. We are short of the nerve to pick one.",
    name: "We are not short of [X]. We are short of [Y].",
    why: "It clears away the obvious explanation first, so the real one lands harder.",
  },
  {
    type: "Pattern",
    match: "I know this year has asked a lot of you.",
    name: "Empathy Bridge",
    why: "It names what people are feeling before asking them for anything.",
  },
  {
    type: "Phrase",
    match: "fix it as we go",
    name: "“Fix it as we go”",
    why: "Five short words that make a big decision feel safe to take.",
  },
  {
    type: "Connector",
    match: "But",
    name: "But",
    why: "One word turns the room from sympathy to the problem.",
  },
  {
    type: "Tone shift",
    match: "So let's choose today, together",
    name: "Warm to decisive",
    why: "The voice moves from understanding to a deadline, and keeps “together” so it doesn't sound like an order.",
  },
  {
    type: "Vocabulary",
    match: "nerve",
    name: "Nerve",
    why: "Sharper than “courage” or “confidence”. It teases a little, and people remember it.",
  },
];

export const ROOMS = [
  { name: "Any subject", scene: "Oral Exam", text: "Two examiners, any topic you name, and each question harder than the last." },
  { name: "Pitch", scene: "Startup Pitch", text: "Four minutes with a room of demanding investors who have seen it all." },
  { name: "Meetings", scene: "Cross-Functional Meeting", text: "Sales, Engineering and Marketing all want different things. You're the referee." },
  { name: "Interviews", scene: "Panel Interview", text: "Five people. Five agendas. Every answer is heard differently." },
  { name: "Negotiation", scene: "Client Negotiation", text: "A major client wants 30% off. You have margin to protect and a relationship to keep." },
  { name: "Conflict", scene: "Workplace Conflict", text: "A colleague has been taking credit for your work in front of leadership." },
  { name: "Leadership", scene: "Team Motivation", text: "Morale is at rock bottom after a failed launch. Bring them back." },
  { name: "Public speaking", scene: "Townhall Presentation", text: "All hands. Rumours are flying. People want honest answers." },
  { name: "Networking", scene: "Cold Introduction", text: "You're meeting the person whose work you admire. You have 90 seconds." },
  { name: "Sales", scene: "Objection Handling", text: "Price, trust, timing. Every objection is on the table." },
  { name: "Customers", scene: "Retention Conversation", text: "The customer is cancelling. You have one call to change their mind." },
  { name: "Casual", scene: "Small Talk", text: "New colleague, coffee machine, awkward silence. Go." },
  { name: "High stakes", scene: "Media Questioning", text: "A live press conference where every question is a trap." },
  { name: "Presenting", scene: "No-Slide Presentation", text: "Your slides crashed. You go live without them." },
  { name: "Panels", scene: "Q&A Handling", text: "Your talk is over, the floor opens, and every question is a curveball." },
  { name: "Teaching", scene: "Simplifying Concepts", text: "Explain your company to a curious ten-year-old. It's harder than it sounds." },
  { name: "Feedback", scene: "Receiving Criticism", text: "Your manager gives you harsh feedback in public. What do you say?" },
  { name: "Teamwork", scene: "Brainstorming Session", text: "The loudest person keeps killing everyone else's ideas. Run the room." },
  { name: "Authority", scene: "Challenging Authority", text: "Your boss's boss made a wrong call. Push back, diplomatically." },
  { name: "Influence", scene: "Influencing Group Decisions", text: "You have no formal authority, and you need the group to go your way." },
  { name: "Crisis", scene: "Damage Control", text: "A mistake was made, publicly. Own it without destroying confidence." },
  { name: "Personal brand", scene: "Elevator Pitch", text: "You step into the lift with the CEO. You have 90 seconds." },
  { name: "Debate", scene: "Formal Debate", text: "The motion is assigned, you defend it, and your opponent is prepared." },
  { name: "Across cultures", scene: "Cultural Misunderstanding", text: "Something was said. It landed badly. Context is everything." },
  { name: "Relationships", scene: "Apology Conversation", text: "You were wrong. A real apology is needed, not a defensive one." },
  { name: "New job", scene: "Owning an Early Mistake", text: "Ten days in, you sent a client the wrong prices. Tell your boss before the client does." },
  { name: "Mentoring", scene: "The Stuck Mentee", text: "They want you to decide for them. Don't." },
  { name: "Hiring", scene: "Interviewing a Candidate", text: "A polished CV with a gap nobody has mentioned." },
  { name: "Fundraising", scene: "The Major Donor", text: "She gave last year. Now you need ten times as much." },
  { name: "Money", scene: "Getting Paid Back", text: "He owes you money. He's just booked a holiday." },
  { name: "Partnerships", scene: "Splitting the Company", text: "You both think you deserve more than half." },
  { name: "Property", scene: "The Rent Increase", text: "Twenty percent more, and the boiler still doesn't work." },
  { name: "Media", scene: "Live Television", text: "Three minutes on air, and she won't let you finish." },
  { name: "Toasts", scene: "Wedding Toast", text: "A hundred guests, one microphone, and an uncle with opinions." },
  { name: "Open mic", scene: "First Five Minutes", text: "Your first set. Table three has been drinking." },
  { name: "Hosting", scene: "The Speaker Is Late", text: "Ten minutes to fill, no speaker, a full house." },
  { name: "Courtroom", scene: "Cross-Examination", text: "He's lying, politely. Catch him with his own words." },
  { name: "Community", scene: "Speaking to the Council", text: "Three minutes to save the library." },
  { name: "Campaigns", scene: "On the Doorstep", text: "You have until the kettle boils." },
  { name: "Diplomacy", scene: "The Mediator", text: "Both sides walked out yesterday. Both came back." },
  { name: "Officials", scene: "Visa Interview", text: "Four minutes, a thick folder, and an officer who has heard it all." },
  { name: "Emergencies", scene: "Clearing the Building", text: "The alarm is real. They think it's a drill." },
  { name: "Academic", scene: "Thesis Defense", text: "Four years of work and one examiner who read the footnotes." },
  { name: "Admissions", scene: "Scholarship Panel", text: "Everyone here has top grades. What else do you have?" },
  { name: "School", scene: "The Restless Class", text: "Last lesson on Friday. Win them back." },
  { name: "Clinicians", scene: "Breaking Hard News", text: "He'll remember how you said it." },
  { name: "Patients", scene: "Being Taken Seriously", text: "“It's probably stress.” You don't think it is." },
  { name: "Family", scene: "Telling Your Parents", text: "You're leaving the safe career. They paid for the degree." },
  { name: "Dating", scene: "The Job Abroad", text: "You got the job. It's four thousand miles away." },
  { name: "Boundaries", scene: "The Friend Who Always Asks", text: "Another lift, another loan, another weekend." },
  { name: "Travel", scene: "The Cancelled Flight", text: "Two hundred people want what you want. Be the one she helps." },
  { name: "Calls", scene: "Presenting to a Silent Screen", text: "Twelve black squares. No faces, no laughs." },
  { name: "Tech teams", scene: "The Post-Mortem", text: "Four hours down. Find the cause, not the culprit." },
  { name: "Speaking up", scene: "Questioning Your Pay", text: "Same job, same years. He earns more." },
  { name: "Leaving", scene: "Handing in Your Notice", text: "You've rehearsed it in the shower for a week." },
  { name: "Freelancing", scene: "Quoting Your Price", text: "Say the number. Then stop talking." },
  { name: "Storytelling", scene: "A Story in One Minute", text: "Sixty seconds. Somebody wants something, and something's in the way." },
  { name: "On camera", scene: "Hook Them in Five Seconds", text: "They've already moved their thumb." },
  { name: "Everyday English", scene: "The Two-Minute Talk", text: "One card, one minute to think, two minutes to speak." },
  { name: "Parenting", scene: "The Teenager's Closed Door", text: "One-word answers since September." },
  { name: "Shops and services", scene: "Cancelling a Subscription", text: "He's been trained to keep you." },
  { name: "Sport", scene: "Half-Time, Losing", text: "Two down. Fifteen minutes. What do you change?" },
  { name: "Faith", scene: "Your First Sermon", text: "They've known you since you were six." },
];

/** The ten Observatory labs, each shown at work on PASSAGE. */
export const LABS = [
  { name: "Observe", trains: "Observation", does: "Asks about what is easy to miss: hidden assumptions, missing evidence, what goes unsaid.", ask: "The speaker says there are plenty of ideas. What evidence do they give?" },
  { name: "Reflect", trains: "Reflection depth", does: "Five levels, from first reaction to how you'll use it. Each answer unlocks the next.", ask: "When did you last lack the nerve rather than the idea?" },
  { name: "Socratic", trains: "Critical thinking", does: "Takes a claim and questions it until you can defend it, or change it.", ask: "Is choosing today always better than choosing well? What would make waiting the braver option?" },
  { name: "Concept", trains: "Concept mastery", does: "Maps the ideas in a source, with meanings, examples and how they connect.", ask: "Decision debt: what a team pays for every choice it puts off. Where have you seen it?" },
  { name: "Connect", trains: "Connection ability", does: "Links what you're studying to other fields and to your own life.", ask: "A chess player with too little time still has to move. What does that share with this team?" },
  { name: "Challenge", trains: "Applied judgment", does: "Puts you in a realistic situation, at the difficulty you choose, and scores your answer.", ask: "Your team has argued about two designs for a month. You have one minute. What do you say?" },
  { name: "Rebuild", trains: "Retention", does: "Hides the source. You explain it from memory, and see what you kept, missed or bent.", ask: "Without looking back, what does the speaker say the team is short of, and why?" },
  { name: "Debate", trains: "Mental flexibility", does: "Has you defend a position, then argues the other side.", ask: "Defend this: a fast wrong decision does less harm than a slow right one." },
  { name: "Create", trains: "Creation", does: "Turns learning into a framework, an analogy, a story or a mental model of your own.", ask: "Write an analogy for a team with too many ideas and no decision." },
  { name: "Wisdom", trains: "Wisdom", does: "Refines a raw insight into one lasting principle, with a question to answer 90 days later.", ask: "What is the one sentence you want to keep from this?" },
];

export const SHELVES = [
  { group: "Personal and life", names: ["Faith", "Personal growth", "Relationships", "Family", "Parenting", "Mental health", "Identity", "Grief and resilience"] },
  { group: "Career", names: ["Career", "Leadership", "Entrepreneurship", "Finance and business"] },
  { group: "Education", names: ["Education", "Youth and mentoring", "Community"] },
  { group: "Communication", names: ["Public speaking", "Storytelling", "Negotiation", "Conflict resolution", "Social communication"] },
];

export const MODELS = [
  { field: "Politics", names: ["Winston Churchill", "Barack Obama", "Nelson Mandela", "Margaret Thatcher", "Martin Luther King Jr.", "Ronald Reagan", "Lee Kuan Yew", "Angela Merkel"] },
  { field: "Business", names: ["Steve Jobs", "Elon Musk", "Jeff Bezos", "Indra Nooyi", "Satya Nadella", "Warren Buffett", "Sheryl Sandberg"] },
  { field: "Activism", names: ["Bryan Stevenson", "Malala Yousafzai", "Greta Thunberg", "Michelle Obama", "Desmond Tutu"] },
  { field: "Media", names: ["Oprah Winfrey", "Trevor Noah", "David Attenborough", "Anderson Cooper", "Chimamanda Ngozi Adichie"] },
  { field: "Ideas", names: ["Jordan Peterson", "Simon Sinek", "Brené Brown", "Yuval Noah Harari", "Malcolm Gladwell"] },
];

/** Every part of the app, in the order the app's own menu lists them. */
export const FEATURES = [
  {
    group: "Practice",
    items: [
      { name: "Simulations", href: "/simulations", text: "100 one-to-one conversations, typed or spoken, with scores" },
      { name: "Arena", href: "/arena", text: "65 kinds of room, 761 scenarios, pitches with your slides, world news by country and industry, and a daily mix of new topics to learn" },
      { name: "Writers’ Room", href: "/writing", text: "480 writing briefs at 40 desks, with invented writers to learn from, a word bank, and notes on every draft" },
      { name: "Missions", href: "/missions", text: "Small tasks to try with real people" },
      { name: "Scenario Search", href: "/scenario", text: "Describe a situation, get a plan" },
    ],
  },
  {
    group: "Study",
    items: [
      { name: "Dissector", href: "/dissector", text: "Break any speech, page or recording into usable parts" },
      { name: "Observatory", href: "/observatory", text: "Study one source in depth, with ten labs" },
      { name: "Library", href: "/library", text: "Your videos, audio, books and articles on 20 shelves" },
      { name: "Models", href: "/models", text: "Communicators from 100 countries to learn from and practice with" },
    ],
  },
  {
    group: "Grow",
    items: [
      { name: "Dashboard", href: "/dashboard", text: "Your six scores, your streak and what to do next" },
      { name: "Prism", href: "/prism", text: "Answer a question, let 500 mental models try to change your mind, and drill them out loud" },
      { name: "Vault", href: "/vault", text: "Every pattern and phrase you've kept, ready to drill" },
      { name: "Goal Engine", href: "/goals", text: "Goals from today to this year, with a diagnosis" },
      { name: "Portfolio", href: "/portfolio", text: "Your progress as a record you can save as a PDF" },
    ],
  },
];

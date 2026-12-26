import type { EmotionState } from "@/components/practice/person";

// ─── 25 Arena Categories with Sub-scenarios ─────────────────────────────────

export type Difficulty = "beginner" | "intermediate" | "advanced" | "expert";
export type SceneType =
  | "boardroom" | "stage" | "office" | "conference" | "interview-room"
  | "casual" | "press-room" | "classroom" | "event-hall" | "outdoor"
  | "custom";

export type ParticipantRole =
  | "investor" | "interviewer" | "colleague" | "judge" | "audience"
  | "customer" | "opponent" | "moderator" | "executive" | "student"
  | "friend" | "journalist" | "panelist" | "coach";

export type Participant = {
  id: string;
  name: string;
  role: ParticipantRole;
  personality: string;
  initials: string;
  color: string;
  /** Set for characters the AI makes up. The others are cast by name. */
  voice?: "feminine" | "masculine";
};

export type SubScenario = {
  id: string;
  label: string;
  description: string;
  difficulty: Difficulty;
  duration: string;
  participants: Participant[];
  scene: SceneType;
  systemPromptHint: string;
};

export type ArenaCategory = {
  id: string;
  label: string;
  description: string;
  icon: string;
  color: string;
  bgColor: string;
  borderColor: string;
  subScenarios: SubScenario[];
};

// ─── Participant presets ───────────────────────────────────────────────────────

const makeP = (id: string, name: string, role: ParticipantRole, personality: string, initials: string, color: string): Participant =>
  ({ id, name, role, personality, initials, color });

// ─── 25 Arena Categories ──────────────────────────────────────────────────────

export const ARENA_CATEGORIES: ArenaCategory[] = [
  {
    id: "pitch",
    label: "Pitch Presentation",
    description: "Face investors and stakeholders. Win them over with story, data, and conviction.",
    icon: "🎤",
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/30",
    subScenarios: [
      {
        id: "pitch-startup",
        label: "Startup Pitch",
        description: "4-minute pitch to a room of demanding VCs. They've seen it all — surprise them.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "boardroom",
        systemPromptHint: "a high-pressure startup pitch to 4 venture capitalists with $10M at stake",
        participants: [
          makeP("p1", "Marcus Chen", "investor", "analytical, numbers-focused, skeptical", "MC", "#F97316"),
          makeP("p2", "Sarah Blake", "investor", "warm but sharp, pattern-matcher", "SB", "#3B82F6"),
          makeP("p3", "Raj Patel", "investor", "distracted, on phone, suddenly asks hard questions", "RP", "#8B5CF6"),
          makeP("p4", "Anna Voss", "investor", "encouraging but probes weaknesses", "AV", "#10B981"),
        ],
      },
      {
        id: "pitch-internal",
        label: "Internal Proposal",
        description: "Pitch a new initiative to your management team who control the budget.",
        difficulty: "intermediate",
        duration: "6–10 min",
        scene: "conference",
        systemPromptHint: "an internal proposal pitch to senior managers who are protective of budget",
        participants: [
          makeP("p1", "Director Kim", "executive", "pragmatic, ROI-focused", "DK", "#F97316"),
          makeP("p2", "VP Torres", "executive", "resistant to change", "VT", "#EF4444"),
          makeP("p3", "Team Lead Jo", "colleague", "supportive but quiet", "TJ", "#10B981"),
        ],
      },
      {
        id: "pitch-investor",
        label: "Investor Pitch",
        description: "Series A pitch. You've done the seed round — now they want 10x the scrutiny.",
        difficulty: "expert",
        duration: "10–15 min",
        scene: "boardroom",
        systemPromptHint: "a Series A investor pitch where every assumption will be challenged ruthlessly",
        participants: [
          makeP("p1", "James Frost", "investor", "legendary VC, intimidating presence", "JF", "#F59E0B"),
          makeP("p2", "Lena Wu", "investor", "former founder, empathetic but tough", "LW", "#8B5CF6"),
          makeP("p3", "David Park", "investor", "legal mind, looks for red flags", "DP", "#3B82F6"),
        ],
      },
      {
        id: "pitch-demo",
        label: "Product Demo",
        description: "Live demo to a potential client. Every click matters.",
        difficulty: "intermediate",
        duration: "6–8 min",
        scene: "office",
        systemPromptHint: "a live product demo to a client who is evaluating 3 competing solutions",
        participants: [
          makeP("p1", "CTO Morgan", "customer", "technical, asks edge-case questions", "CM", "#3B82F6"),
          makeP("p2", "Procurement Lee", "customer", "cost-focused, skeptical of promises", "PL", "#EF4444"),
        ],
      },
    ],
  },
  {
    id: "meeting",
    label: "Meeting Facilitation",
    description: "Run meetings that actually move things forward. Handle conflict, alignment, and decisions.",
    icon: "👥",
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
    subScenarios: [
      {
        id: "meeting-team",
        label: "Team Meeting",
        description: "Your team has diverging opinions on a critical project decision.",
        difficulty: "intermediate",
        duration: "6–10 min",
        scene: "conference",
        systemPromptHint: "a team meeting where two engineers disagree loudly on technical approach",
        participants: [
          makeP("p1", "Alex Dev", "colleague", "opinionated, digs in", "AD", "#3B82F6"),
          makeP("p2", "Sam PM", "colleague", "wants consensus quickly", "SP", "#10B981"),
          makeP("p3", "Jordan Design", "colleague", "quiet but eye-rolling", "JD", "#8B5CF6"),
          makeP("p4", "Casey QA", "colleague", "raises concerns nobody wants to hear", "CQ", "#F97316"),
        ],
      },
      {
        id: "meeting-crossfunc",
        label: "Cross-Functional Meeting",
        description: "Sales, Engineering, and Marketing all want different things. You're the referee.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "conference",
        systemPromptHint: "a cross-functional meeting with sales promising things engineering can't build",
        participants: [
          makeP("p1", "Sales Dir Maya", "colleague", "overpromises, defensive", "SD", "#F97316"),
          makeP("p2", "Eng Lead Tom", "colleague", "frustrated, technical, blunt", "EL", "#3B82F6"),
          makeP("p3", "Marketing Li", "colleague", "wants attention and budget", "ML", "#EC4899"),
        ],
      },
      {
        id: "meeting-crisis",
        label: "Crisis Meeting",
        description: "A production incident is live. Teams are panicking. You must lead.",
        difficulty: "expert",
        duration: "6–9 min",
        scene: "office",
        systemPromptHint: "an emergency meeting where the system is down and everyone is blaming each other",
        participants: [
          makeP("p1", "CTO Rivera", "executive", "calm outside, furious inside", "CR", "#EF4444"),
          makeP("p2", "DevOps Kim", "colleague", "panicking, overwhelmed", "DK", "#F97316"),
          makeP("p3", "Support Head", "colleague", "customer-facing, escalating urgency", "SH", "#8B5CF6"),
        ],
      },
      {
        id: "meeting-strategy",
        label: "Strategy Meeting",
        description: "Quarterly strategy alignment. Conflicting priorities, limited resources.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "boardroom",
        systemPromptHint: "a strategy alignment meeting where departments have incompatible Q3 priorities",
        participants: [
          makeP("p1", "CEO Hart", "executive", "big vision, impatient with details", "CH", "#F59E0B"),
          makeP("p2", "CFO Singh", "executive", "budget-focused, conservative", "CS", "#3B82F6"),
          makeP("p3", "VP Product", "executive", "ambitious, dislikes constraints", "VP", "#10B981"),
        ],
      },
    ],
  },
  {
    id: "interview",
    label: "Interview Performance",
    description: "Land the role. Handle behavioral questions, technical depth, and panel pressure.",
    icon: "💼",
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/30",
    subScenarios: [
      {
        id: "interview-behavioral",
        label: "Behavioral Interview",
        description: "STAR format under pressure. They're probing your judgment and self-awareness.",
        difficulty: "intermediate",
        duration: "6–10 min",
        scene: "interview-room",
        systemPromptHint: "a behavioral interview using STAR method, probing leadership failures and conflict resolution",
        participants: [
          makeP("p1", "HR Director Liz", "interviewer", "empathetic but probing", "HL", "#8B5CF6"),
          makeP("p2", "Hiring Mgr Dan", "interviewer", "reads between the lines", "HD", "#3B82F6"),
        ],
      },
      {
        id: "interview-technical",
        label: "Technical Interview",
        description: "Explain complex decisions without jargon. Make them trust your technical judgment.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "interview-room",
        systemPromptHint: "a technical interview where they test system design decisions and technical communication",
        participants: [
          makeP("p1", "Principal Eng", "interviewer", "expert, asks follow-ups relentlessly", "PE", "#6366F1"),
          makeP("p2", "Staff Eng Sam", "interviewer", "quiet, watches for confidence under pressure", "SE", "#10B981"),
        ],
      },
      {
        id: "interview-panel",
        label: "Panel Interview",
        description: "Five people. Five agendas. Every answer is heard differently.",
        difficulty: "expert",
        duration: "10–15 min",
        scene: "boardroom",
        systemPromptHint: "a panel interview with 5 interviewers each representing a different department with conflicting priorities",
        participants: [
          makeP("p1", "CHRO Park", "interviewer", "culture fit focus", "CP", "#EC4899"),
          makeP("p2", "VP Eng", "interviewer", "technical rigor", "VE", "#3B82F6"),
          makeP("p3", "Sales Dir", "interviewer", "commercial thinking", "SD", "#F97316"),
          makeP("p4", "Finance VP", "interviewer", "ROI mindset", "FV", "#10B981"),
          makeP("p5", "Future Peer", "interviewer", "team fit, looking for red flags", "FP", "#8B5CF6"),
        ],
      },
      {
        id: "interview-executive",
        label: "Executive Interview",
        description: "Final round with the CEO. Vision, leadership philosophy, and big-picture thinking.",
        difficulty: "expert",
        duration: "10–15 min",
        scene: "office",
        systemPromptHint: "a final executive interview with a CEO who tests leadership vision and strategic thinking",
        participants: [
          makeP("p1", "CEO Alexandra", "executive", "visionary, tests big-picture thinking", "CA", "#F59E0B"),
          makeP("p2", "Board Member", "executive", "governance focus, brief but pointed", "BM", "#6366F1"),
        ],
      },
    ],
  },
  {
    id: "negotiation",
    label: "Negotiation",
    description: "Protect your interests. Find the zone of agreement. Don't leave value on the table.",
    icon: "🤝",
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-yellow-500/30",
    subScenarios: [
      {
        id: "neg-salary",
        label: "Salary Negotiation",
        description: "You have a competing offer. They want you but won't budge easily.",
        difficulty: "intermediate",
        duration: "5–8 min",
        scene: "office",
        systemPromptHint: "a salary negotiation where you have a competing offer 20% higher and need to close",
        participants: [
          makeP("p1", "HR Manager Jo", "colleague", "friendly but has firm budget constraints", "HJ", "#10B981"),
          makeP("p2", "Hiring Mgr", "executive", "wants to close but watches budget", "HM", "#3B82F6"),
        ],
      },
      {
        id: "neg-client",
        label: "Client Negotiation",
        description: "A major client wants 30% off. You have margin to protect and a relationship to keep.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "conference",
        systemPromptHint: "a client negotiation where they demand 30% discount threatening to go to competitor",
        participants: [
          makeP("p1", "Client CPO", "customer", "aggressive opener, then flexible", "CC", "#EF4444"),
          makeP("p2", "Procurement", "customer", "tactical, anchors hard", "PC", "#F97316"),
        ],
      },
      {
        id: "neg-vendor",
        label: "Vendor Negotiation",
        description: "Your key vendor is raising prices 25%. You need them, but they need you too.",
        difficulty: "intermediate",
        duration: "6–9 min",
        scene: "conference",
        systemPromptHint: "a vendor negotiation where they're raising prices 25% citing supply chain issues",
        participants: [
          makeP("p1", "Vendor Rep Kim", "opponent", "likeable but firm on margin", "VK", "#8B5CF6"),
          makeP("p2", "Account Dir", "opponent", "relationship-oriented but not authorized to cut deep", "AD", "#3B82F6"),
        ],
      },
      {
        id: "neg-deadline",
        label: "Deadline Negotiation",
        description: "You need 3 more weeks. They want delivery now. Internal politics are involved.",
        difficulty: "intermediate",
        duration: "5–8 min",
        scene: "office",
        systemPromptHint: "a deadline negotiation where the stakeholder has publicly committed to board on original date",
        participants: [
          makeP("p1", "VP Delivery", "executive", "under pressure from board, not flexible at first", "VD", "#EF4444"),
          makeP("p2", "Project Sponsor", "executive", "open to tradeoffs if logic is clear", "PS", "#10B981"),
        ],
      },
    ],
  },
  {
    id: "conflict",
    label: "Conflict Resolution",
    description: "Navigate tension without escalating. Hear all sides. Reach resolution.",
    icon: "🔥",
    color: "text-red-400",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-500/30",
    subScenarios: [
      {
        id: "conflict-workplace",
        label: "Workplace Conflict",
        description: "A colleague has been taking credit for your work in front of leadership.",
        difficulty: "intermediate",
        duration: "5–8 min",
        scene: "office",
        systemPromptHint: "a direct confrontation with a colleague who has been credit-grabbing your work",
        participants: [
          makeP("p1", "Colleague Alex", "colleague", "defensive, deflects, then opens up", "CA", "#EF4444"),
        ],
      },
      {
        id: "conflict-team",
        label: "Team Disagreement",
        description: "Two team members have escalated their disagreement to you. Both are right. Both are wrong.",
        difficulty: "advanced",
        duration: "6–10 min",
        scene: "conference",
        systemPromptHint: "mediating a heated disagreement between two high performers who both believe they're right",
        participants: [
          makeP("p1", "Dev A Riley", "colleague", "passionate, technical, feels disrespected", "DR", "#3B82F6"),
          makeP("p2", "PM B Taylor", "colleague", "process-focused, feels overridden", "PT", "#F97316"),
        ],
      },
      {
        id: "conflict-manager",
        label: "Manager Conflict",
        description: "Your manager has unfairly assessed your performance. You must address it directly.",
        difficulty: "advanced",
        duration: "6–8 min",
        scene: "office",
        systemPromptHint: "a direct conversation with your manager who gave an unfair performance review",
        participants: [
          makeP("p1", "Manager Quinn", "executive", "defensive at first, guarded, slowly listens", "MQ", "#8B5CF6"),
        ],
      },
      {
        id: "conflict-peer",
        label: "Peer Conflict",
        description: "A peer is undermining your project in cross-team meetings. Time to address it.",
        difficulty: "intermediate",
        duration: "5–7 min",
        scene: "casual",
        systemPromptHint: "a peer conflict where they've been subtle but systematic in undermining your credibility",
        participants: [
          makeP("p1", "Peer Jordan", "colleague", "smart, subtle, initially denies it", "PJ", "#EF4444"),
        ],
      },
    ],
  },
  {
    id: "leadership",
    label: "Leadership Communication",
    description: "Inspire, direct, and develop your team through communication that lands.",
    icon: "⚡",
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/30",
    subScenarios: [
      {
        id: "lead-vision",
        label: "Vision Communication",
        description: "Rally your team around a new direction. Skeptics in the room.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "stage",
        systemPromptHint: "communicating a major strategic pivot to a skeptical, change-fatigued team",
        participants: [
          makeP("p1", "Skeptic Morgan", "colleague", "burned by last pivot, vocal doubter", "SM", "#EF4444"),
          makeP("p2", "Eager Arya", "colleague", "enthusiastic early adopter", "EA", "#10B981"),
          makeP("p3", "Middle-Ground Pat", "colleague", "wait-and-see attitude", "MP", "#6366F1"),
          makeP("p4", "Silent Sam", "colleague", "watches, rarely speaks, influential", "SS", "#8B5CF6"),
        ],
      },
      {
        id: "lead-change",
        label: "Change Announcement",
        description: "You're announcing a major org restructure. People will lose roles and teams.",
        difficulty: "expert",
        duration: "8–12 min",
        scene: "stage",
        systemPromptHint: "announcing a difficult org restructure that will eliminate 2 teams and change reporting lines",
        participants: [
          makeP("p1", "Affected Mgr", "colleague", "visibly upset, barely holding it together", "AM", "#EF4444"),
          makeP("p2", "Team Member", "colleague", "anxious, asks direct questions", "TM", "#F97316"),
          makeP("p3", "HR Business Partner", "colleague", "watching your every word", "HP", "#8B5CF6"),
        ],
      },
      {
        id: "lead-motivation",
        label: "Team Motivation",
        description: "Team morale is at rock bottom after a failed launch. Re-ignite them.",
        difficulty: "intermediate",
        duration: "6–10 min",
        scene: "conference",
        systemPromptHint: "a team motivation talk after a failed product launch with visible low morale",
        participants: [
          makeP("p1", "Disillusioned Dev", "colleague", "cynical, trust broken", "DD", "#6366F1"),
          makeP("p2", "Quiet Designer", "colleague", "disengaged, looking at phone", "QD", "#8B5CF6"),
          makeP("p3", "Still-Hopeful PM", "colleague", "open, wants to believe", "HP", "#10B981"),
        ],
      },
      {
        id: "lead-review",
        label: "Performance Review",
        description: "Deliver a difficult performance review to a high-ego but underperforming employee.",
        difficulty: "advanced",
        duration: "6–9 min",
        scene: "office",
        systemPromptHint: "a performance review conversation where the employee has an inflated self-assessment",
        participants: [
          makeP("p1", "Employee Chris", "colleague", "confident, disagrees with feedback, gets defensive", "EC", "#EF4444"),
        ],
      },
    ],
  },
  {
    id: "speaking",
    label: "Public Speaking",
    description: "Command the stage. Hold attention. Make every word land.",
    icon: "🎯",
    color: "text-pink-400",
    bgColor: "bg-pink-500/10",
    borderColor: "border-pink-500/30",
    subScenarios: [
      {
        id: "speak-conference",
        label: "Conference Talk",
        description: "600 people. 20 minutes. You go after the most exciting speaker of the day.",
        difficulty: "advanced",
        duration: "10–15 min",
        scene: "stage",
        systemPromptHint: "a conference talk to 600 people after an exciting speaker who raised the bar",
        participants: [
          makeP("p1", "Front-Row Expert", "audience", "arms crossed, judging every claim", "FE", "#6366F1"),
          makeP("p2", "Engaged Student", "audience", "taking notes, genuinely curious", "ES", "#10B981"),
          makeP("p3", "Distracted Exec", "audience", "checks watch, needs a reason to stay", "DE", "#F97316"),
        ],
      },
      {
        id: "speak-keynote",
        label: "Keynote Speech",
        description: "Opening keynote. Set the tone for the entire event. No pressure.",
        difficulty: "expert",
        duration: "12–18 min",
        scene: "stage",
        systemPromptHint: "an opening keynote that must inspire 2000 attendees and set the conference's emotional tone",
        participants: [
          makeP("p1", "Event Organiser", "judge", "has massive expectations, stressed", "EO", "#EC4899"),
          makeP("p2", "Live Audience A", "audience", "expecting to be wowed", "LA", "#3B82F6"),
          makeP("p3", "Press Reporter", "journalist", "taking notes for coverage", "PR", "#F97316"),
        ],
      },
      {
        id: "speak-workshop",
        label: "Workshop Facilitation",
        description: "Hands-on workshop for 30 practitioners. Keep energy high, handle the heckler.",
        difficulty: "intermediate",
        duration: "8–12 min",
        scene: "classroom",
        systemPromptHint: "a workshop where participants have mixed levels and one person keeps derailing the agenda",
        participants: [
          makeP("p1", "Heckler Pat", "audience", "challenges every statement, not malicious, just opinionated", "HP", "#EF4444"),
          makeP("p2", "Confused Newbie", "student", "doesn't understand basic concepts, afraid to ask", "CN", "#3B82F6"),
          makeP("p3", "Advanced Pro", "audience", "bored if pace is too slow", "AP", "#10B981"),
        ],
      },
      {
        id: "speak-townhall",
        label: "Townhall Presentation",
        description: "All-hands. Rumours are flying. People want honest answers.",
        difficulty: "advanced",
        duration: "8–12 min",
        scene: "stage",
        systemPromptHint: "an all-hands townhall where employees have heard layoff rumours and want direct answers",
        participants: [
          makeP("p1", "Worried Employee", "colleague", "direct question about job security", "WE", "#EF4444"),
          makeP("p2", "Senior Staff", "colleague", "has heard the rumours, reads between lines", "SS", "#8B5CF6"),
          makeP("p3", "New Hire", "colleague", "nervous, wants reassurance", "NH", "#10B981"),
        ],
      },
    ],
  },
  {
    id: "networking",
    label: "Networking",
    description: "Make meaningful connections. Turn awkward into memorable.",
    icon: "🌐",
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/10",
    borderColor: "border-cyan-500/30",
    subScenarios: [
      { id: "net-event", label: "Networking Event", description: "A room of strangers and 45 minutes to make 3 real connections.", difficulty: "intermediate", duration: "5–8 min", scene: "event-hall", systemPromptHint: "a professional networking event where you must make authentic connections with strangers", participants: [makeP("p1", "Founder Dana", "friend", "friendly but guarded, tests for authenticity", "FD", "#10B981"), makeP("p2", "Recruiter Alex", "colleague", "fast-talking, used to surface conversations", "RA", "#3B82F6")] },
      { id: "net-cold", label: "Cold Introduction", description: "You're meeting the person whose work you admire. You have 90 seconds.", difficulty: "intermediate", duration: "3–5 min", scene: "event-hall", systemPromptHint: "a cold introduction to a prominent person who is politely trying to exit the conversation", participants: [makeP("p1", "Prominent Speaker", "judge", "polite, slightly disengaged, warming up slowly", "PS", "#F59E0B")] },
      { id: "net-followup", label: "Follow-Up Conversation", description: "You met briefly at a conference. Now you need to deepen it.", difficulty: "beginner", duration: "4–6 min", scene: "casual", systemPromptHint: "a follow-up coffee chat to deepen a connection made at a conference", participants: [makeP("p1", "New Contact Sam", "friend", "slightly forgets context, open to rebuilding", "NC", "#8B5CF6")] },
      { id: "net-social", label: "Social Mixer", description: "Mixed professional/social event. Switching registers is the challenge.", difficulty: "beginner", duration: "4–6 min", scene: "event-hall", systemPromptHint: "a social mixer where professional and personal conversation must blend naturally", participants: [makeP("p1", "Witty Guest", "friend", "fun, tests banter and social intelligence", "WG", "#EC4899"), makeP("p2", "Serious Contact", "colleague", "prefers professional talk", "SC", "#3B82F6")] },
    ],
  },
  {
    id: "sales",
    label: "Sales & Persuasion",
    description: "Handle objections, build trust, and close — without being pushy.",
    icon: "💡",
    color: "text-green-400",
    bgColor: "bg-green-500/10",
    borderColor: "border-green-500/30",
    subScenarios: [
      { id: "sales-pitch", label: "Sales Pitch", description: "You have 15 minutes with a decision-maker who can say yes today.", difficulty: "advanced", duration: "6–10 min", scene: "office", systemPromptHint: "a sales pitch to a skeptical decision-maker who has 15 minutes and is evaluating 3 competitors", participants: [makeP("p1", "Decision Maker", "customer", "direct, no-nonsense, busy", "DM", "#10B981"), makeP("p2", "Technical Eval", "customer", "probes under the hood", "TE", "#3B82F6")] },
      { id: "sales-objection", label: "Objection Handling", description: "Every objection is on the table. Price, trust, timing — handle them all.", difficulty: "advanced", duration: "6–10 min", scene: "office", systemPromptHint: "a sales call where a client raises price, trust, timing and competitor comparison objections", participants: [makeP("p1", "Objecting Client", "customer", "systematic objector, tests every angle", "OC", "#EF4444")] },
      { id: "sales-product", label: "Product Persuasion", description: "Getting internal buy-in for a tool nobody asked for but everyone needs.", difficulty: "intermediate", duration: "5–8 min", scene: "conference", systemPromptHint: "internal persuasion for a new tool adoption where people are used to the old way", participants: [makeP("p1", "Status Quo Defender", "colleague", "comfortable with current tools, resistant", "SQ", "#EF4444"), makeP("p2", "Open Adopter", "colleague", "curious but needs convincing on details", "OA", "#10B981")] },
      { id: "sales-close", label: "Closing a Deal", description: "You're at the finish line. One objection stands between you and the signed contract.", difficulty: "expert", duration: "5–8 min", scene: "office", systemPromptHint: "closing a deal where the prospect is 90% convinced but one final concern is blocking signature", participants: [makeP("p1", "Prospect Dana", "customer", "almost there, needs final reassurance and urgency", "PD", "#F59E0B")] },
    ],
  },
  {
    id: "customer",
    label: "Customer Interaction",
    description: "Retain, delight, and de-escalate. Every customer is a test of composure.",
    icon: "🎧",
    color: "text-teal-400",
    bgColor: "bg-teal-500/10",
    borderColor: "border-teal-500/30",
    subScenarios: [
      { id: "cust-support", label: "Support Conversation", description: "Angry customer, broken product, and a 5-star review on the line.", difficulty: "intermediate", duration: "5–8 min", scene: "office", systemPromptHint: "an angry customer support call where the product failed during a critical moment for the customer", participants: [makeP("p1", "Frustrated Customer", "customer", "venting, wants to be heard before solutions", "FC", "#EF4444")] },
      { id: "cust-complaint", label: "Complaint Handling", description: "VIP customer with a formal complaint. Legal is watching.", difficulty: "advanced", duration: "6–9 min", scene: "office", systemPromptHint: "a VIP customer formal complaint call where the situation has legal implications", participants: [makeP("p1", "VIP Client", "customer", "composed but firm, weighing legal options", "VC", "#8B5CF6")] },
      { id: "cust-upsell", label: "Upselling", description: "Monthly check-in that could expand to a 3x account — if you play it right.", difficulty: "intermediate", duration: "5–7 min", scene: "office", systemPromptHint: "a customer success call where upselling must feel like value, not a push", participants: [makeP("p1", "Happy Customer", "customer", "satisfied, open but budget-conscious", "HC", "#10B981")] },
      { id: "cust-retention", label: "Retention Conversation", description: "Customer is cancelling. You have one call to change their mind.", difficulty: "advanced", duration: "6–9 min", scene: "office", systemPromptHint: "a churn-prevention call where the customer has already explored alternatives", participants: [makeP("p1", "Churning Client", "customer", "decided but polite, needs a genuine reason to stay", "CC", "#EF4444")] },
    ],
  },
  {
    id: "casual",
    label: "Casual Conversation",
    description: "Master the art of natural connection — small talk, banter, storytelling.",
    icon: "☕",
    color: "text-amber-300",
    bgColor: "bg-amber-400/10",
    borderColor: "border-amber-400/30",
    subScenarios: [
      { id: "cas-smalltalk", label: "Small Talk", description: "New colleague, coffee machine, awkward silence. Go.", difficulty: "beginner", duration: "3–5 min", scene: "casual", systemPromptHint: "small talk with a new colleague at the coffee machine, topic transitions are the test", participants: [makeP("p1", "New Colleague", "friend", "pleasant but slightly reserved", "NC", "#10B981")] },
      { id: "cas-group", label: "Group Hangout", description: "A friend group you don't know well. Find your place without trying too hard.", difficulty: "intermediate", duration: "5–7 min", scene: "casual", systemPromptHint: "joining a group of friends where you don't know most people and inside jokes abound", participants: [makeP("p1", "Social Butterfly", "friend", "loud, inclusive but tests newcomers", "SB", "#EC4899"), makeP("p2", "Quiet Observer", "friend", "doesn't speak unless impressed", "QO", "#8B5CF6"), makeP("p3", "Your Contact", "friend", "tries to include you but gets pulled away", "YC", "#10B981")] },
      { id: "cas-story", label: "Storytelling", description: "Tell a story that actually makes people lean in. No pressure.", difficulty: "intermediate", duration: "4–6 min", scene: "casual", systemPromptHint: "casual storytelling in a social setting where you must capture and hold attention with a story", participants: [makeP("p1", "Story Lover", "friend", "engaged, asks for more detail at key moments", "SL", "#F59E0B"), makeP("p2", "Skeptic Friend", "friend", "dry sense of humor, easily bored", "SF", "#6366F1")] },
      { id: "cas-banter", label: "Banter", description: "Quick-witted back-and-forth. Don't be too try-hard, don't be too slow.", difficulty: "advanced", duration: "3–5 min", scene: "casual", systemPromptHint: "a rapid banter exchange where wit, timing, and not over-explaining are the challenge", participants: [makeP("p1", "Witty Friend", "friend", "fast, sharp, tests if you can keep up", "WF", "#EC4899")] },
    ],
  },
  {
    id: "pressure",
    label: "High-Stakes Pressure",
    description: "When the room is against you and every second counts.",
    icon: "🚨",
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-600/30",
    subScenarios: [
      { id: "pres-crisis", label: "Crisis Response", description: "Breaking news: your product caused harm. Face the room.", difficulty: "expert", duration: "8–12 min", scene: "press-room", systemPromptHint: "a crisis response where your product caused a data breach and press and staff demand answers", participants: [makeP("p1", "Journalist Maya", "journalist", "aggressive, won't accept PR speak", "JM", "#EF4444"), makeP("p2", "Concerned Staff", "colleague", "scared about job security", "CS", "#F97316")] },
      { id: "pres-media", label: "Media Questioning", description: "Live press conference. Every question is a trap.", difficulty: "expert", duration: "8–12 min", scene: "press-room", systemPromptHint: "a live press conference where journalists are probing a controversial business decision", participants: [makeP("p1", "Senior Reporter", "journalist", "prepared, has inside info", "SR", "#EF4444"), makeP("p2", "Blogger Critic", "journalist", "provokes for reaction", "BC", "#F97316"), makeP("p3", "Friendly Press", "journalist", "one ally in the room, uses it sparingly", "FP", "#10B981")] },
      { id: "pres-defense", label: "Public Defense", description: "Defending a controversial decision to an angry audience.", difficulty: "expert", duration: "8–12 min", scene: "stage", systemPromptHint: "defending a controversial company decision to a hostile audience who feel betrayed", participants: [makeP("p1", "Angry Stakeholder", "audience", "emotional, personal grievance", "AS", "#EF4444"), makeP("p2", "Measured Critic", "audience", "logical, wants facts not spin", "MC", "#8B5CF6")] },
      { id: "pres-rapid", label: "Rapid Response", description: "5 minutes' notice. An executive wants your project status. Now.", difficulty: "advanced", duration: "5–8 min", scene: "office", systemPromptHint: "a rapid unplanned status update to a senior executive who has concerns about your project", participants: [makeP("p1", "Senior VP", "executive", "impatient, used to crisp summaries, no time for details", "SV", "#EF4444")] },
    ],
  },
  {
    id: "presentation",
    label: "Presentation Delivery",
    description: "Slides, no slides, data, briefings — every format demands a different skill.",
    icon: "📊",
    color: "text-violet-400",
    bgColor: "bg-violet-500/10",
    borderColor: "border-violet-500/30",
    subScenarios: [
      { id: "pres-data", label: "Data Presentation", description: "Complex data, non-technical audience. Make it simple and compelling.", difficulty: "intermediate", duration: "6–10 min", scene: "conference", systemPromptHint: "presenting complex data analysis to a non-technical leadership team who make the budget decision", participants: [makeP("p1", "CEO Non-Tech", "executive", "big picture only, gets lost in numbers", "CN", "#F59E0B"), makeP("p2", "CFO Numbers", "executive", "probes accuracy and assumptions", "CF", "#3B82F6")] },
      { id: "pres-exec", label: "Executive Briefing", description: "10 minutes. C-suite. Get to the point or lose them.", difficulty: "advanced", duration: "5–8 min", scene: "boardroom", systemPromptHint: "a concise executive briefing where attention span is limited and every word must earn its place", participants: [makeP("p1", "COO Sharp", "executive", "fast processor, cuts to implications", "CO", "#8B5CF6"), makeP("p2", "CMO", "executive", "cares about customer impact and brand", "CM", "#EC4899")] },
      { id: "pres-update", label: "Project Update", description: "Monthly status update. Things are behind. Spin it without lying.", difficulty: "intermediate", duration: "5–8 min", scene: "conference", systemPromptHint: "a monthly project update where you are 3 weeks behind and must explain without losing credibility", participants: [makeP("p1", "Steering Committee", "executive", "expected green light, now seeing amber", "SC", "#F97316"), makeP("p2", "Worried Sponsor", "executive", "their name is on the project", "WS", "#EF4444")] },
      { id: "pres-noslide", label: "No-Slide Presentation", description: "Your slides crashed. You go live without them. This is your moment.", difficulty: "expert", duration: "6–9 min", scene: "stage", systemPromptHint: "presenting without slides after a technical failure to an audience expecting a polished presentation", participants: [makeP("p1", "Technical Host", "judge", "apologetic but watching how you handle it", "TH", "#10B981"), makeP("p2", "Restless Audience", "audience", "skeptical about whether to stay", "RA", "#F97316")] },
    ],
  },
  {
    id: "panel",
    label: "Panel Discussion",
    description: "Hold your own on stage — as panelist, moderator, or debate participant.",
    icon: "🎙️",
    color: "text-indigo-400",
    bgColor: "bg-indigo-500/10",
    borderColor: "border-indigo-500/30",
    subScenarios: [
      { id: "panel-list", label: "Panelist Role", description: "Share your perspective without rambling or being steamrolled.", difficulty: "advanced", duration: "8–12 min", scene: "stage", systemPromptHint: "a panel discussion where a dominant panelist keeps interrupting and moderator is weak", participants: [makeP("p1", "Dominant Panelist", "panelist", "loud, interrupts, takes all airtime", "DP", "#EF4444"), makeP("p2", "Moderator Drew", "moderator", "well-meaning but struggles to control", "MD", "#10B981"), makeP("p3", "Fellow Panelist", "panelist", "thoughtful, respectful", "FP", "#8B5CF6")] },
      { id: "panel-mod", label: "Moderator Role", description: "You run the panel. Keep order, draw out the best, manage time.", difficulty: "advanced", duration: "8–12 min", scene: "stage", systemPromptHint: "moderating a panel where panelists disagree sharply and audience questions are pointed", participants: [makeP("p1", "Opinionated Expert A", "panelist", "dominant, strong views", "OA", "#EF4444"), makeP("p2", "Contrasting Expert B", "panelist", "challenges A on every point", "OB", "#3B82F6"), makeP("p3", "Audience Member", "audience", "confrontational question", "AM", "#F97316")] },
      { id: "panel-qa", label: "Q&A Handling", description: "After your talk, the floor opens. Every question is a curveball.", difficulty: "intermediate", duration: "5–8 min", scene: "stage", systemPromptHint: "a post-talk Q&A where questions range from hostile to genuinely curious to off-topic", participants: [makeP("p1", "Hostile Questioner", "audience", "challenges your core premise", "HQ", "#EF4444"), makeP("p2", "Curious Practitioner", "audience", "wants deep practical guidance", "CP", "#10B981")] },
      { id: "panel-debate", label: "Debate Setting", description: "Formal debate. You defend a position you half-believe in.", difficulty: "expert", duration: "10–15 min", scene: "stage", systemPromptHint: "a structured formal debate where you must defend an assigned position against a skilled opponent", participants: [makeP("p1", "Skilled Opponent", "opponent", "prepared, uses logic and emotion effectively", "SO", "#EF4444"), makeP("p2", "Debate Judge", "judge", "evaluates reasoning and composure", "DJ", "#8B5CF6"), makeP("p3", "Audience Crowd", "audience", "reacts to strong and weak arguments", "AC", "#6366F1")] },
    ],
  },
  {
    id: "teaching",
    label: "Teaching & Explanation",
    description: "Make the complex simple. Know your audience. Don't lose anyone.",
    icon: "📚",
    color: "text-lime-400",
    bgColor: "bg-lime-500/10",
    borderColor: "border-lime-500/30",
    subScenarios: [
      { id: "teach-complex", label: "Explaining Complex Ideas", description: "Explain machine learning to a room of non-technical executives.", difficulty: "advanced", duration: "6–9 min", scene: "conference", systemPromptHint: "explaining a complex technical concept to executives who must make a budget decision based on understanding", participants: [makeP("p1", "Confused CFO", "executive", "nodding but not following, too proud to admit it", "CC", "#F97316"), makeP("p2", "Engaged CTO", "executive", "gets it, watching if others do", "EC", "#3B82F6")] },
      { id: "teach-tutor", label: "Tutoring Session", description: "One student, one gap in understanding. Don't give up on them.", difficulty: "beginner", duration: "5–7 min", scene: "classroom", systemPromptHint: "a tutoring session with a student who has tried to understand this concept multiple times and failed", participants: [makeP("p1", "Struggling Student", "student", "frustrated, embarrassed, needs different angle", "SS", "#8B5CF6")] },
      { id: "teach-workshop", label: "Workshop Teaching", description: "Teach a 2-hour workshop in 10 minutes of simulation. Every second counts.", difficulty: "intermediate", duration: "6–9 min", scene: "classroom", systemPromptHint: "facilitating a hands-on workshop where engagement varies wildly across participants", participants: [makeP("p1", "Fast Learner", "student", "done early, starts helping others (helpfully or not)", "FL", "#10B981"), makeP("p2", "Slow Starter", "student", "behind, getting anxious, needs encouragement", "SS", "#F97316"), makeP("p3", "Know-It-All", "student", "challenges your framing at every step", "KA", "#EF4444")] },
      { id: "teach-simplify", label: "Simplifying Concepts", description: "Explain your company to a curious 10-year-old. (It's harder than it sounds.)", difficulty: "beginner", duration: "3–5 min", scene: "casual", systemPromptHint: "explaining your startup or complex work concept to a curious child using only simple words", participants: [makeP("p1", "Curious Kid", "student", "asks 'but why?' endlessly, doesn't accept jargon", "CK", "#10B981")] },
    ],
  },
  {
    id: "feedback",
    label: "Feedback & Performance",
    description: "Give it. Receive it. Handle the emotional charge of both.",
    icon: "📋",
    color: "text-rose-400",
    bgColor: "bg-rose-500/10",
    borderColor: "border-rose-500/30",
    subScenarios: [
      { id: "feed-give", label: "Giving Feedback", description: "Critical feedback to a high-performer who doesn't take it well.", difficulty: "advanced", duration: "5–8 min", scene: "office", systemPromptHint: "delivering critical developmental feedback to a top performer who has never received negative feedback", participants: [makeP("p1", "High Performer Alex", "colleague", "defensive, surprised, needs a minute to hear it", "HP", "#EF4444")] },
      { id: "feed-receive", label: "Receiving Criticism", description: "Your manager gives harsh feedback publicly. How you respond defines you.", difficulty: "intermediate", duration: "4–6 min", scene: "conference", systemPromptHint: "receiving unexpectedly harsh public criticism from your manager in front of peers", participants: [makeP("p1", "Critical Manager", "executive", "doesn't soften, watches how you handle it", "CM", "#8B5CF6"), makeP("p2", "Watching Peer", "colleague", "awkward, observing reaction", "WP", "#6366F1")] },
      { id: "feed-review", label: "Performance Review", description: "360 feedback says you have blind spots. The conversation is now.", difficulty: "advanced", duration: "6–9 min", scene: "office", systemPromptHint: "a performance review conversation based on 360 feedback revealing unexpected blind spots", participants: [makeP("p1", "HR Partner", "coach", "trained to hold space, probes gently", "HP", "#10B981"), makeP("p2", "Direct Manager", "executive", "has the data, wants action plan", "DM", "#3B82F6")] },
      { id: "feed-difficult", label: "Difficult Feedback", description: "Telling someone their idea — which they love — is not going to work.", difficulty: "advanced", duration: "5–7 min", scene: "office", systemPromptHint: "telling a passionate team member their pet project idea won't be pursued", participants: [makeP("p1", "Passionate Idea Owner", "colleague", "invested months in this, emotionally attached", "PO", "#EF4444")] },
    ],
  },
  {
    id: "collaboration",
    label: "Team Collaboration",
    description: "Build alignment, not consensus. Ideas into action.",
    icon: "🧩",
    color: "text-sky-400",
    bgColor: "bg-sky-500/10",
    borderColor: "border-sky-500/30",
    subScenarios: [
      { id: "collab-brainstorm", label: "Brainstorming Session", description: "Facilitate a brainstorm where the loudest person kills everyone else's ideas.", difficulty: "intermediate", duration: "6–9 min", scene: "conference", systemPromptHint: "facilitating a brainstorm with a dominant voice and quieter participants who have better ideas", participants: [makeP("p1", "Loud Ideator", "colleague", "full of ideas, bulldozes others", "LI", "#EF4444"), makeP("p2", "Quiet Thinker", "colleague", "has the best idea, won't say it without encouragement", "QT", "#3B82F6"), makeP("p3", "Pragmatic One", "colleague", "shoots down everything as 'not realistic'", "PO", "#F97316")] },
      { id: "collab-pitch", label: "Idea Pitching", description: "Your idea versus three others. Convince the team without it becoming a competition.", difficulty: "intermediate", duration: "5–8 min", scene: "conference", systemPromptHint: "pitching your idea to a team where 3 people have competing ideas and consensus is needed", participants: [makeP("p1", "Competing Pitcher", "colleague", "confident their idea is better", "CP", "#EF4444"), makeP("p2", "Undecided Member", "colleague", "genuinely open, influenced by logic and emotion equally", "UM", "#10B981")] },
      { id: "collab-align", label: "Alignment Discussion", description: "Three teams. Three interpretations of the same goal. One meeting to align them.", difficulty: "advanced", duration: "8–12 min", scene: "conference", systemPromptHint: "an alignment discussion where three teams have fundamentally different understandings of the project goal", participants: [makeP("p1", "Team A Lead", "colleague", "certain their understanding is correct", "TA", "#3B82F6"), makeP("p2", "Team B Lead", "colleague", "same confidence, different interpretation", "TB", "#F97316"), makeP("p3", "Team C Lead", "colleague", "confused, wants clarity not politics", "TC", "#8B5CF6")] },
      { id: "collab-decision", label: "Decision-Making", description: "Final decision needed. No consensus. You must call it.", difficulty: "advanced", duration: "6–9 min", scene: "conference", systemPromptHint: "a decision-making meeting where the team is split 50/50 and you must make the call and own it", participants: [makeP("p1", "Option A Advocate", "colleague", "strong logic, emotionally invested", "AA", "#3B82F6"), makeP("p2", "Option B Advocate", "colleague", "equally strong case, frustrated", "AB", "#EF4444"), makeP("p3", "Neutral Observer", "colleague", "accepts whatever, just needs clarity to execute", "NO", "#10B981")] },
    ],
  },
  {
    id: "authority",
    label: "Authority Communication",
    description: "Speak truth to power. Present upward. Challenge leadership with confidence.",
    icon: "🏛️",
    color: "text-slate-400",
    bgColor: "bg-slate-500/10",
    borderColor: "border-slate-500/30",
    subScenarios: [
      { id: "auth-exec", label: "Speaking to Executives", description: "You have 5 minutes with the CEO. Make it count.", difficulty: "advanced", duration: "4–6 min", scene: "office", systemPromptHint: "a brief unplanned corridor conversation with the CEO where you must communicate your project's value quickly", participants: [makeP("p1", "CEO Blake", "executive", "fast, strategic, no patience for rambling", "CB", "#F59E0B")] },
      { id: "auth-report", label: "Reporting to Leadership", description: "Monthly board report. One board member keeps misunderstanding your team's work.", difficulty: "intermediate", duration: "6–9 min", scene: "boardroom", systemPromptHint: "reporting to a board where one member consistently misunderstands and mischaracterises your team's work", participants: [makeP("p1", "Board Member", "executive", "influential but has wrong mental model", "BM", "#8B5CF6"), makeP("p2", "Supportive Chair", "executive", "on your side but can't speak for you", "SC", "#10B981")] },
      { id: "auth-challenge", label: "Challenging Authority", description: "Your skip-level made a wrong call. You need to push back — diplomatically.", difficulty: "expert", duration: "6–9 min", scene: "office", systemPromptHint: "challenging a skip-level executive's decision that will harm your team without damaging the relationship", participants: [makeP("p1", "Skip-Level VP", "executive", "confident in their decision, open to logic if framed right", "SV", "#EF4444")] },
      { id: "auth-upward", label: "Presenting Upward", description: "C-suite audience. Technical subject. Make them understand why it matters.", difficulty: "advanced", duration: "6–9 min", scene: "boardroom", systemPromptHint: "presenting a technical recommendation to C-suite who need business framing not technical jargon", participants: [makeP("p1", "CTO", "executive", "technical ally, watching how you translate to others", "CT", "#3B82F6"), makeP("p2", "COO", "executive", "needs operational impact, not features", "CO", "#F97316"), makeP("p3", "CEO", "executive", "big picture, ROI mindset", "CE", "#F59E0B")] },
    ],
  },
  {
    id: "influence",
    label: "Social Influence",
    description: "Lead without authority. Persuade without pressure. Change minds gently.",
    icon: "✨",
    color: "text-fuchsia-400",
    bgColor: "bg-fuchsia-500/10",
    borderColor: "border-fuchsia-500/30",
    subScenarios: [
      { id: "inf-friends", label: "Convincing Friends", description: "Persuade your friend group to change a long-standing plan. Without being that person.", difficulty: "beginner", duration: "4–6 min", scene: "casual", systemPromptHint: "convincing a friend group to change plans they've been excited about for weeks", participants: [makeP("p1", "Most Resistant Friend", "friend", "dug in, first to object", "RF", "#EF4444"), makeP("p2", "Open Friend", "friend", "might switch if one other does", "OF", "#10B981")] },
      { id: "inf-group", label: "Influencing Group Decisions", description: "No formal authority. But you need the group to go your way.", difficulty: "intermediate", duration: "5–8 min", scene: "conference", systemPromptHint: "influencing a group decision without formal authority, using only logic and social dynamics", participants: [makeP("p1", "Opinion Leader", "colleague", "others follow them, not convinced yet", "OL", "#F59E0B"), makeP("p2", "Fence Sitter", "colleague", "could go either way", "FS", "#8B5CF6"), makeP("p3", "Counterpart", "colleague", "is pushing a different direction", "CO", "#EF4444")] },
      { id: "inf-informal", label: "Leading Informal Groups", description: "Volunteer project. No title. How do you get people to show up and contribute?", difficulty: "intermediate", duration: "5–7 min", scene: "casual", systemPromptHint: "leading a volunteer group where participation is optional and motivation is purely intrinsic", participants: [makeP("p1", "Half-In Member", "friend", "interested but uncommitted", "HM", "#F97316"), makeP("p2", "Natural Sceptic", "friend", "challenges the value of the group", "NS", "#8B5CF6")] },
      { id: "inf-social", label: "Social Persuasion", description: "Change someone's mind on a topic they've publicly committed to. No argument — just influence.", difficulty: "advanced", duration: "5–8 min", scene: "casual", systemPromptHint: "changing someone's publicly held position using empathy and reframing rather than direct argument", participants: [makeP("p1", "Committed Believer", "friend", "has publicly backed this position, ego involved", "CB", "#EF4444")] },
    ],
  },
  {
    id: "crisis",
    label: "Crisis Communication",
    description: "Stay calm when everything is on fire. Control the narrative. Protect trust.",
    icon: "⚠️",
    color: "text-orange-500",
    bgColor: "bg-orange-600/10",
    borderColor: "border-orange-600/30",
    subScenarios: [
      { id: "crisis-internal", label: "Internal Crisis", description: "A security breach is confirmed. Your team is panicking. Media is calling.", difficulty: "expert", duration: "8–12 min", scene: "office", systemPromptHint: "managing an internal team during a live security breach while external pressure mounts", participants: [makeP("p1", "Panicking Dev", "colleague", "overwhelmed, needs direction", "PD", "#EF4444"), makeP("p2", "Legal Counsel", "colleague", "cautious, risk-averse language", "LC", "#8B5CF6"), makeP("p3", "PR Manager", "colleague", "wants to get ahead of the story", "PM", "#F97316")] },
      { id: "crisis-pr", label: "External PR Issue", description: "A tweet went viral for the wrong reasons. You're the spokesperson.", difficulty: "expert", duration: "8–12 min", scene: "press-room", systemPromptHint: "managing an external PR crisis where a viral tweet has caused brand damage and media is at the door", participants: [makeP("p1", "Senior Journalist", "journalist", "has more detail than you thought", "SJ", "#EF4444"), makeP("p2", "Social Media Manager", "colleague", "in crisis mode, needs your direction", "SM", "#F97316")] },
      { id: "crisis-damage", label: "Damage Control", description: "A mistake was made. Publicly. Your job: own it without destroying confidence.", difficulty: "advanced", duration: "6–9 min", scene: "stage", systemPromptHint: "public damage control after a highly visible mistake that has eroded trust", participants: [makeP("p1", "Angry Stakeholder", "audience", "wants accountability not corporate speak", "AS", "#EF4444"), makeP("p2", "Media Rep", "journalist", "looking for inconsistencies", "MR", "#F97316")] },
      { id: "crisis-urgent", label: "Urgent Announcement", description: "30 minutes to prepare an announcement for something nobody expected.", difficulty: "advanced", duration: "5–8 min", scene: "office", systemPromptHint: "making an urgent unplanned announcement about a major unexpected development to a shocked team", participants: [makeP("p1", "Shocked Team", "colleague", "confused, emotional, needs clarity", "ST", "#8B5CF6"), makeP("p2", "Calm Advisor", "coach", "helps if you ask the right way", "CA", "#10B981")] },
    ],
  },
  {
    id: "branding",
    label: "Personal Branding",
    description: "Own your narrative. Make introductions memorable. Tell your story with purpose.",
    icon: "🌟",
    color: "text-yellow-300",
    bgColor: "bg-yellow-400/10",
    borderColor: "border-yellow-400/30",
    subScenarios: [
      { id: "brand-intro", label: "Self-Introduction", description: "New team, first day. Your intro sets the tone for everything that follows.", difficulty: "beginner", duration: "3–5 min", scene: "conference", systemPromptHint: "a first-day self-introduction to a new team where first impressions determine early relationships", participants: [makeP("p1", "Friendly Colleague", "colleague", "warm, makes you feel welcome", "FC", "#10B981"), makeP("p2", "Sceptical Senior", "colleague", "has seen many new hires, wait-and-see", "SS", "#8B5CF6"), makeP("p3", "Curious Peer", "colleague", "asks follow-up questions immediately", "CP", "#3B82F6")] },
      { id: "brand-elevator", label: "Elevator Pitch", description: "You step into the lift with the CEO. You have 90 seconds.", difficulty: "intermediate", duration: "2–4 min", scene: "office", systemPromptHint: "an unplanned elevator encounter with the CEO where you must introduce yourself and your value memorably", participants: [makeP("p1", "CEO Busy", "executive", "distracted, on phone, half-listening then suddenly interested", "CB", "#F59E0B")] },
      { id: "brand-story", label: "Personal Storytelling", description: "Tell your career journey so it sounds like a deliberate, fascinating arc.", difficulty: "intermediate", duration: "5–8 min", scene: "event-hall", systemPromptHint: "telling your personal career story at a professional event in a way that builds connection and credibility", participants: [makeP("p1", "Interested Listener", "friend", "genuinely curious, asks probing but kind questions", "IL", "#10B981")] },
      { id: "brand-online", label: "Online Presence", description: "Podcast interview. You must come across as an authority worth following.", difficulty: "advanced", duration: "8–12 min", scene: "casual", systemPromptHint: "a podcast interview where you must establish credibility, personality and expertise simultaneously", participants: [makeP("p1", "Podcast Host", "moderator", "researched you, asks pointed questions", "PH", "#8B5CF6"), makeP("p2", "Co-Host", "moderator", "playful, tests personality not just expertise", "CH", "#EC4899")] },
    ],
  },
  {
    id: "debate",
    label: "Debate",
    description: "Defend a position under fire. Logic, rhetoric, and composure — all tested.",
    icon: "⚔️",
    color: "text-red-300",
    bgColor: "bg-red-400/10",
    borderColor: "border-red-400/30",
    subScenarios: [
      { id: "deb-formal", label: "Formal Debate", description: "Oxford-style debate. Motion assigned. You defend it. Opponent is prepared.", difficulty: "expert", duration: "10–15 min", scene: "stage", systemPromptHint: "a formal Oxford-style debate with strict format, a prepared opponent and a voting audience", participants: [makeP("p1", "Prepared Opponent", "opponent", "uses logic, emotion, and audience dynamics masterfully", "PO", "#EF4444"), makeP("p2", "Debate Chair", "judge", "keeps format strict, neutral", "DC", "#8B5CF6"), makeP("p3", "Live Audience", "audience", "votes at end, reacts visibly to strong arguments", "LA", "#6366F1")] },
      { id: "deb-defense", label: "Argument Defense", description: "Your public argument is under attack from multiple angles simultaneously.", difficulty: "advanced", duration: "6–10 min", scene: "stage", systemPromptHint: "defending a public position against multiple challengers using different attack angles", participants: [makeP("p1", "Emotional Challenger", "opponent", "appeals to feeling and values", "EC", "#EF4444"), makeP("p2", "Logical Challenger", "opponent", "attacks premises, not conclusions", "LC", "#3B82F6")] },
      { id: "deb-counter", label: "Counter-Argument", description: "Dismantling a well-presented argument without appearing dismissive.", difficulty: "advanced", duration: "5–8 min", scene: "stage", systemPromptHint: "constructing and delivering a counter-argument to a well-received position, winning the room without alienating", participants: [makeP("p1", "Crowd-Favourite Speaker", "opponent", "charming, already won the audience", "CS", "#F59E0B"), makeP("p2", "Impressed Audience", "audience", "hard to win back, but can be done", "IA", "#6366F1")] },
      { id: "deb-structured", label: "Structured Discussion", description: "High-stakes strategy discussion that risks becoming a debate. Your job: structure it.", difficulty: "intermediate", duration: "6–9 min", scene: "conference", systemPromptHint: "facilitating a high-stakes strategic discussion that keeps degenerating into debate format", participants: [makeP("p1", "Strong Opinionist A", "colleague", "turns every input into a debate", "OA", "#EF4444"), makeP("p2", "Strong Opinionist B", "colleague", "matches A in energy and confidence", "OB", "#3B82F6"), makeP("p3", "Just Wants Progress", "colleague", "frustrated, wants decision not debate", "JW", "#10B981")] },
    ],
  },
  {
    id: "crosscultural",
    label: "Cross-Cultural Communication",
    description: "Navigate cultural context, assumption, and style across global teams.",
    icon: "🌍",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/30",
    subScenarios: [
      { id: "cc-global", label: "Global Team Meeting", description: "8 time zones. 6 cultures. Misunderstandings before the agenda item is read.", difficulty: "advanced", duration: "8–12 min", scene: "conference", systemPromptHint: "a global team meeting where cultural communication differences are causing subtle misunderstandings", participants: [makeP("p1", "Japanese Colleague", "colleague", "indirect communication, dislikes open conflict", "JC", "#3B82F6"), makeP("p2", "German Colleague", "colleague", "direct, efficiency-focused, dislikes vagueness", "GC", "#F97316"), makeP("p3", "Brazilian Colleague", "colleague", "warm, relationship-first, off-agenda topics", "BC", "#10B981")] },
      { id: "cc-misunder", label: "Cultural Misunderstanding", description: "Something was said. It landed badly. Context is everything.", difficulty: "intermediate", duration: "5–8 min", scene: "office", systemPromptHint: "navigating the aftermath of a cultural misunderstanding that has caused offense unintentionally", participants: [makeP("p1", "Offended Colleague", "colleague", "needs acknowledgment before problem solving", "OC", "#EF4444"), makeP("p2", "HR Liaison", "coach", "observing, mediating if needed", "HL", "#8B5CF6")] },
      { id: "cc-intl", label: "International Negotiation", description: "Negotiating across cultures. Style differences are as important as content.", difficulty: "expert", duration: "8–12 min", scene: "conference", systemPromptHint: "a cross-cultural negotiation where the opposing party's communication style is indirect and relationship-first", participants: [makeP("p1", "East Asian Partner", "opponent", "relationship-first, reads long-term, dislikes direct pressure", "EP", "#3B82F6"), makeP("p2", "Cultural Interpreter", "coach", "available if you ask the right questions", "CI", "#10B981")] },
      { id: "cc-remote", label: "Remote Collaboration", description: "Async hell. A misread tone in Slack escalated to a team breakdown.", difficulty: "intermediate", duration: "5–8 min", scene: "office", systemPromptHint: "managing a remote collaboration breakdown caused by tone misread in written async communication", participants: [makeP("p1", "Upset Remote Colleague", "colleague", "felt dismissed in writing, needs verbal repair", "UR", "#EF4444"), makeP("p2", "Team Observer", "colleague", "watching, will take sides if not handled well", "TO", "#8B5CF6")] },
    ],
  },
  {
    id: "eq",
    label: "Relationship & EQ",
    description: "Apologise well. Express empathy. Build trust through the hardest conversations.",
    icon: "💛",
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-yellow-500/30",
    subScenarios: [
      { id: "eq-apology", label: "Apology Conversation", description: "You were wrong. A meaningful apology — not a defensive one — is needed.", difficulty: "intermediate", duration: "5–8 min", scene: "office", systemPromptHint: "delivering a genuine, accountable apology to someone who was hurt by your actions", participants: [makeP("p1", "Hurt Colleague", "colleague", "needs to feel heard before they can forgive", "HC", "#EF4444")] },
      { id: "eq-emotional", label: "Difficult Emotional Talk", description: "Breaking difficult personal news. Your words matter enormously.", difficulty: "advanced", duration: "6–9 min", scene: "casual", systemPromptHint: "a sensitive emotional conversation where you must share difficult personal news with care and presence", participants: [makeP("p1", "Emotional Recipient", "friend", "tries to stay composed, deeply affected", "ER", "#8B5CF6")] },
      { id: "eq-empathy", label: "Empathy Expression", description: "Someone is struggling and you're the person they've chosen to tell. Hold space.", difficulty: "intermediate", duration: "5–7 min", scene: "casual", systemPromptHint: "a conversation where someone shares personal struggle and you must be a present, empathic listener", participants: [makeP("p1", "Struggling Friend", "friend", "opens up slowly, tests whether you're really listening", "SF", "#EC4899")] },
      { id: "eq-trust", label: "Trust Building", description: "A new team relationship with a rocky start. Repair it deliberately.", difficulty: "advanced", duration: "6–9 min", scene: "office", systemPromptHint: "rebuilding a professional relationship that started badly due to miscommunication and assumptions", participants: [makeP("p1", "Guarded Colleague", "colleague", "has reason to distrust, opens up if trust is earned", "GC", "#3B82F6")] },
    ],
  },
  {
    id: "custom",
    label: "Custom Scenario",
    description: "Describe any scenario. The Arena generates a matching environment, characters, and pressure.",
    icon: "🔮",
    color: "text-primary",
    bgColor: "bg-primary/10",
    borderColor: "border-primary/30",
    subScenarios: [],
  },
];

// ─── Scene visual config ───────────────────────────────────────────────────────

export type SceneConfig = {
  label: string;
  bg: string;
  tableColor: string;
  wallColor: string;
  floorColor: string;
  ambientLabel: string;
  lightColor: string;
};

export const SCENE_CONFIGS: Record<SceneType, SceneConfig> = {
  boardroom: {
    label: "Boardroom",
    bg: "from-slate-900 via-slate-800 to-slate-900",
    tableColor: "bg-amber-900/60",
    wallColor: "bg-slate-800",
    floorColor: "bg-slate-900",
    ambientLabel: "City view • Formal lighting",
    lightColor: "#F59E0B",
  },
  stage: {
    label: "Main Stage",
    bg: "from-zinc-950 via-zinc-900 to-zinc-950",
    tableColor: "bg-zinc-800/60",
    wallColor: "bg-zinc-900",
    floorColor: "bg-zinc-950",
    ambientLabel: "Spotlight • Audience in darkness",
    lightColor: "#FF4D2E",
  },
  office: {
    label: "Private Office",
    bg: "from-slate-800 via-slate-700 to-slate-800",
    tableColor: "bg-slate-600/60",
    wallColor: "bg-slate-700",
    floorColor: "bg-slate-800",
    ambientLabel: "Natural light • Quiet",
    lightColor: "#3B82F6",
  },
  conference: {
    label: "Conference Room",
    bg: "from-gray-900 via-gray-800 to-gray-900",
    tableColor: "bg-gray-700/60",
    wallColor: "bg-gray-800",
    floorColor: "bg-gray-900",
    ambientLabel: "Whiteboard • Open plan",
    lightColor: "#8B5CF6",
  },
  "interview-room": {
    label: "Interview Room",
    bg: "from-stone-900 via-stone-800 to-stone-900",
    tableColor: "bg-stone-700/60",
    wallColor: "bg-stone-800",
    floorColor: "bg-stone-900",
    ambientLabel: "Neutral lighting • Formal",
    lightColor: "#6366F1",
  },
  casual: {
    label: "Casual Setting",
    bg: "from-neutral-800 via-neutral-700 to-neutral-800",
    tableColor: "bg-neutral-600/60",
    wallColor: "bg-neutral-700",
    floorColor: "bg-neutral-800",
    ambientLabel: "Warm • Relaxed atmosphere",
    lightColor: "#F59E0B",
  },
  "press-room": {
    label: "Press Room",
    bg: "from-zinc-900 via-red-950 to-zinc-900",
    tableColor: "bg-red-950/60",
    wallColor: "bg-zinc-900",
    floorColor: "bg-zinc-950",
    ambientLabel: "Camera flashes • High pressure",
    lightColor: "#EF4444",
  },
  classroom: {
    label: "Classroom",
    bg: "from-slate-700 via-slate-600 to-slate-700",
    tableColor: "bg-slate-500/60",
    wallColor: "bg-slate-600",
    floorColor: "bg-slate-700",
    ambientLabel: "Fluorescent • Structured",
    lightColor: "#10B981",
  },
  "event-hall": {
    label: "Event Hall",
    bg: "from-violet-950 via-violet-900 to-violet-950",
    tableColor: "bg-violet-900/60",
    wallColor: "bg-violet-950",
    floorColor: "bg-violet-950",
    ambientLabel: "Ambient music • Social energy",
    lightColor: "#8B5CF6",
  },
  outdoor: {
    label: "Outdoor Setting",
    bg: "from-slate-600 via-slate-500 to-slate-600",
    tableColor: "bg-slate-400/30",
    wallColor: "bg-slate-500",
    floorColor: "bg-slate-600",
    ambientLabel: "Daylight • Open air",
    lightColor: "#10B981",
  },
  custom: {
    label: "Custom Scene",
    bg: "from-slate-900 via-primary/5 to-slate-900",
    tableColor: "bg-primary/20",
    wallColor: "bg-slate-900",
    floorColor: "bg-slate-950",
    ambientLabel: "Custom environment",
    lightColor: "#FF4D2E",
  },
};

export type { EmotionState };

export const EMOTION_CONFIG: Record<EmotionState, {
  label: string; emoji: string; ring: string; glow: string; text: string;
}> = {
  neutral:   { label: "Neutral",   emoji: "😐", ring: "ring-slate-500/40",  glow: "",                    text: "text-slate-400" },
  engaged:   { label: "Engaged",   emoji: "👀", ring: "ring-green-500/60",   glow: "shadow-green-500/20", text: "text-green-400" },
  nodding:   { label: "Nodding",   emoji: "🤝", ring: "ring-emerald-400/60", glow: "shadow-emerald-500/20",text: "text-emerald-400"},
  skeptical: { label: "Skeptical", emoji: "🤨", ring: "ring-amber-500/60",   glow: "shadow-amber-500/20", text: "text-amber-400" },
  confused:  { label: "Confused",  emoji: "❓", ring: "ring-blue-500/60",    glow: "shadow-blue-500/20",  text: "text-blue-400"  },
  impressed: { label: "Impressed", emoji: "⭐", ring: "ring-yellow-400/70",  glow: "shadow-yellow-400/30",text: "text-yellow-400"},
  bored:     { label: "Bored",     emoji: "😑", ring: "ring-slate-600/30",   glow: "",                    text: "text-slate-500" },
  hostile:   { label: "Hostile",   emoji: "😤", ring: "ring-red-500/70",     glow: "shadow-red-500/30",   text: "text-red-400"   },
};

export const DIFFICULTY_CONFIG: Record<string, { label: string; color: string }> = {
  beginner:     { label: "Beginner",     color: "text-blue-400 bg-blue-500/10 border-blue-500/30" },
  intermediate: { label: "Intermediate", color: "text-green-400 bg-green-500/10 border-green-500/30" },
  advanced:     { label: "Advanced",     color: "text-orange-400 bg-orange-500/10 border-orange-500/30" },
  expert:       { label: "Expert",       color: "text-red-400 bg-red-500/10 border-red-500/30" },
};

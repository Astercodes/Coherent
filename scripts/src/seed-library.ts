import { db } from "@workspace/db";
import { libraryCategoriesTable, libraryResourcesTable } from "@workspace/db";

// ─── Book Data ────────────────────────────────────────────────────────────────

type BookEntry = {
  title: string;
  author: string;
  categorySlug: string;
  tags: string[];
  description?: string;
};

const BOOKS: BookEntry[] = [
  // ── Personal Identity & Purpose → personal-growth
  { title: "The Purpose Driven Life", author: "Rick Warren", categorySlug: "personal-growth", tags: ["purpose", "identity", "faith"], description: "A foundational guide to discovering life's purpose through faith and intentional living." },
  { title: "The Call", author: "Os Guinness", categorySlug: "personal-growth", tags: ["purpose", "vocation", "identity"], description: "A compelling case for living out of a deep sense of calling rather than career." },
  { title: "Designing Your Life", author: "Bill Burnett & Dave Evans", categorySlug: "personal-growth", tags: ["life design", "career", "purpose"], description: "A Stanford course turned book: use design thinking to build a joyful, fulfilling life." },
  { title: "Let Your Life Speak", author: "Parker J. Palmer", categorySlug: "personal-growth", tags: ["vocation", "identity", "purpose"], description: "A deeply personal reflection on listening to your life's whispers to find your calling." },
  { title: "Mindset", author: "Carol S. Dweck", categorySlug: "personal-growth", tags: ["growth mindset", "psychology", "potential"], description: "The groundbreaking research on fixed vs. growth mindset and how beliefs shape achievement." },

  // ── Personal Formation of the Leader → leadership
  { title: "Insight", author: "Tasha Eurich", categorySlug: "leadership", tags: ["self-awareness", "leadership", "psychology"], description: "Research-backed strategies for building genuine self-awareness — the meta-skill of leadership." },
  { title: "Emotional Intelligence", author: "Daniel Goleman", categorySlug: "leadership", tags: ["emotional intelligence", "leadership", "psychology"], description: "The landmark work showing EQ matters more than IQ for professional and personal success." },
  { title: "Emotionally Healthy Spirituality", author: "Peter Scazzero", categorySlug: "leadership", tags: ["spirituality", "emotional health", "formation"], description: "Integrating emotional health and contemplative spirituality into personal and leadership formation." },
  { title: "The Emotionally Healthy Leader", author: "Peter Scazzero", categorySlug: "leadership", tags: ["leadership", "emotional health", "formation"], description: "How inner life transformation leads to genuinely healthy outer leadership." },
  { title: "Atomic Habits", author: "James Clear", categorySlug: "personal-growth", tags: ["habits", "productivity", "behavior change"], description: "A proven framework for building good habits and breaking bad ones through tiny daily changes." },
  { title: "Deep Work", author: "Cal Newport", categorySlug: "personal-growth", tags: ["focus", "productivity", "mastery"], description: "The case for cultivating deep, distraction-free focus as the key competitive skill of our era." },
  { title: "Leadership and Self Deception", author: "The Arbinger Institute", categorySlug: "leadership", tags: ["self-awareness", "relationships", "leadership"], description: "A parable revealing how self-deception undermines leadership and damages relationships." },

  // ── Student Psychology & Internal Drivers → education
  { title: "Motivated", author: "Heidi Grant Halvorson", categorySlug: "education", tags: ["motivation", "psychology", "student"], description: "The science of what drives people to achieve — and how to use it in learning and teaching." },
  { title: "The Whole-Brain Child", author: "Daniel J. Siegel & Tina Payne Bryson", categorySlug: "education", tags: ["child development", "brain", "parenting"], description: "12 strategies to nurture your child's developing mind using brain science." },
  { title: "Adolescence", author: "L. Steinberg", categorySlug: "youth-mentoring", tags: ["adolescence", "development", "psychology"], description: "A comprehensive textbook on the psychological and social development of teenagers." },
  { title: "How Children Succeed", author: "Paul Tough", categorySlug: "education", tags: ["child development", "grit", "character"], description: "Why curiosity, character, and grit matter more than test scores in children's success." },

  // ── Human Development (Across Ages) → education / youth-mentoring
  { title: "Mind in the Making", author: "Ellen Galinsky", categorySlug: "education", tags: ["child development", "learning", "executive function"], description: "Seven essential life skills children need for success, grounded in new brain research." },
  { title: "Developmental Psychology: Childhood and Adolescence", author: "David Shaffer", categorySlug: "education", tags: ["psychology", "development", "textbook"], description: "A comprehensive academic survey of human development from conception through adolescence." },
  { title: "The Teenage Brain", author: "Frances E. Jensen", categorySlug: "youth-mentoring", tags: ["adolescence", "neuroscience", "brain development"], description: "A neuroscientist and mother explains the science behind the teenage brain's risks and potential." },
  { title: "Adolescent Development and School-Based Programs", author: "Jacquelynne Eccles", categorySlug: "youth-mentoring", tags: ["adolescence", "education", "programs"], description: "Research connecting adolescent development theory to effective school-based intervention." },
  { title: "Emerging Adulthood", author: "Jeffrey Jensen Arnett", categorySlug: "youth-mentoring", tags: ["young adults", "development", "identity"], description: "A new developmental theory defining the distinct life phase between adolescence and full adulthood." },
  { title: "Self-Authorship", author: "Marcia Baxter Magolda", categorySlug: "personal-growth", tags: ["identity", "development", "autonomy"], description: "How young adults develop the internal capacity to define beliefs, identity, and relationships." },
  { title: "Adult Development and Learning", author: "Jack Mezirow", categorySlug: "education", tags: ["adult learning", "transformative", "development"], description: "Transformative learning theory and how adults fundamentally change their frame of reference." },
  { title: "The Mature Mind", author: "Gene Cohen", categorySlug: "personal-growth", tags: ["aging", "wisdom", "brain"], description: "The positive power of the aging brain and how wisdom develops in the second half of life." },
  { title: "Development Through Life", author: "Barbara M. Newman & Philip R. Newman", categorySlug: "education", tags: ["lifespan development", "psychology"], description: "A comprehensive lifespan development framework integrating psychological and social change." },
  { title: "Lifespan Development", author: "John W. Santrock", categorySlug: "education", tags: ["development", "psychology", "textbook"], description: "A leading textbook covering human development from conception to late adulthood." },

  // ── Education Philosophy → education
  { title: "The Element", author: "Ken Robinson", categorySlug: "education", tags: ["creativity", "purpose", "education"], description: "The intersection of natural aptitude and personal passion — and why schools often kill it." },
  { title: "Creative Schools", author: "Ken Robinson", categorySlug: "education", tags: ["creativity", "education reform", "innovation"], description: "A revolutionary rethinking of education from the roots up to nurture creativity and individuality." },
  { title: "Dumbing Us Down", author: "John Taylor Gatto", categorySlug: "education", tags: ["education critique", "schooling", "reform"], description: "A radical critique of compulsory schooling and what it does to children's natural curiosity." },
  { title: "Why Don't Students Like School?", author: "Daniel T. Willingham", categorySlug: "education", tags: ["cognitive science", "teaching", "learning"], description: "A cognitive scientist answers questions about how the mind works and what it means for teaching." },

  // ── Relational Mentorship & Influence → leadership / youth-mentoring
  { title: "Influence: The Psychology of Persuasion", author: "Robert Cialdini", categorySlug: "social-communication", tags: ["persuasion", "influence", "psychology"], description: "The definitive science of influence and the six universal principles of persuasion." },
  { title: "The Trusted Advisor", author: "David H. Maister, Charles H. Green & Robert M. Galford", categorySlug: "leadership", tags: ["trust", "advising", "relationships"], description: "How to move from being a vendor or expert to a trusted, long-term advisor clients depend on." },
  { title: "Mentor: Guiding the Journey of Adult Learners", author: "Laurent A. Daloz", categorySlug: "youth-mentoring", tags: ["mentoring", "adult learning", "development"], description: "A classic on the transformative power of mentorship in adult learning and development." },
  { title: "The Mentor Leader", author: "Tony Dungy", categorySlug: "leadership", tags: ["mentoring", "leadership", "servant leadership"], description: "How to lead by developing others — the philosophy that transformed a culture and won championships." },
  { title: "Coaching for Performance", author: "Sir John Whitmore", categorySlug: "leadership", tags: ["coaching", "performance", "GROW model"], description: "The seminal coaching guide introducing the GROW model used by millions of coaches worldwide." },
  { title: "Primal Leadership", author: "Daniel Goleman, Richard Boyatzis & Annie McKee", categorySlug: "leadership", tags: ["emotional intelligence", "resonant leadership", "culture"], description: "How great leaders move people through emotional intelligence and resonant leadership styles." },
  { title: "Start with Why", author: "Simon Sinek", categorySlug: "leadership", tags: ["purpose", "communication", "leadership"], description: "Why some leaders and organizations inspire action while others don't — the Golden Circle model." },
  { title: "Dare to Lead", author: "Brené Brown", categorySlug: "leadership", tags: ["courage", "vulnerability", "leadership"], description: "Brave work, tough conversations, whole hearts — the skills of courageous leadership." },

  // ── Cognitive, Skill Formation & Learning Science → education
  { title: "How Learning Works", author: "Susan A. Ambrose et al.", categorySlug: "education", tags: ["learning science", "teaching", "research"], description: "Seven research-based principles for smart teaching, bridging learning theory and practice." },
  { title: "Learning and Memory", author: "John R. Anderson", categorySlug: "education", tags: ["memory", "cognitive science", "learning"], description: "A rigorous cognitive science account of how learning and long-term memory actually work." },
  { title: "How We Learn", author: "Benedict Carey", categorySlug: "education", tags: ["learning science", "memory", "study"], description: "The surprising truth about when, where, and why learning happens — and how to exploit it." },
  { title: "Make It Stick", author: "Peter C. Brown, Henry L. Roediger III & Mark A. McDaniel", categorySlug: "education", tags: ["learning", "memory", "retrieval"], description: "The science of successful learning — why most study habits are counterproductive and what actually works." },
  { title: "Powerful Teaching", author: "Pooja K. Agarwal & Patrice Bain", categorySlug: "education", tags: ["teaching", "retrieval practice", "learning science"], description: "Unleashing the science of learning — retrieval practice and the four powerful strategies that work." },
  { title: "The Talent Code", author: "Daniel Coyle", categorySlug: "personal-growth", tags: ["talent", "skill development", "deliberate practice", "myelin"], description: "How greatness is grown through deep practice, ignition, and master coaching." },
  { title: "Cognitive Load Theory", author: "John Sweller", categorySlug: "education", tags: ["cognitive science", "instructional design", "working memory"], description: "The foundational theory explaining how limited working memory must shape instructional design." },
  { title: "Peak: Secrets from the New Science of Expertise", author: "Anders Ericsson & Robert Pool", categorySlug: "personal-growth", tags: ["expertise", "deliberate practice", "mastery"], description: "The groundbreaking research on how extraordinary ability is built through deliberate practice." },
  { title: "Cognition in Education", author: "Jerome Passer & Aaron S. Benjamin", categorySlug: "education", tags: ["cognition", "learning", "education"], description: "Bridging cognitive psychology research and classroom learning practice." },
  { title: "The Art of Changing the Brain", author: "James E. Zull", categorySlug: "education", tags: ["neuroscience", "learning", "teaching"], description: "How neuroscience enriches and revitalizes college teaching." },

  // ── Instructional Design, Pedagogy → education
  { title: "Understanding by Design", author: "Grant Wiggins & Jay McTighe", categorySlug: "education", tags: ["curriculum design", "backward design", "assessment"], description: "The backward design framework — start with desired outcomes to create coherent curriculum." },
  { title: "Design for How People Learn", author: "Julie Dirksen", categorySlug: "education", tags: ["instructional design", "learning", "e-learning"], description: "Practical UX thinking applied to learning design to create experiences that actually work." },
  { title: "Curriculum 21", author: "Heidi Hayes Jacobs", categorySlug: "education", tags: ["curriculum", "21st century", "education"], description: "Essential education for a changing world — updating curriculum for the 21st-century learner." },
  { title: "The Knowledge Gap", author: "Natalie Wexler", categorySlug: "education", tags: ["knowledge", "curriculum", "reading"], description: "Why knowledge-rich curriculum is the missing piece in closing the achievement gap." },
  { title: "Teach Like a Champion", author: "Doug Lemov", categorySlug: "education", tags: ["teaching", "pedagogy", "techniques"], description: "62 techniques that put students on the path to college — a practical teacher's field guide." },
  { title: "Embedded Formative Assessment", author: "Dylan Wiliam", categorySlug: "education", tags: ["assessment", "formative", "teaching"], description: "Practical techniques for teachers to check understanding in the moment and adapt instruction." },

  // ── Culture & Mentorship Environment Engineering → leadership
  { title: "School Culture Rewired", author: "Steve Gruenert & Todd Whitaker", categorySlug: "leadership", tags: ["school culture", "change", "leadership"], description: "How to define, assess, and transform culture in your school or organization." },
  { title: "Creating Cultures of Thinking", author: "Ron Ritchhart", categorySlug: "leadership", tags: ["thinking culture", "education", "intellectual community"], description: "Eight forces that create thinking cultures where learning is valued and visible." },
  { title: "The Fearless Organization", author: "Amy C. Edmondson", categorySlug: "leadership", tags: ["psychological safety", "culture", "innovation"], description: "Creating psychological safety in the workplace for learning, innovation, and growth." },
  { title: "Fostering Resilient Learners", author: "Kristin Souers & Pete Hall", categorySlug: "education", tags: ["trauma", "resilience", "education"], description: "Strategies for creating trauma-sensitive classrooms where every student can thrive." },
  { title: "Better Than Carrots or Sticks", author: "Dominique Smith, Douglas Fisher & Nancy Frey", categorySlug: "education", tags: ["discipline", "restorative practices", "culture"], description: "Restorative practices for positive classroom management beyond rewards and punishments." },
  { title: "The Power of Moments", author: "Chip Heath & Dan Heath", categorySlug: "leadership", tags: ["experience design", "moments", "culture"], description: "Why certain brief experiences have extraordinary impact and how to create them intentionally." },
  { title: "Leaders Eat Last", author: "Simon Sinek", categorySlug: "leadership", tags: ["trust", "culture", "servant leadership"], description: "Why some teams pull together and others don't — the biology and culture of trust at work." },

  // ── Measurement, Data Systems & Growth Tracking → leadership / education
  { title: "Grading for Equity", author: "Joe Feldman", categorySlug: "education", tags: ["assessment", "equity", "grading"], description: "What it is, why it matters, and how to transform grading practices in your classroom." },
  { title: "Classroom Assessment Techniques", author: "Thomas A. Angelo & K. Patricia Cross", categorySlug: "education", tags: ["assessment", "formative", "classroom"], description: "A handbook of 50 techniques for checking student understanding quickly and informally." },
  { title: "Driven by Data", author: "Paul Bambrick-Santoyo", categorySlug: "leadership", tags: ["data-driven", "assessment", "school leadership"], description: "A practical guide to improve instruction through interim assessments and data analysis." },
  { title: "Data Wise", author: "Kathryn Parker Boudett, Elizabeth A. City & Richard J. Murnane", categorySlug: "education", tags: ["data", "school improvement", "collaborative"], description: "A step-by-step guide to using student data to improve teaching and learning." },
  { title: "The Balanced Scorecard", author: "Robert S. Kaplan & David P. Norton", categorySlug: "leadership", tags: ["strategy", "measurement", "OKRs"], description: "Translating strategy into action through a balanced set of performance measures." },
  { title: "Visible Learning", author: "John Hattie", categorySlug: "education", tags: ["research", "evidence-based", "teaching effects"], description: "A synthesis of 800+ meta-analyses on the influences related to achievement in school." },
  { title: "Measure What Matters", author: "John Doerr", categorySlug: "leadership", tags: ["OKRs", "goals", "measurement", "strategy"], description: "How Google, Bono, and the Gates Foundation rock the world with OKRs." },
  { title: "Learning Analytics", author: "George Siemens & Ryan S.J.d. Baker", categorySlug: "education", tags: ["analytics", "data", "learning technology"], description: "Using data and analytics to understand and optimize learning and learning environments." },
  { title: "Competing on Analytics", author: "Thomas H. Davenport & Jeanne G. Harris", categorySlug: "leadership", tags: ["analytics", "strategy", "competitive advantage"], description: "The new science of winning — how analytics create and sustain competitive advantage." },

  // ── Educational Leadership & Change Management → leadership
  { title: "Leverage Leadership", author: "Paul Bambrick-Santoyo", categorySlug: "leadership", tags: ["school leadership", "coaching", "instructional leadership"], description: "A real world guide to leading schools — seven levers that drive exceptional results." },
  { title: "The Principal", author: "Michael Fullan", categorySlug: "leadership", tags: ["principal", "school leadership", "change"], description: "Three keys to maximizing impact as a principal in today's complex schools." },

  // ── Strategy, Vision and Execution → leadership
  { title: "The 4 Disciplines of Execution", author: "Chris McChesney, Sean Covey & Jim Huling", categorySlug: "leadership", tags: ["execution", "strategy", "goals"], description: "How to achieve your wildly important goals despite the whirlwind of daily operations." },
  { title: "Good Strategy Bad Strategy", author: "Richard Rumelt", categorySlug: "leadership", tags: ["strategy", "business", "thinking"], description: "The difference between real strategy and the fluff that masquerades as it." },
  { title: "Playing to Win", author: "A.G. Lafley & Roger L. Martin", categorySlug: "leadership", tags: ["strategy", "business", "choices"], description: "How strategy really works — a cascade of choices about where to play and how to win." },
  { title: "The Advantage", author: "Patrick Lencioni", categorySlug: "leadership", tags: ["organizational health", "leadership", "culture"], description: "Why organizational health trumps everything else in business." },
  { title: "Execution: The Discipline of Getting Things Done", author: "Larry Bossidy & Ram Charan", categorySlug: "leadership", tags: ["execution", "strategy", "management"], description: "Closing the gap between strategy and results through the discipline of execution." },
  { title: "Leading Change", author: "John P. Kotter", categorySlug: "leadership", tags: ["change management", "leadership", "transformation"], description: "The classic 8-step framework for leading and sustaining change in organizations." },
  { title: "Switch: How to Change Things When Change Is Hard", author: "Chip Heath & Dan Heath", categorySlug: "leadership", tags: ["change", "psychology", "motivation"], description: "Why change is hard and how to make it easier by speaking to both the rational and emotional mind." },

  // ── Leadership Reproduction & Succession → leadership
  { title: "Multipliers", author: "Liz Wiseman", categorySlug: "leadership", tags: ["leadership", "talent", "intelligence multipliers"], description: "How the best leaders make everyone smarter and how to stop being an accidental diminisher." },
  { title: "Succession Planning Basics", author: "Christee Atwood", categorySlug: "leadership", tags: ["succession", "talent pipeline", "leadership"], description: "A practical guide to identifying and developing the next generation of leaders." },
  { title: "The Leadership Pipeline", author: "Ram Charan, Stephen Drotter & James Noel", categorySlug: "leadership", tags: ["leadership development", "succession", "pipeline"], description: "How to build the leadership-powered company — a full framework for developing leaders at all levels." },
  { title: "Coaching for Leadership", author: "Marshall Goldsmith & Laurie Hawkins", categorySlug: "leadership", tags: ["coaching", "leadership", "executive development"], description: "Writings on leadership and change from the world's greatest coaches." },
  { title: "Legacy", author: "James Kerr", categorySlug: "leadership", tags: ["legacy", "culture", "All Blacks"], description: "15 lessons in leadership from the world's most successful sports team — the All Blacks." },
  { title: "Tribal Leadership", author: "Dave Logan, John King & Halee Fischer-Wright", categorySlug: "leadership", tags: ["culture", "tribes", "leadership stages"], description: "Leveraging natural groups to build a thriving organization through five tribal stages." },
  { title: "Talent Wins", author: "Ram Charan, Dominic Barton & Dennis Carey", categorySlug: "leadership", tags: ["talent", "strategy", "HR"], description: "The new playbook for putting people first at the center of business strategy." },
  { title: "Multiplying Leadership", author: "George Johnson", categorySlug: "leadership", tags: ["leadership reproduction", "discipleship", "legacy"], description: "Building leadership pipelines that multiply impact across generations and organizations." },

  // ── Systems Building & Institutional Design → leadership
  { title: "The Fifth Discipline", author: "Peter Senge", categorySlug: "leadership", tags: ["systems thinking", "learning organization", "mental models"], description: "The art and practice of the learning organization — five disciplines that transform teams." },
  { title: "Reinventing Organizations", author: "Frederic Laloux", categorySlug: "leadership", tags: ["organizational design", "teal", "self-management"], description: "A guide to creating organizations inspired by the next stage of human consciousness." },
  { title: "Scaling Up Excellence", author: "Robert I. Sutton & Huggy Rao", categorySlug: "leadership", tags: ["scaling", "excellence", "growth"], description: "Getting more without settling for less — how to spread excellence as organizations grow." },
  { title: "Adaptive Leadership", author: "Ronald Heifetz, Alexander Grashow & Marty Linsky", categorySlug: "leadership", tags: ["adaptive change", "leadership", "challenge"], description: "Mobilizing people to tackle tough challenges and thrive in a complex, changing world." },
  { title: "The Fifth Discipline Fieldbook", author: "Peter Senge et al.", categorySlug: "leadership", tags: ["systems thinking", "practice", "learning organization"], description: "Strategies and tools for building a learning organization — the companion practice guide." },
  { title: "Designing Schools for Meaningful Learning", author: "Andy Hargreaves & Michael Fullan", categorySlug: "education", tags: ["school design", "professional capital", "learning"], description: "How to create schools and systems where deep professional learning thrives." },

  // ── Community Building → community
  { title: "Building School Culture", author: "Jon Saphier & Matthew King", categorySlug: "community", tags: ["culture", "school", "community"], description: "A practical guide to diagnosing and transforming school culture from the inside out." },
  { title: "Community: The Structure of Belonging", author: "Peter Block", categorySlug: "community", tags: ["community", "belonging", "civic engagement"], description: "A powerful framework for creating communities where every member is accountable and connected." },
  { title: "The Art of Gathering", author: "Priya Parker", categorySlug: "community", tags: ["gathering", "community", "intentionality"], description: "How we meet and why it matters — and how to create gatherings that are transformative." },
  { title: "Creating Cultures of Thinking", author: "Ron Ritchhart", categorySlug: "community", tags: ["thinking culture", "community", "learning"], description: "The eight forces that truly make cultures where thinking, learning, and community thrive." },

  // ── Mental Models & Decision Making → personal-growth
  { title: "Poor Charlie's Almanack", author: "Charlie Munger", categorySlug: "personal-growth", tags: ["mental models", "decision making", "wisdom"], description: "The wit and wisdom of Charlie Munger — a latticework of mental models for clear thinking." },
  { title: "Super Thinking", author: "Gabriel Weinberg & Lauren McCann", categorySlug: "personal-growth", tags: ["mental models", "thinking", "decision making"], description: "The big book of mental models — 300+ thinking tools for every situation." },
  { title: "Thinking, Fast and Slow", author: "Daniel Kahneman", categorySlug: "personal-growth", tags: ["psychology", "decision making", "cognitive bias"], description: "How two systems of thinking — fast intuition and slow deliberation — shape our judgment." },
  { title: "The Pyramid Principle", author: "Barbara Minto", categorySlug: "public-speaking", tags: ["communication", "structure", "writing", "thinking"], description: "Logic in writing and thinking — the MECE framework for clear, persuasive communication." },
  { title: "Critical Thinking", author: "Richard Paul & Linda Elder", categorySlug: "personal-growth", tags: ["critical thinking", "reasoning", "intellectual standards"], description: "A guide to developing strong critical thinking skills and intellectual discipline." },
  { title: "Made to Stick", author: "Chip Heath & Dan Heath", categorySlug: "storytelling", tags: ["communication", "storytelling", "memory", "sticky ideas"], description: "Why some ideas survive and others die — the six principles that make ideas unforgettable." },
  { title: "Talk Like TED", author: "Carmine Gallo", categorySlug: "public-speaking", tags: ["public speaking", "presentations", "TED", "storytelling"], description: "The 9 public-speaking secrets of the world's top minds from TED's most popular talks." },
  { title: "Seeking Wisdom", author: "Peter Bevelin", categorySlug: "personal-growth", tags: ["wisdom", "mental models", "Munger"], description: "From Darwin to Munger — a journey through the ideas that lead to better thinking and behavior." },
  { title: "Thinking in Bets", author: "Annie Duke", categorySlug: "personal-growth", tags: ["decision making", "probability", "uncertainty"], description: "Making smarter decisions when you don't have all the facts — a poker champion's framework." },

  // ── Good Communication → various communication shelves
  { title: "Crucial Conversations", author: "Kerry Patterson, Joseph Grenny, Ron McMillan & Al Switzler", categorySlug: "conflict-resolution", tags: ["difficult conversations", "communication", "stakes"], description: "Tools for talking when stakes are high — how to hold crucial conversations well." },
  { title: "Nonviolent Communication", author: "Marshall B. Rosenberg", categorySlug: "conflict-resolution", tags: ["communication", "empathy", "compassion"], description: "A language of life — connecting with compassion and resolving conflicts without blame." },
  { title: "Pre-Suasion", author: "Robert Cialdini", categorySlug: "social-communication", tags: ["persuasion", "influence", "framing"], description: "A revolutionary way to influence and persuade — by shaping context before the message." },
  { title: "Storyworthy", author: "Matthew Dicks", categorySlug: "storytelling", tags: ["storytelling", "narrative", "personal story"], description: "Engage, teach, persuade, and change your life through the power of storytelling." },
  { title: "Thanks for the Feedback", author: "Douglas Stone & Sheila Heen", categorySlug: "social-communication", tags: ["feedback", "communication", "growth"], description: "The science and art of receiving feedback well — even when it's off base, unfair, or harsh." },
  { title: "Difficult Conversations", author: "Douglas Stone, Bruce Patton & Sheila Heen", categorySlug: "conflict-resolution", tags: ["conflict", "communication", "Harvard Negotiation"], description: "How to discuss what matters most — from the Harvard Negotiation Project." },
  { title: "Radical Candor", author: "Kim Scott", categorySlug: "leadership", tags: ["feedback", "management", "communication"], description: "Be a kick-ass boss without losing your humanity — care personally, challenge directly." },
  { title: "Presentation Secrets of Steve Jobs", author: "Carmine Gallo", categorySlug: "public-speaking", tags: ["presentations", "storytelling", "Steve Jobs"], description: "How to be insanely great in front of any audience — using Jobs' presentation techniques." },

  // ── Building Influence and Authority → public-speaking
  { title: "Platform", author: "Michael Hyatt", categorySlug: "public-speaking", tags: ["platform", "influence", "personal brand"], description: "Get noticed in a noisy world — how to build a platform and amplify your voice." },
  { title: "Known", author: "Mark Schaefer", categorySlug: "public-speaking", tags: ["personal brand", "influence", "visibility"], description: "The handbook for building and unleashing your personal brand in the digital age." },
  { title: "Everybody Writes", author: "Ann Handley", categorySlug: "public-speaking", tags: ["writing", "content", "communication"], description: "Your go-to guide to creating ridiculously good content — writing as a core leadership skill." },
  { title: "Content Inc.", author: "Joe Pulizzi", categorySlug: "public-speaking", tags: ["content marketing", "audience building", "influence"], description: "How entrepreneurs use content to build massive audiences and create radically successful businesses." },
  { title: "One Million Followers", author: "Brendan Kane", categorySlug: "public-speaking", tags: ["social media", "audience", "influence"], description: "How to build a massive social following in 30 days — the playbook for rapid audience growth." },
  { title: "Trust Agents", author: "Chris Brogan & Julien Smith", categorySlug: "social-communication", tags: ["trust", "influence", "digital"], description: "Using the web to build influence, improve reputation, and earn trust." },
  { title: "The Art of Social Media", author: "Guy Kawasaki & Peg Fitzpatrick", categorySlug: "social-communication", tags: ["social media", "communication", "digital presence"], description: "Power tips for power users — a practical guide to social media for communicators." },

  // ── How to Build / For Founders → entrepreneurship
  { title: "The Lean Startup", author: "Eric Ries", categorySlug: "entrepreneurship", tags: ["startup", "lean", "innovation", "MVP"], description: "How today's entrepreneurs use continuous innovation to create radically successful businesses." },
  { title: "Scaling Up", author: "Verne Harnish", categorySlug: "entrepreneurship", tags: ["scaling", "growth", "execution"], description: "How a few companies make it and why the rest don't — the Rockefeller Habits 2.0." },
  { title: "The Founder's Dilemmas", author: "Noam Wasserman", categorySlug: "entrepreneurship", tags: ["founders", "startup", "equity"], description: "Anticipating and avoiding the pitfalls that can sink a startup — based on a decade of research." },
  { title: "Zero to One", author: "Peter Thiel", categorySlug: "entrepreneurship", tags: ["startup", "innovation", "monopoly", "future"], description: "Notes on startups, or how to build the future — contrarian thinking on innovation and progress." },
  { title: "High Growth Handbook", author: "Elad Gil", categorySlug: "entrepreneurship", tags: ["growth", "startup", "scaling", "executives"], description: "Scaling startups from 10 to 10,000 — a field guide for founders navigating hypergrowth." },
  { title: "The Hard Thing About Hard Things", author: "Ben Horowitz", categorySlug: "entrepreneurship", tags: ["startup", "leadership", "CEO", "difficulty"], description: "Building a business when there are no easy answers — the unfiltered truth about startup leadership." },

  // ── Operational Management → entrepreneurship / leadership
  { title: "The Goal", author: "Eliyahu M. Goldratt", categorySlug: "entrepreneurship", tags: ["operations", "theory of constraints", "systems"], description: "A business novel about operations, productivity, and eliminating bottlenecks through the Theory of Constraints." },
  { title: "Work the System", author: "Sam Carpenter", categorySlug: "entrepreneurship", tags: ["systems", "operations", "processes"], description: "The simple mechanics of making more and working less — systems thinking for business owners." },
  { title: "Lean Thinking", author: "James P. Womack & Daniel T. Jones", categorySlug: "entrepreneurship", tags: ["lean", "operations", "waste elimination"], description: "Banish waste and create wealth in your corporation — the core principles of lean production." },
  { title: "High Output Management", author: "Andy Grove", categorySlug: "leadership", tags: ["management", "operations", "Intel"], description: "Andy Grove's masterclass on management — how to measure, optimize, and lead teams at scale." },
  { title: "The Toyota Way", author: "Jeffrey Liker", categorySlug: "entrepreneurship", tags: ["lean", "Toyota", "excellence", "continuous improvement"], description: "14 management principles from the world's greatest manufacturer — the source of lean thinking." },
  { title: "Work Rules!", author: "Laszlo Bock", categorySlug: "leadership", tags: ["people management", "culture", "Google", "HR"], description: "Insights from inside Google that will transform how you live and lead — people operations at scale." },

  // ── Finance Management → finance-business
  { title: "Rich Dad Poor Dad", author: "Robert T. Kiyosaki", categorySlug: "finance-business", tags: ["finance", "investing", "mindset"], description: "What the rich teach their kids about money that the poor and middle class do not." },
  { title: "Financial Intelligence", author: "Karen Berman & Joe Knight", categorySlug: "finance-business", tags: ["finance", "literacy", "business"], description: "A manager's guide to knowing what the numbers really mean — financial literacy for leaders." },
  { title: "Accounting for the Numberphobic", author: "Dawn Fotopulos", categorySlug: "finance-business", tags: ["accounting", "finance", "small business"], description: "A survival guide for small business owners who see numbers as a foreign language." },
  { title: "The Essentials of Finance and Accounting for Nonfinancial Managers", author: "Edward Fields", categorySlug: "finance-business", tags: ["finance", "accounting", "managers"], description: "The financial principles every manager needs to make better business decisions." },
  { title: "Profit First", author: "Mike Michalowicz", categorySlug: "finance-business", tags: ["profit", "cash flow", "business finance"], description: "Transform your business from a cash-eating monster to a money-making machine." },
  { title: "The Accounting Game", author: "Darrell Mullis & Judith Orloff", categorySlug: "finance-business", tags: ["accounting", "learning", "lemonade stand"], description: "Basic accounting fresh and simple — using a lemonade stand to teach fundamental financial concepts." },
  { title: "Financial Management: Theory & Practice", author: "Eugene F. Brigham & Michael Ehrhardt", categorySlug: "finance-business", tags: ["financial management", "textbook", "corporate finance"], description: "A comprehensive textbook on corporate financial management theory and practice." },
  { title: "Venture Deals", author: "Brad Feld & Jason Mendelson", categorySlug: "finance-business", tags: ["venture capital", "term sheets", "startups"], description: "Be smarter than your lawyer and venture capitalist — demystifying VC term sheets." },
  { title: "Angel", author: "Jason Calacanis", categorySlug: "finance-business", tags: ["angel investing", "startups", "investing"], description: "How to invest in technology startups — the playbook for becoming an angel investor." },

  // ── People Management, Hiring & Talent → leadership
  { title: "Who", author: "Geoff Smart & Randy Street", categorySlug: "leadership", tags: ["hiring", "talent", "recruitment"], description: "The A method for hiring — how to choose people who will transform your organization." },
  { title: "First, Break All the Rules", author: "Marcus Buckingham & Curt Coffman", categorySlug: "leadership", tags: ["management", "talent", "strengths"], description: "What the world's greatest managers do differently — based on 80,000 Gallup interviews." },
  { title: "Drive", author: "Daniel H. Pink", categorySlug: "leadership", tags: ["motivation", "autonomy", "mastery", "purpose"], description: "The surprising truth about what motivates us — autonomy, mastery, and purpose over reward." },
  { title: "The Culture Code", author: "Daniel Coyle", categorySlug: "leadership", tags: ["culture", "teamwork", "belonging"], description: "The secrets of highly successful groups — how the best teams build belonging and safety." },

  // ── Career → career
  { title: "So Good They Can't Ignore You", author: "Cal Newport", categorySlug: "career", tags: ["career", "skills", "passion", "mastery"], description: "Why skills trump passion in the quest for work you love — the craftsman approach to career." },
];

// ─── Seed Function ────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = [
  { name: "Faith / Spirituality",    slug: "faith-spirituality",     groupName: "Personal & Life",         icon: "✝️",  sortOrder: 1 },
  { name: "Personal Growth",         slug: "personal-growth",         groupName: "Personal & Life",         icon: "🌱",  sortOrder: 2 },
  { name: "Relationships",           slug: "relationships",           groupName: "Personal & Life",         icon: "🤝",  sortOrder: 3 },
  { name: "Family",                  slug: "family",                  groupName: "Personal & Life",         icon: "🏡",  sortOrder: 4 },
  { name: "Motherhood / Parenting",  slug: "motherhood-parenting",    groupName: "Personal & Life",         icon: "👨‍👩‍👧",  sortOrder: 5 },
  { name: "Mental Health",           slug: "mental-health",           groupName: "Personal & Life",         icon: "🧠",  sortOrder: 6 },
  { name: "Identity",                slug: "identity",                groupName: "Personal & Life",         icon: "🪞",  sortOrder: 7 },
  { name: "Grief & Resilience",      slug: "grief-resilience",        groupName: "Personal & Life",         icon: "🌊",  sortOrder: 8 },
  { name: "Career",                  slug: "career",                  groupName: "Career & Professional",   icon: "💼",  sortOrder: 9 },
  { name: "Leadership",              slug: "leadership",              groupName: "Career & Professional",   icon: "🎯",  sortOrder: 10 },
  { name: "Entrepreneurship",        slug: "entrepreneurship",        groupName: "Career & Professional",   icon: "🚀",  sortOrder: 11 },
  { name: "Finance & Business",      slug: "finance-business",        groupName: "Career & Professional",   icon: "📈",  sortOrder: 12 },
  { name: "Education",               slug: "education",               groupName: "Education & Learning",    icon: "🎓",  sortOrder: 13 },
  { name: "Youth & Mentoring",       slug: "youth-mentoring",         groupName: "Education & Learning",    icon: "⭐",  sortOrder: 14 },
  { name: "Community",               slug: "community",               groupName: "Education & Learning",    icon: "🌍",  sortOrder: 15 },
  { name: "Public Speaking",         slug: "public-speaking",         groupName: "Communication",           icon: "🎤",  sortOrder: 16 },
  { name: "Storytelling",            slug: "storytelling",            groupName: "Communication",           icon: "📖",  sortOrder: 17 },
  { name: "Negotiation",             slug: "negotiation",             groupName: "Communication",           icon: "⚖️",  sortOrder: 18 },
  { name: "Conflict Resolution",     slug: "conflict-resolution",     groupName: "Communication",           icon: "🕊️",  sortOrder: 19 },
  { name: "Social Communication",    slug: "social-communication",    groupName: "Communication",           icon: "💬",  sortOrder: 20 },
];

export async function seedLibrary() {
  if ((await db.$count(libraryCategoriesTable)) === 0) {
    await db.insert(libraryCategoriesTable).values(DEFAULT_CATEGORIES.map((c) => ({ ...c, isDefault: true })));
  }
  if ((await db.$count(libraryResourcesTable)) > 0) return "library: already filled";

  const categories = await db.select().from(libraryCategoriesTable);
  const idBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  await db.insert(libraryResourcesTable).values(
    BOOKS.map((book) => {
      const categoryId = idBySlug.get(book.categorySlug);
      if (!categoryId) throw new Error(`"${book.title}" points at a missing category: ${book.categorySlug}`);
      return {
        title: book.title,
        type: "document" as const,
        categoryId,
        tags: book.tags,
        source: book.author || "Unknown author",
        description: book.description ?? "",
        notes: book.author ? `Author: ${book.author}` : "",
      };
    }),
  );
  return `library: added ${BOOKS.length} books`;
}

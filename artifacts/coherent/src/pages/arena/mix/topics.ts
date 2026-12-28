/**
 * What the daily mix draws from: 12 fields with 30 topics each, one to a line. Any topic
 * can be reworded or added. Someone's progress is kept by the topic's name, so rewording
 * one makes it new again.
 */
const LISTS = {
  science: `
What atoms are made of
Why the periodic table has its shape
How gravity works
Entropy and why time runs one way
Special relativity
What quantum physics says about particles
How magnets work
Why the sky is blue
How sound travels
Acids and bases
What fire is
How the scientific method works
States of matter
Static electricity and lightning
How lasers work
Nuclear fission and fusion
Radioactivity and half-life
Why ice floats
Friction
How aeroplanes stay up
Chemical bonds
The electromagnetic spectrum
How catalysts speed up reactions
Newton's three laws
What energy is and why it is conserved
Dark matter
How soap cleans
Surface tension
Pressure and why it matters underwater
What the Higgs boson is`,
  earth: `
The Big Bang
How stars are born and die
Black holes
Why there are seasons
How the Moon formed
What causes tides
Plate tectonics
How volcanoes erupt
What causes earthquakes
The water cycle
The greenhouse effect
Ocean currents
How mountains form
Ice ages
How hurricanes form
The layers of the Earth
Why Pluto is no longer a planet
How we find planets around other stars
What asteroids and comets are
The rock cycle
Why the oceans are salty
How deserts form
The ozone layer
What the northern lights are
How GPS satellites know where you are
The carbon cycle
How big the universe is
What a light-year measures
El Niño
How caves form`,
  life: `
Natural selection
How DNA stores information
Photosynthesis
What a cell does
How viruses differ from bacteria
Food chains and webs
How bees make honey
Why the dinosaurs died out
Animal migration
Symbiosis
How plants drink
Coral reefs
Why animals sleep
Fungi and the networks under forests
How evolution made the eye
Keystone species
Camouflage and mimicry
Genetically modified crops
How birds fly
Invasive species
Human origins in Africa
How dogs came from wolves
Why leaves change colour
Dominant and recessive genes
Octopus intelligence
Pollination
How CRISPR edits genes
Cloning
Biodiversity
Metamorphosis`,
  body: `
How the heart pumps blood
How vaccines work
How memory works
Why we sleep
How the immune system fights
What the placebo effect is
How antibiotics work and stop working
What hormones do
How we see colour
Why we feel pain
How the brain's neurons talk
Confirmation bias
What the gut microbiome does
How habits form
Classical conditioning
Blood types
Nature and nurture
What happens when we exercise
Why we dream
How insulin controls blood sugar
Attachment theory
The bystander effect
How the lungs work
What vitamins do
How anaesthesia works
Stress and the fight or flight response
How children learn language
Cognitive dissonance
Maslow's hierarchy of needs
How doctors test new medicines`,
  maths: `
Bayes' theorem
Why prime numbers matter
What infinity means
The Pythagorean theorem
Correlation and causation
How compound growth works
What pi is
The Monty Hall problem
Averages: mean, median and mode
What calculus is for
The invention of zero
Game theory and the prisoner's dilemma
The Fibonacci sequence
Logical fallacies
Deduction and induction
The normal distribution
Imaginary numbers
How opinion polls work
The birthday paradox
Regression to the mean
What an algorithm is
Binary numbers
Statistical significance
Fractals
Gödel's incompleteness theorems
Probability and the gambler's fallacy
Exponents and logarithms
Graph theory and the bridges of Königsberg
Simpson's paradox
Zeno's paradoxes`,
  technology: `
How the internet works
How computers add with switches
How encryption keeps messages secret
How large language models work
What a blockchain is
How search engines rank pages
How batteries store energy
How solar panels work
How nuclear power stations work
The invention of the printing press
How touchscreens work
How a car engine works
What the cloud is
How 3D printing works
How microchips are made
How radio works
The steam engine
How fibre optics carry data
How refrigerators work
What an operating system does
How phishing works
How electric motors work
How bridges carry weight
How digital cameras see
Moore's law
How radar works
How clocks keep time
How wind turbines work
What open source software is
How machines learn from examples`,
  history: `
The Silk Road
The fall of the Western Roman Empire
The Black Death
The French Revolution
Causes of the First World War
The Transatlantic slave trade
The Industrial Revolution
Ancient Egypt's pyramids
The Mongol Empire
The Cold War
The Mali Empire and Mansa Musa
The Renaissance
The Partition of India
The Haitian Revolution
The Kingdom of Benin
The Meiji Restoration
The Great Depression
The Scramble for Africa
The Ottoman Empire
The Aztecs and the Spanish conquest
Athenian democracy
The Russian Revolution
The Berlin Wall
The Agricultural Revolution
The civil rights movement in America
The end of apartheid
The Chinese Cultural Revolution
The Code of Hammurabi
The Islamic Golden Age
The Second World War in the Pacific`,
  world: `
How borders get drawn
Why cities grow where they do
The Suez Canal
What the European Union does
The Himalayas and the monsoon
The Amazon rainforest
How languages are related
The Nile and the countries that share it
Why some countries have several capitals
The Sahel
How time zones work
Day of the Dead
Lunar New Year
Ramadan
The Inuit and life in the Arctic
Megacities
Why English spread so widely
The Panama Canal
What makes a country a country
How map projections distort the world
The Great Rift Valley
Aboriginal Australian songlines
The Caribbean's mix of cultures
Nomadic peoples today
The history of tea
How chilli peppers reached Asia
The world's writing systems
UNESCO World Heritage sites
Creole languages
The Antarctic Treaty`,
  money: `
Inflation
Supply and demand
How interest rates work
What a stock is
How banks create money
Opportunity cost
Comparative advantage
What GDP measures and misses
The 2008 financial crisis
How insurance works
What a bond is
Monopolies
How startups raise money
Exchange rates
Diversification
Taxes and what they pay for
Supply chains
Economies of scale
Network effects
Recessions
The tragedy of the commons
Balance sheets
Profit and cash flow
Hyperinflation
What central banks do
The sunk cost fallacy
How brands get their value
Microfinance
Tariffs
Universal basic income`,
  society: `
The separation of powers
How elections turn votes into seats
What the rule of law means
Human rights and where they came from
What the United Nations can do
How a contract becomes binding
Innocent until proven guilty
Common law and civil law
What a constitution does
Copyright, patents and trademarks
Propaganda
The Geneva Conventions
Federalism
Checks on a free press
What NATO is
How laws are made
Civil disobedience
Social class
Refugees and international law
Soft power
Gerrymandering
The welfare state
Populism
Lobbying
Privacy and personal data
How juries work
Democracy and its critics
Nuclear deterrence
The International Criminal Court
Census and why states count people`,
  ideas: `
The trolley problem
Plato's cave
Stoicism
Utilitarianism
Kant's categorical imperative
Descartes and "I think, therefore I am"
Free will and determinism
Existentialism
Ubuntu philosophy
The main ideas of Buddhism
The Five Pillars of Islam
Karma and dharma in Hinduism
Confucius and good order
The social contract
The ship of Theseus
Aristotle on virtue
The problem of evil
The roots of Judaism
Christianity's main branches
Yoruba religion and the orishas
Daoism
What makes knowledge different from belief
Rawls and the veil of ignorance
Occam's razor
Feminism's waves
Liberalism and conservatism
Marx on class
The Socratic method
The mind-body problem
Pascal's wager`,
  arts: `
Impressionism
How perspective works in painting
Shakespeare's tragedies
Jazz and improvisation
The hero's journey
Cubism
What makes a sonnet
The blues and where it came from
Afrobeat and Fela Kuti
Magical realism
Gothic architecture
How film editing tells a story
Greek tragedy
Bauhaus design
Chinua Achebe's Things Fall Apart
Haiku
Colour theory
How musical scales work
The Harlem Renaissance
Benin Bronzes
Ukiyo-e woodblock prints
What makes a story's narrator unreliable
Beethoven and the Romantic era
Surrealism
Hip-hop's beginnings
The Mona Lisa's fame
Satire
Frida Kahlo
Opera
Photography as art`,
};

export type FieldId = keyof typeof LISTS;

const topicsOf = (list: string) => list.trim().split("\n");

/** In the order they go round the wheel. */
export const FIELDS: { id: FieldId; label: string; hue: string; topics: string[] }[] = ([
  ["science", "Physics and chemistry", "#FF7A5C"],
  ["earth", "Earth and space", "#FFA552"],
  ["life", "Living things", "#FFC72C"],
  ["body", "Body and mind", "#E4EC4A"],
  ["maths", "Maths and logic", "#A3E635"],
  ["technology", "Technology", "#4ADE80"],
  ["history", "History", "#2DD4BF"],
  ["world", "Places and cultures", "#4CC4FF"],
  ["money", "Money and business", "#7DA6FF"],
  ["society", "Law and society", "#A78BFA"],
  ["ideas", "Ideas and beliefs", "#D58BFF"],
  ["arts", "Arts and stories", "#FF8AC2"],
] as const).map(([id, label, hue]) => ({ id, label, hue, topics: topicsOf(LISTS[id]) }));

const byTopic = new Map(FIELDS.flatMap((field) => field.topics.map((topic) => [topic.toLowerCase(), field] as const)));

/** The field a topic comes from. Undefined for one you named yourself. */
export const fieldOf = (topic: string) => byTopic.get(topic.toLowerCase());

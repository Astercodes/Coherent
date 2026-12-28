/** A group of topics, such as Energy, which is also a topic itself. */
export type TopicGroup = { id: string; name: string; topics: Topic[] };
export type Topic = { id: string; name: string; group?: string };

const GROUPS: Record<string, string> = {
  "Politics": "Elections, Governments and leaders, Parliaments and laws, Political parties, Protests, Corruption, Local government, Courts and constitutions",
  "Conflict and security": "Wars and armed conflict, Ceasefires and peace talks, Terrorism, Defence and armies, Nuclear weapons, Intelligence and spying, Coups and unrest, Piracy, Border security",
  "World affairs": "Diplomacy, Sanctions, Treaties, Foreign aid, Migration, Refugees, Human rights, International courts, Border disputes",
  "World bodies": "United Nations, European Union, African Union, NATO, BRICS, G7 and G20, ASEAN, ECOWAS, Arab League, IMF and World Bank, World Trade Organization, World Health Organization, OPEC, Commonwealth",
  "Economy": "Growth and recession, Inflation, Central banks and interest rates, Cost of living, Jobs and unemployment, Wages and strikes, Trade and tariffs, Government budgets, Taxes, National debt, Poverty and inequality, Informal economy",
  "Finance": "Stock markets, Currencies, Bonds, Commodities, Banking, Insurance, Pensions, Private equity, Venture capital, Mergers and acquisitions, Stock market listings, Cryptocurrency, Fintech, Mobile money and payments, Microfinance, Financial crime",
  "Technology": "Artificial intelligence, Software and cloud, Semiconductors, Cybersecurity, Telecoms and 5G, Internet access, Social media, Phones and gadgets, Robotics, Data and privacy, Quantum computing, Startups, Big tech, Video games, Virtual reality, Data centres, Outsourcing and IT services",
  "Energy": "Oil and gas, Fuel prices, Solar power, Wind power, Hydropower, Nuclear power, Electricity grids, Batteries and storage, Coal, Hydrogen, Biofuels, Pipelines and LNG",
  "Industry": "Manufacturing, Cars, Electric vehicles, Aerospace, Arms makers, Chemicals, Steel and metals, Mining, Critical minerals, Gold and precious metals, Cement and construction, Shipbuilding, Textiles and garments, Paper and packaging, Machinery, Electronics makers, Plastics, Furniture",
  "Transport": "Airlines, Airports, Shipping and ports, Railways, Roads and bridges, Public transport, Trucking and logistics, Supply chains, Ride-hailing and delivery, Road safety, Drones",
  "Business and services": "Company results, Entrepreneurs, Small businesses, Family businesses, Layoffs and hiring, Consulting and accounting, Law firms, Advertising and marketing, Human resources, Security services, Competition and monopolies, Patents and copyright, Charities and nonprofits",
  "Shops and consumers": "Retail, Online shopping, Supermarkets, Food and drink makers, Fashion, Luxury goods, Beauty and cosmetics, Toys, Household goods, Consumer rights, Tobacco and alcohol, Cannabis industry",
  "Property and cities": "Housing, Property market, Commercial property, Architecture, City planning, Infrastructure projects, Rents and landlords, Smart cities, Waste and recycling",
  "Travel and hospitality": "Tourism, Hotels, Restaurants, Cruises, Visas and passports, Events and conferences, Theme parks, Casinos and betting",
  "Food and farming": "Farming, Livestock, Fishing, Forestry, Food prices, Hunger and food security, Fertiliser and seeds, Agritech, Coffee and cocoa, Grain and rice, Land rights",
  "Health": "Public health, Disease outbreaks, Vaccines, Hospitals and doctors, Medicines and pharma, Biotech, Medical devices, Mental health, Cancer, HIV and malaria, Maternal and child health, Nutrition and obesity, Health insurance, Ageing and care, Drugs and addiction",
  "Science": "Space, Physics, Chemistry, Biology and genetics, Medical research, Archaeology, Fossils and evolution, Oceans, Polar science, Mathematics, Psychology and the brain, Research funding, Nobel and science prizes",
  "Climate and environment": "Climate change, Climate talks, Carbon markets, Extreme weather, Floods, Droughts and heatwaves, Storms and hurricanes, Wildfires, Air pollution, Plastic pollution, Water supply, Deforestation, Wildlife, Conservation",
  "Disasters and accidents": "Earthquakes, Volcanoes, Tsunamis, Landslides, Plane crashes, Rail accidents, Road accidents, Shipwrecks, Fires and explosions, Building collapses, Crowd disasters, Rescue and relief",
  "Law and crime": "Major trials, Police and justice, Organised crime, Drug trafficking, Human trafficking, Kidnapping, Fraud and scams, Cybercrime, Gun violence, Prisons, Death penalty",
  "Education": "Schools, Universities, Exams, Teachers, Student loans and fees, Online learning, Early childhood, Skills and training, Study abroad",
  "Society": "Population, Women's rights, Children and youth, LGBTQ+ rights, Racism and discrimination, Disability, Indigenous peoples, Religion, Christianity, Islam, Judaism, Hinduism, Buddhism, Family life, Welfare and benefits, Diaspora",
  "Culture and entertainment": "Film, Nollywood, Bollywood, Hollywood, Television and streaming, Music, Afrobeats, K-pop, Books, Art and museums, Theatre and dance, Comedy, Celebrities, Royal families, Awards, Festivals, Heritage and history, Languages, Food culture, Anime and comics, Creators and influencers",
  "Media": "Journalism, Press freedom, Newspapers, Broadcasting, Podcasts, Misinformation, Publishing",
  "Sport": "Football, World Cup, Premier League, Champions League, African football, Women's football, Basketball, American football, Baseball, Cricket, Rugby, Tennis, Athletics, Swimming, Golf, Boxing, Mixed martial arts, Wrestling, Formula 1, Motorsport, Cycling, Ice hockey, Winter sports, Olympics and Paralympics, Volleyball, Handball, Table tennis and badminton, Horse racing, Chess, Esports, Sports business, Doping and sports justice",
  "Good news and oddities": "Breakthroughs, Acts of kindness, World records, Odd stories, Animals, Anniversaries, Obituaries",
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const TOPIC_GROUPS: TopicGroup[] = Object.entries(GROUPS).map(([name, topics]) => ({
  id: slug(name), name, topics: topics.split(", ").map((topic) => ({ id: slug(topic), name: topic, group: slug(name) })),
}));

export const TOPICS: Topic[] = TOPIC_GROUPS.flatMap(({ id, name, topics }) => [{ id, name }, ...topics]);

const byId = new Map(TOPICS.map((t) => [t.id, t]));
export const findTopic = (id: unknown) => (typeof id === "string" ? byId.get(id) : undefined);

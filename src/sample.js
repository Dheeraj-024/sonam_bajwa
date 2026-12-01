// Sample data shaped like what the backend will return.
// votes are raw TMDB-style counts (not thousands). Values are rough examples.
const RAW = [
  ["Inception", 2010, ["Sci-Fi", "Action"], 8.4, 37000, 90, 0, "A thief who steals secrets through dreams takes one last job: planting an idea."],
  ["The Dark Knight", 2008, ["Action", "Crime"], 8.5, 33000, 85, 0, "Batman faces the Joker, a criminal mastermind who pushes Gotham into chaos."],
  ["Interstellar", 2014, ["Sci-Fi", "Drama"], 8.4, 34000, 80, 0, "Explorers travel through a wormhole to find a new home for humanity."],
  ["Parasite", 2019, ["Thriller", "Drama"], 8.5, 18000, 70, 0, "A poor family schemes its way into the lives of a wealthy household."],
  ["Spirited Away", 2001, ["Animation", "Fantasy"], 8.5, 16000, 60, 0, "A girl wanders into a spirit world and must work to free her parents."],
  ["Whiplash", 2014, ["Drama", "Music"], 8.5, 14000, 55, 0, "A young drummer is pushed to the edge by a ruthless instructor."],
  ["3 Idiots", 2009, ["Comedy", "Drama"], 8.4, 5000, 75, 1, "Three engineering students challenge the pressure of rote learning."],
  ["Dangal", 2016, ["Drama", "Sport"], 8.3, 1900, 70, 1, "A former wrestler trains his daughters to become world-class champions."],
  ["RRR", 2022, ["Action", "Drama"], 7.8, 7500, 95, 1, "Two revolutionaries form a powerful friendship in 1920s India."],
  ["Lagaan", 2001, ["Drama", "Sport"], 8.1, 600, 40, 1, "Villagers stake their taxes on a cricket match against British officers."],
  ["Jawan", 2023, ["Action", "Thriller"], 7.0, 1000, 88, 1, "A man driven by a personal vendetta sets out to right society’s wrongs."],
  ["Tumbbad", 2018, ["Horror", "Fantasy"], 8.2, 450, 25, 1, "A greedy man chases a cursed treasure guarded by a forgotten god."],
  ["Paan Singh Tomar", 2012, ["Drama", "Sport"], 8.1, 180, 15, 1, "A champion athlete turns outlaw after being failed by the system."],
  ["Moon", 2009, ["Sci-Fi", "Drama"], 7.8, 5500, 20, 0, "A lone astronaut on a lunar base begins to doubt his reality."],
  ["Coherence", 2013, ["Sci-Fi", "Thriller"], 7.3, 1900, 18, 0, "A dinner party is upended when a comet passes overhead."],
  ["Short Term 12", 2013, ["Drama"], 8.0, 1100, 12, 0, "A young supervisor at a foster-care facility faces her own past."],
  ["Gully Boy", 2019, ["Drama", "Music"], 7.9, 450, 50, 1, "A street rapper from Mumbai’s slums chases his dream of stardom."],
  ["Prisoners", 2013, ["Thriller", "Crime"], 8.2, 12000, 35, 0, "A father takes matters into his own hands when his daughter vanishes."],
];

export const MOVIES = RAW.map((m, id) => ({
  id, title: m[0], year: m[1], genres: m[2], rating: m[3],
  votes: m[4], popularity: m[5], india: !!m[6], overview: m[7], poster: null,
}));
export const GENRES = [...new Set(MOVIES.flatMap((m) => m.genres))].sort();

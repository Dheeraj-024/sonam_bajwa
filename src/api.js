// Data facade for the app: routes movie requests to TMDB (via src/services/tmdb.js)
// and keeps auth, watchlist, and like/dislike reactions in localStorage.
import {
  getFeatured as tmdbGetFeatured,
  getGenres as tmdbGetGenres,
  getGenreMap,
  getTrendingWorld,
  getTrendingIndia,
  getMoviesByGenre,
  getMovieDetails,
  getSimilar as tmdbGetSimilar,
  discoverMovies,
  searchTmdbMovies,
} from "./services/tmdb.js";

export const GEM_RULE = { minRating: 7.5, minVotes: 100, maxVotes: 1500 };
export const DECADES = [2020, 2010, 2000];

const SORT_MAP = {
  popularity: "popularity.desc",
  rating: "vote_average.desc",
  year: "primary_release_date.desc",
};

export const getFeatured = () => tmdbGetFeatured();

export const getGenres = async () => {
  const genres = await tmdbGetGenres();
  return genres.map((g) => g.name);
};

export const getTrending = (scope) =>
  scope === "India" ? getTrendingIndia() : getTrendingWorld();

export const getHiddenGems = () =>
  discoverMovies({
    "vote_average.gte": GEM_RULE.minRating,
    "vote_count.gte": GEM_RULE.minVotes,
    "vote_count.lte": GEM_RULE.maxVotes,
    sort_by: "vote_average.desc",
  });

export const getTopByGenre = async (genre) => {
  if (!genre) return [];
  const { nameToId } = await getGenreMap();
  const id = nameToId[genre];
  if (!id) return [];
  return getMoviesByGenre(id, {
    sort_by: "vote_average.desc",
    "vote_count.gte": 200,
  });
};

export const getPicked = async (genres) => {
  if (!genres?.length) return [];
  const { nameToId } = await getGenreMap();
  const ids = genres.map((g) => nameToId[g]).filter(Boolean);
  if (!ids.length) return [];
  return discoverMovies({
    with_genres: ids.join("|"),
    sort_by: "popularity.desc",
  });
};

export const searchMovies = (q) => {
  const term = q?.trim();
  if (!term) return Promise.resolve([]);
  return searchTmdbMovies(term);
};

export const getSimilar = (id) => tmdbGetSimilar(id);

export const getDetails = (movieOrId) => {
  const id = typeof movieOrId === "object" ? movieOrId.id : movieOrId;
  return getMovieDetails(id);
};

export const browse = async ({ q = "", genre = "", decade = "", minRating = 0, sort = "popularity" }) => {
  const term = q.trim();
  if (term) {
    const results = await searchTmdbMovies(term);
    const filtered = results.filter(
      (m) =>
        (!genre || m.genres.includes(genre)) &&
        (!decade || (m.year && Math.floor(m.year / 10) * 10 === Number(decade))) &&
        m.rating >= Number(minRating)
    );
    if (sort === "rating") return [...filtered].sort((a, b) => b.rating - a.rating);
    if (sort === "year") return [...filtered].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    return filtered;
  }

  const params = { sort_by: SORT_MAP[sort] || "popularity.desc" };
  if (genre) {
    const { nameToId } = await getGenreMap();
    if (nameToId[genre]) params.with_genres = nameToId[genre];
  }
  if (decade) {
    const start = Number(decade);
    params["primary_release_date.gte"] = `${start}-01-01`;
    params["primary_release_date.lte"] = `${start + 9}-12-31`;
  }
  if (Number(minRating) > 0) {
    params["vote_average.gte"] = Number(minRating);
  }
  if (sort === "rating") {
    params["vote_count.gte"] = 100;
  }
  return discoverMovies(params);
};

export const getMoviesByIds = async (ids) => {
  if (!ids?.length) return [];
  const results = await Promise.allSettled(ids.map((id) => getMovieDetails(id)));
  return results.filter((r) => r.status === "fulfilled").map((r) => r.value);
};

// Auth, watchlist, and reactions stored in localStorage.
const KEY = "cm_user";
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const write = (u) => {
  try {
    u ? localStorage.setItem(KEY, JSON.stringify(u)) : localStorage.removeItem(KEY);
  } catch {}
};

export const getSession = () => Promise.resolve(read());

export const login = async (email) => {
  const u = read();
  const user = u?.email === email ? u : { email, name: email.split("@")[0], genres: [] };
  write(user);
  return user;
};

export const signup = async (email, _password, genres) => {
  const user = { email, name: email.split("@")[0], genres };
  write(user);
  return user;
};

export const logout = async () => write(null);

export const saveGenres = async (user, genres) => {
  const next = { ...user, genres };
  write(next);
  return next;
};

export const toggleWatchlist = async (user, id) => {
  const w = user.watchlist ?? [];
  const next = { ...user, watchlist: w.includes(id) ? w.filter((x) => x !== id) : [...w, id] };
  write(next);
  return next;
};

// Likes and dislikes: reactions = { [movieId]: 1 | -1 }. Clicking the same button again clears it.
export const setReaction = async (user, id, value) => {
  const cur = user.reactions ?? {};
  const reactions = { ...cur };
  if (cur[id] === value) delete reactions[id];
  else reactions[id] = value;
  const next = { ...user, reactions };
  write(next);
  return next;
};

// The only file that knows where data comes from.
// Mock mode uses src/sample.js. Real mode calls the Express backend (see the routes in each function).
import { MOVIES, GENRES } from "./sample.js";

const MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const wait = (data) => new Promise((r) => setTimeout(() => r(data), 150));
const byRating = (l) => [...l].sort((a, b) => b.rating - a.rating);
const real = async (path, opts) => {
  const res = await fetch(`/api${path}`, { credentials: "include", ...opts });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || "Request failed");
  return res.json();
};
const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// Hidden gems: same rule the backend should use for /discover/movie.
export const GEM_RULE = { minRating: 7.5, minVotes: 100, maxVotes: 1500 };

export const getGenres = () => (MOCK ? wait(GENRES) : real("/genres"));

export const getTrending = (scope) =>
  MOCK
    ? wait([...MOVIES].filter((m) => scope === "World" || m.india).sort((a, b) => b.popularity - a.popularity).slice(0, 10))
    : real(`/movies/trending?scope=${scope.toLowerCase()}`);

export const getHiddenGems = () =>
  MOCK
    ? wait(byRating(MOVIES.filter((m) => m.rating >= GEM_RULE.minRating && m.votes >= GEM_RULE.minVotes && m.votes <= GEM_RULE.maxVotes)))
    : real("/movies/hidden-gems");

export const getTopByGenre = (genre) =>
  MOCK ? wait(byRating(MOVIES.filter((m) => m.genres.includes(genre)))) : real(`/movies/top?genre=${encodeURIComponent(genre)}`);

export const getPicked = (genres) =>
  MOCK
    ? wait(byRating(MOVIES.filter((m) => m.genres.some((g) => genres.includes(g)))))
    : real(`/movies/picked?genres=${encodeURIComponent(genres.join(","))}`);

export const searchMovies = (q) =>
  MOCK ? wait(MOVIES.filter((m) => m.title.toLowerCase().includes(q.toLowerCase()))) : real(`/movies/search?q=${encodeURIComponent(q)}`);

export const getSimilar = (id) =>
  MOCK
    ? wait(byRating(MOVIES.filter((x) => x.id !== id && x.genres.some((g) => MOVIES[id].genres.includes(g)))).slice(0, 6))
    : real(`/movies/${id}/similar`);

// Real mode: GET /movies/:id returns TMDB details plus imdbRating from OMDb.
export const getDetails = (m) => (MOCK ? wait({ ...m, imdbRating: null }) : real(`/movies/${m.id}`));

// Auth. Mock mode keeps the user in localStorage; real mode uses the JWT cookie.
const KEY = "cm_user";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const write = (u) => { try { u ? localStorage.setItem(KEY, JSON.stringify(u)) : localStorage.removeItem(KEY); } catch {} };

export const getSession = () => (MOCK ? Promise.resolve(read()) : real("/auth/me").catch(() => null));
export const login = async (email, password) => {
  if (!MOCK) return real("/auth/login", json({ email, password }));
  const u = read();
  const user = u?.email === email ? u : { email, name: email.split("@")[0], genres: [] };
  write(user);
  return user;
};
export const signup = async (email, password, genres) => {
  if (!MOCK) return real("/auth/signup", json({ email, password, genres }));
  const user = { email, name: email.split("@")[0], genres };
  write(user);
  return user;
};
export const logout = async () => (MOCK ? write(null) : real("/auth/logout", { method: "POST" }));
export const saveGenres = async (user, genres) => {
  const next = { ...user, genres };
  if (MOCK) write(next); else await real("/me/genres", json({ genres }));
  return next;
};

// ---- Browse, filters and watchlist ----
export const DECADES = [2020, 2010, 2000];

// Real mode: GET /movies/browse?q=&genre=&decade=&minRating=&sort=popularity|rating|year  (maps to TMDB /search/movie or /discover/movie)
export const browse = ({ q = "", genre = "", decade = "", minRating = 0, sort = "popularity" }) => {
  if (!MOCK) return real(`/movies/browse?${new URLSearchParams({ q, genre, decade, minRating, sort })}`);
  const list = MOVIES.filter((m) =>
    (!q || m.title.toLowerCase().includes(q.toLowerCase())) && (!genre || m.genres.includes(genre)) &&
    (!decade || Math.floor(m.year / 10) * 10 === +decade) && m.rating >= +minRating);
  const key = { popularity: "popularity", rating: "rating", year: "year" }[sort];
  return wait(list.sort((a, b) => b[key] - a[key]));
};

export const getMoviesByIds = (ids) => (MOCK ? wait(MOVIES.filter((m) => ids.includes(m.id))) : real(`/movies/by-ids?ids=${ids.join(",")}`));

// Real mode: POST /me/watchlist { movieId } toggles it in MongoDB.
export const toggleWatchlist = async (user, id) => {
  const w = user.watchlist ?? [];
  const next = { ...user, watchlist: w.includes(id) ? w.filter((x) => x !== id) : [...w, id] };
  if (MOCK) write(next); else await real("/me/watchlist", json({ movieId: id }));
  return next;
};

// Likes and dislikes: reactions = { [movieId]: 1 | -1 }. Clicking the same button again clears it.
// Real mode: POST /me/reactions { movieId, value } where value is 1, -1 or 0 (cleared).
export const setReaction = async (user, id, value) => {
  const cur = user.reactions ?? {};
  const reactions = { ...cur };
  if (cur[id] === value) delete reactions[id]; else reactions[id] = value;
  const next = { ...user, reactions };
  if (MOCK) write(next); else await real("/me/reactions", json({ movieId: id, value: reactions[id] ?? 0 }));
  return next;
};

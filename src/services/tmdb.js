const TMDB_PROXY = "/api/tmdb";
const POSTER_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";

const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes for movie lists & details
const GENRE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours for genre list

const cache = new Map();
const pending = new Map();

function buildCacheKey(endpoint, params = {}) {
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  const qs = new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}

async function fetchJson(endpoint, params = {}, ttlMs = DEFAULT_TTL_MS) {
  const key = buildCacheKey(endpoint, params);
  const cached = cache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value;
  }

  if (pending.has(key)) {
    return pending.get(key);
  }

  const req = (async () => {
    const res = await fetch(`${TMDB_PROXY}/${key}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 429) {
        const retry = res.headers.get("Retry-After");
        throw new Error(
          retry
            ? `TMDB rate limit reached. Try again in ${retry}s.`
            : data.message || "TMDB rate limit reached. Please wait a moment."
        );
      }
      throw new Error(data.message || `Request failed (${res.status}).`);
    }
    cache.set(key, { value: data, expiresAt: Date.now() + ttlMs });
    return data;
  })().finally(() => {
    pending.delete(key);
  });

  pending.set(key, req);
  return req;
}

/** Normalize a raw TMDB movie into the shared app shape. */
export function normalizeMovie(raw, idToName = {}) {
  const year = raw.release_date ? Number(raw.release_date.slice(0, 4)) || null : null;
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((g) => g.name).filter(Boolean)
    : (raw.genre_ids ?? []).map((gid) => idToName[gid]).filter(Boolean);

  return {
    id: raw.id,
    title: raw.title || raw.name || "Untitled",
    year,
    genres,
    rating: typeof raw.vote_average === "number" ? Number(raw.vote_average.toFixed(1)) : 0,
    overview: raw.overview || "No overview available.",
    poster: raw.poster_path ? `${POSTER_BASE}${raw.poster_path}` : null,
    backdrop: raw.backdrop_path ? `${BACKDROP_BASE}${raw.backdrop_path}` : null,
    votes: raw.vote_count ?? 0,
  };
}

/** Fetch official TMDB movie genres as [{ id, name }] sorted by name. */
export async function getGenres() {
  const data = await fetchJson("genre/movie/list", {}, GENRE_TTL_MS);
  const list = Array.isArray(data.genres) ? data.genres : [];
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

/** Build cached { idToName, nameToId } lookup maps from TMDB genres. */
export async function getGenreMap() {
  const genres = await getGenres();
  const idToName = {};
  const nameToId = {};
  for (const g of genres) {
    idToName[g.id] = g.name;
    nameToId[g.name] = g.id;
  }
  return { idToName, nameToId };
}

async function normalizeList(results = []) {
  const { idToName } = await getGenreMap().catch(() => ({ idToName: {} }));
  return results.map((m) => normalizeMovie(m, idToName));
}

export async function getTrendingWorld() {
  const data = await fetchJson("trending/movie/week");
  return normalizeList(data.results);
}

export async function getTrendingIndia() {
  const data = await fetchJson("discover/movie", {
    with_origin_country: "IN",
    sort_by: "popularity.desc",
  });
  return normalizeList(data.results);
}

export async function getMoviesByGenre(id, extraParams = {}) {
  const data = await fetchJson("discover/movie", {
    with_genres: id,
    sort_by: "popularity.desc",
    ...extraParams,
  });
  return normalizeList(data.results);
}

export async function getMovieDetails(id) {
  const raw = await fetchJson(`movie/${id}`);
  return {
    ...normalizeMovie(raw),
    runtime: raw.runtime ?? null,
    tagline: raw.tagline || "",
  };
}

export async function getSimilar(id) {
  const data = await fetchJson(`movie/${id}/recommendations`);
  return normalizeList(data.results);
}

export async function getFeatured() {
  const list = await getTrendingWorld();
  return (
    list.find((m) => m.poster && m.backdrop && m.overview !== "No overview available.") ||
    list[0] ||
    null
  );
}

export async function discoverMovies(params = {}) {
  const data = await fetchJson("discover/movie", params);
  return normalizeList(data.results);
}

export async function searchTmdbMovies(query) {
  const data = await fetchJson("search/movie", { query, include_adult: "false" });
  return normalizeList(data.results);
}

export function clearTmdbCache() {
  cache.clear();
}

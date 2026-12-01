# TMDB Integration Plan — Sonam Bajwa (`movie-app`)

## 1. Current State & Exploration Summary

- **Tech stack:** React 18 (`^18.3.1`), Vite 5 (`^5.4.11`), plain CSS (`src/styles.css`). No backend exists in the repo yet, though `vite.config.js` already proxies `/api` to `http://localhost:5000`.
- **Hardcoded / mock data locations:**
  - `src/sample.js`: 18 hardcoded movies (`RAW` / `MOVIES`, IDs `0`–`17`, `poster: null`) and derived `GENRES`.
  - `src/api.js`: `MOCK = import.meta.env.VITE_USE_MOCK !== "false"` serves filtered/sorted `MOVIES` in memory; `DECADES = [2020, 2010, 2000]`.
  - `src/App.jsx`: Hero uses `getTrending("World")[0]`; `genre` defaults to `"Drama"`; all rows/chips/watchlist pull from `src/api.js`.
  - `src/components/MovieRow.jsx`: `Poster` renders colored `hsl(...)` boxes when `movie.poster` is `null` and currently prepends `TMDB_IMG` to `movie.poster`.
  - `src/components/MovieModal.jsx`: Shows placeholder text `"IMDb rating loads from OMDb once the backend is connected."` and assumes `movie.votes` and `movie.rating` are always present.
  - `src/components/Browse.jsx`, `SearchBar.jsx`, `Login.jsx`, `Floaters.jsx`: Consume `api.js` / `featured.data`.

---

## 2. Detailed Implementation Plan

### 1. API Key Storage & Small Backend Proxy
Because the frontend is a client-side Vite app, any `VITE_*` variable would be compiled into browser JS and exposed publicly.

- **Proxy server (`server/index.js`):**
  - Create a lightweight Express server listening on `process.env.PORT || 5000` (matching `vite.config.js`'s `proxy: { "/api": "http://localhost:5000" }`).
  - Expose `GET /api/tmdb/*` (forwarding path and query string to `https://api.themoviedb.org/3/*`).
  - Read `TMDB_API_KEY` from `.env` via `dotenv` on the server only and attach `api_key` (and default `language` from `TMDB_LANGUAGE`) to upstream TMDB requests.
  - Handle errors cleanly:
    - Missing `TMDB_API_KEY`: return `500` JSON `{ message: "TMDB_API_KEY is not configured on the server." }`.
    - TMDB `429` (rate limit): forward `429` with `Retry-After` info and a clear message.
    - Other upstream errors / timeouts: forward appropriate HTTP status and JSON `{ message }`.
  - Add `/api/health` endpoint for quick verification.
- **Environment & Git safety:**
  - `.gitignore`: Ignore `node_modules`, `dist`, `.env`, `.env.local`, `.env.*.local`, `.DS_Store`, `*.log`.
  - `.env`: Holds `TMDB_API_KEY=`, `PORT=5000`, `TMDB_LANGUAGE=en-US` (untracked by Git).
  - `.env.example`: Committed template matching `.env` with instructions, never any real keys.
- **Scripts (`package.json`):**
  - Add `express`, `dotenv`, and `concurrently` (devDependency).
  - `"server": "node server/index.js"`
  - `"client": "vite"`
  - `"dev": "concurrently -n api,web -c blue,magenta \"npm run server\" \"npm run client\""`

---

### 2. TMDB Data Service (`src/services/tmdb.js`) & `src/api.js`
Create `src/services/tmdb.js` as the single TMDB client and normalizer module, exporting:

1. `getTrendingWorld()`
   - Calls `/api/tmdb/trending/movie/week`
   - Returns normalized array of trending movies worldwide.
2. `getTrendingIndia()`
   - Calls `/api/tmdb/discover/movie?with_origin_country=IN&sort_by=popularity.desc`
   - Returns normalized array of trending/popular Indian movies.
3. `getGenres()`
   - Calls `/api/tmdb/genre/movie/list`
   - Returns `[{ id, name }]` sorted alphabetically (and populates internal `genreIdToName` / `genreNameToId` maps).
4. `getMoviesByGenre(id)`
   - Calls `/api/tmdb/discover/movie?with_genres=${id}&sort_by=popularity.desc`
   - Returns normalized movie array.
5. `getMovieDetails(id)`
   - Calls `/api/tmdb/movie/${id}`
   - Returns normalized movie object enriched with detail fields (`runtime`, `tagline`, `votes`).
6. `getSimilar(id)`
   - Calls `/api/tmdb/movie/${id}/recommendations`
   - Returns normalized movie array (limited/sliced appropriately in the UI).
7. `getFeatured()`
   - Calls `getTrendingWorld()` and selects the highest-ranked movie that has both `poster` and `backdrop` and a non-empty `overview` (falling back to the first item).

**Adapting `src/api.js` for existing app features:**
Keep `src/api.js` as the facade used by components so existing imports stay clean, and wire its functions to `src/services/tmdb.js`:
- `getGenres()` → returns genre names (or objects via helper) from TMDB `/genre/movie/list`.
- `getTrending(scope)` → `"World"` uses `getTrendingWorld()`; `"India"` uses `getTrendingIndia()`.
- `getFeatured()` → re-exported for `App.jsx` hero.
- `getTopByGenre(genreName)` → resolves genre name → ID and queries `/discover/movie?with_genres={id}&sort_by=vote_average.desc&vote_count.gte=200`.
- `getPicked(genreNames)` → resolves genre names → IDs (`id1|id2`) and queries `/discover/movie?with_genres={ids}&sort_by=popularity.desc`.
- `getHiddenGems()` → queries `/discover/movie?vote_average.gte=7.5&vote_count.gte=100&vote_count.lte=1500&sort_by=vote_average.desc`.
- `searchMovies(q)` → queries `/search/movie?query={q}`.
- `browse({ q, genre, decade, minRating, sort })`:
  - When `q` is non-empty: calls `/search/movie?query={q}`, then applies `genre`, `decade`, `minRating`, and `sort` client-side.
  - When `q` is empty: calls `/discover/movie` with TMDB params (`with_genres`, `primary_release_date.gte` / `.lte` from `decade`, `vote_average.gte`, and `sort_by` mapped to `popularity.desc`, `vote_average.desc` with `vote_count.gte=100`, or `primary_release_date.desc`).
- `getMoviesByIds(ids)` → resolves each ID with `getMovieDetails(id)` via `Promise.allSettled` (resilient if one ID fails).
- `getDetails(movieOrId)` & `getSimilar(id)` → call `getMovieDetails(id)` and `getSimilar(id)`.

---

### 3. Normalized Movie Shape
Every TMDB movie returned by `src/services/tmdb.js` will pass through `normalizeMovie(raw, genreMap)`:

```js
{
  id: raw.id,
  title: raw.title || raw.name || "Untitled",
  year: raw.release_date ? Number(raw.release_date.slice(0, 4)) : null,
  genres: Array.isArray(raw.genres)
    ? raw.genres.map((g) => g.name)
    : (raw.genre_ids ?? []).map((gid) => genreMap[gid]).filter(Boolean),
  rating: typeof raw.vote_average === "number" ? Number(raw.vote_average.toFixed(1)) : 0,
  overview: raw.overview || "No overview available.",
  poster: raw.poster_path ? `https://image.tmdb.org/t/p/w500${raw.poster_path}` : null,
  backdrop: raw.backdrop_path ? `https://image.tmdb.org/t/p/w1280${raw.backdrop_path}` : null,
  votes: raw.vote_count ?? 0,
}
```

For `getMovieDetails(id)`, also include `runtime: raw.runtime ?? null` and `tagline: raw.tagline || ""`.

---

### 4. Component Changes & Loading / Error / Empty States
Preserve the existing layout, CSS theme, and UX while updating:

- **`src/App.jsx`:**
  - Replace `featured` (`getTrending("World")[0]`) with `getFeatured()`.
  - Add loading and error states for the "Featured this week" hero section and for the "Browse by genre" chips row.
  - Ensure `genre` selector for "Highest rated by genre" waits for/syncs with loaded TMDB genres (defaulting to `"Drama"` if present, else the first available genre).
  - Add loading, error, and empty states to the Watchlist view (`saved.loading`, `saved.error`, empty message).
- **`src/components/MovieRow.jsx`:**
  - `Poster`: Use `movie.poster` directly as `src` (remove the duplicate `TMDB_IMG` prefix since `poster` is now normalized as a full URL).
  - `MovieCard`: Safely format `year` (`movie.year ?? "—"`) and `rating` (`typeof movie.rating === "number" ? movie.rating.toFixed(1) : "—"`).
  - `MovieRow`: Already handles `loading`, `error`, and `empty`; ensure API/rate-limit errors surface clearly.
- **`src/components/MovieModal.jsx`:**
  - Call `getDetails(movie.id)` and `getSimilar(movie.id)`.
  - Display loading and error states for both the movie details request and the "More like this" row, plus an empty message when TMDB has no recommendations.
  - Replace the `"IMDb rating loads from OMDb once the backend is connected."` placeholder with real TMDB metadata (e.g., runtime, tagline, vote count), falling back to the initial card `movie` object while details load.
- **`src/components/Browse.jsx`:**
  - Show `state.error` cleanly when a browse/search request fails.
- **`src/components/SearchBar.jsx`:**
  - Guard missing `year` / `rating` in dropdown suggestions and show a brief error or empty handling cleanly.
- **`src/components/Login.jsx`:**
  - Handle loading/error state when fetching TMDB genres during signup.

---

### 5. Caching Strategy
Implement an in-memory cache + in-flight deduplication layer inside `src/services/tmdb.js`:
- **In-flight deduplication (`pending` `Map`):** Prevents duplicate concurrent fetches (e.g., `getGenres()` called simultaneously by multiple components or `getFeatured()` + `getTrendingWorld()`).
- **TTL Cache (`cache` `Map`):**
  - Genres (`/genre/movie/list`): cached for `24 hours` (and optionally mirrored to `sessionStorage`).
  - Trending, Discover, Search, Similar, and Movie Details: cached for `5 minutes` by full request path + query string.
- Switching between `World` and `India` tabs, re-opening a previously viewed movie modal, or re-selecting a genre will serve cached results immediately without hitting TMDB again until TTL expires.

---

### 6. Fallback UI for Missing Posters
In `Poster` (`src/components/MovieRow.jsx`):
- Maintain `const [failed, setFailed] = useState(false)` (reset whenever `movie.poster` changes).
- If `!movie.poster || failed`, render the existing styled placeholder box (`hsl(${(movie.id * 47) % 360} 14% 32%)` with `movie.title`).
- Otherwise render `<img className="poster" src={movie.poster} alt={movie.title} loading="lazy" onError={() => setFailed(true)} />`.

---

### 7. Watchlist & Like/Dislike Storage + Future Recommendation Engine
- **Current storage (`localStorage`):**
  - Stored per user in `localStorage` under `"cm_user"` via `src/api.js` and exposed through `WatchlistContext.jsx`:
    - `watchlist`: `number[]` (TMDB movie IDs)
    - `reactions`: `Record<number, 1 | -1>` (`1` = Like, `-1` = Dislike)
    - `genres`: `string[]` (selected favorite genre names)
  - Handle legacy sample IDs gracefully (e.g., if `getMoviesByIds` encounters invalid/old mock IDs `0..17` that fail lookup or are missing, ignore failed lookups without breaking the Watchlist view).
- **How this feeds a future recommendation engine:**
  1. **Seed-based recommendations:** Take recent liked (`1`) and watchlisted movie IDs and fetch `/movie/{id}/recommendations` + `/movie/{id}/similar`, scoring movies higher when recommended by multiple liked films.
  2. **Genre preference weights:** Build a dynamic genre weight vector (`+2` for liked movie genres, `+1` for watchlisted/selected genres, `-2` for disliked movie genres) and query `/discover/movie?with_genres=...`.
  3. **Negative filtering:** Exclude any movie ID with `reactions[id] === -1` (and optionally already-watched/saved items) from personalized rows.

---

### 8. Files to Be Created or Modified

**Create:**
- `plan.md` *(created)*
- `.env` *(created, gitignored)*
- `server/index.js` — Express proxy for `/api/tmdb/*`
- `src/services/tmdb.js` — TMDB API client, normalization, TTL cache, and deduplication

**Modify:**
- `.gitignore` *(updated if needed)*
- `.env.example` — Document `TMDB_API_KEY`, `PORT`, `TMDB_LANGUAGE`
- `package.json` — Add `express`, `dotenv`, `concurrently` and `server`/`dev` scripts
- `src/api.js` — Route data functions through `src/services/tmdb.js`
- `src/App.jsx` — Use `getFeatured()`, add hero/genres/watchlist loading & error states
- `src/components/MovieRow.jsx` — Direct `movie.poster` URL, `onError` fallback, safe `year`/`rating` formatting
- `src/components/MovieModal.jsx` — Use `getDetails` + `getSimilar`, loading/error/empty states, remove OMDb stub text
- `src/components/Browse.jsx` — Display API error state
- `src/components/SearchBar.jsx` — Safe `year`/`rating` formatting
- `src/components/Login.jsx` — Handle genre loading/error state
- `README.md` — Add TMDB API key setup, `.env` instructions, running steps, and summary/next steps

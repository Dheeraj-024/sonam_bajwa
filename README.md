# Sonam Bajwa – Movie Discovery

A React + Vite movie discovery app powered by live data and posters from the [TMDB API](https://developer.themoviedb.org), backed by a lightweight Express proxy so your API key stays off the client.

## Features
- **Featured this week** hero with quick Watchlist, Like/Dislike, and View details actions
- **Browse by genre** chips and **Highest rated by genre** selector using official TMDB genres
- **Trending** with **World** (`/trending/movie/week`) and **India** (`/discover/movie?with_origin_country=IN`) tabs
- **Picked for you** (based on selected favorite genres, hiding disliked movies) and **Hidden gems**
- **Search & Browse** with debounced suggestions, genre, decade, rating, and sort filters
- **Movie details modal** with runtime, TMDB rating, vote count, and **More like this** recommendations
- **Watchlist & Like/Dislike reactions** persisted in `localStorage`
- **Poster fallback** to styled title cards whenever a movie has no poster or an image fails to load

## Setup & Run

1. **Get a TMDB API key:**
   - Sign in or create an account at [themoviedb.org](https://www.themoviedb.org/).
   - Go to **Settings → API** (`https://www.themoviedb.org/settings/api`) and request a **Developer** API key (v3 API key or v4 Read Access Token).

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and paste your key into `TMDB_API_KEY=`:
   ```env
   TMDB_API_KEY=your_tmdb_api_key_here
   PORT=5001
   TMDB_LANGUAGE=en-US
   ```
   > `.env` is listed in `.gitignore` and will never be committed. Port `5001` avoids macOS AirPlay Receiver on port `5000`.

3. **Install dependencies and run:**
   ```bash
   npm install
   npm run dev
   ```
   This starts both the Express TMDB proxy (`http://localhost:5001`) and Vite dev server (`http://localhost:5173`).
   Sign in with any valid-looking email and a password of 4 or more characters.

## Build
```bash
npm run build     # builds frontend into dist/
npm run preview   # previews production build
```

## Deploying on Vercel
This repo includes Vercel Serverless Functions (`api/tmdb.js` and `api/health.js`) and `vercel.json` so `/api/tmdb/*` works in production without exposing your key.

1. In your Vercel project dashboard, go to **Settings → Environment Variables**.
2. Add `TMDB_API_KEY` (your TMDB v3 key or v4 token) and optionally `TMDB_LANGUAGE=en-US`.
3. Keep Framework Preset as **Vite**, Build Command as `npm run build`, and Output Directory as `dist`.
4. Commit and push to `main` — Vercel will deploy both the Vite frontend and the `/api/tmdb/*` serverless proxy.

## Project Structure
```text
server/
  index.js                 Express proxy for /api/tmdb/* (keeps TMDB_API_KEY server-side)
src/
  services/tmdb.js         TMDB endpoints, normalizeMovie(), TTL cache & deduplication
  api.js                   App data facade + localStorage auth, watchlist, and reactions
  App.jsx                  Pages, hero, rows, navigation history, toast, floating buttons
  WatchlistContext.jsx     Shared watchlist and like/dislike state
  hooks/useFetch.js        Async data loader and debounce hook
  components/              Login, SearchBar, Browse, MovieRow, MovieModal,
                           Reactions, GenreChips, Floaters
  styles.css
```

## Credits
This product uses the TMDB API but is not endorsed or certified by TMDB.

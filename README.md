# Movie recommendations: frontend prototype

A React + Vite frontend for a movie discovery site. It runs on built-in sample data, so it works with no backend. The backend (Express, TMDB, MongoDB) comes later.

## Features
- Search with debounced suggestions and a full results page
- Browse with filters (genre, decade, rating) and sorting
- Trending (World / India), Picked for you, Hidden gems, Highest rated by genre
- Watchlist, like and dislike, movie details popup with "More like this"
- Back and forward buttons, toasts, floating buttons and faint floating-poster background

## Run it
```bash
npm install
npm run dev
```
Open the address Vite prints (usually http://localhost:5173).
Sign in with any valid-looking email and a password of 4 or more characters.

## Build
```bash
npm run build     # output goes to dist/
npm run preview
```

## Project structure
```
src/
  api.js                 all data access (sample data now, Express routes later)
  sample.js              18 sample movies
  App.jsx                pages, header, navigation history, toast, floating buttons
  WatchlistContext.jsx   watchlist and reactions shared state
  hooks/useFetch.js      data loading hook and debounce
  components/            Login, SearchBar, Browse, MovieRow, MovieModal,
                         Reactions, GenreChips, Floaters
  styles.css
```

## Connecting the backend later
1. Copy `.env.example` to `.env` and set `VITE_USE_MOCK=false`.
2. Run your Express server on port 5000. Vite proxies `/api` to it in dev (see `vite.config.js`).
3. Implement the routes below. Each function in `src/api.js` lists the route it calls.

```
GET  /api/genres
GET  /api/movies/trending?scope=world|india
GET  /api/movies/hidden-gems
GET  /api/movies/top?genre=
GET  /api/movies/picked?genres=a,b
GET  /api/movies/search?q=
GET  /api/movies/browse?q=&genre=&decade=&minRating=&sort=popularity|rating|year
GET  /api/movies/by-ids?ids=1,2
GET  /api/movies/:id            (TMDB details plus imdbRating from OMDb)
GET  /api/movies/:id/similar
POST /api/auth/signup | /api/auth/login | /api/auth/logout
GET  /api/auth/me
POST /api/me/genres | /api/me/watchlist | /api/me/reactions
```
Movies are shaped like `{ id, title, year, genres[], rating, votes, popularity, overview, poster }`, with genres as names and `poster` as a TMDB path such as `/abc123.jpg`.

## Notes
- Sample ratings and vote counts are rough examples, not real values.
- The posters are generated placeholders until the backend sends real `poster` paths.
- Login in this prototype is a placeholder kept in localStorage. The real version should use bcrypt and a JWT in an httpOnly cookie.
- The app name is the `APP_NAME` constant in `src/App.jsx` (also set the `<title>` in `index.html`).

## Credits
This product uses the TMDB API but is not endorsed or certified by TMDB. Add the TMDB logo on an About or Credits page when you use real TMDB data.

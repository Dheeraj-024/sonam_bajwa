import { useEffect, useRef, useState } from "react";
import { getSession, logout, saveGenres, toggleWatchlist, setReaction, getMoviesByIds, getGenres, getFeatured, getTrending, getPicked, getHiddenGems, getTopByGenre } from "./api.js";
import { useFetch } from "./hooks/useFetch.js";
import { WatchlistCtx } from "./WatchlistContext.jsx";
import Login from "./components/Login.jsx";
import SearchBar from "./components/SearchBar.jsx";
import MovieRow, { MovieCard, Poster } from "./components/MovieRow.jsx";
import MovieModal from "./components/MovieModal.jsx";
import Floaters from "./components/Floaters.jsx";
import Reactions from "./components/Reactions.jsx";
import GenreChips from "./components/GenreChips.jsx";
import Browse, { DEFAULT_FILTERS } from "./components/Browse.jsx";

const APP_NAME = "Sonam Bajwa"; // change the project name here

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking the session
  // Page history (home | browse | watchlist) so the back and forward buttons work
  const [hist, setHist] = useState({ items: [{ view: "home", filters: DEFAULT_FILTERS }], i: 0 });
  const { view, filters } = hist.items[hist.i];
  // Movie popup history, so "More like this" can step back and forward too
  const [mh, setMh] = useState({ items: [], i: -1 });
  const selected = mh.items[mh.i] ?? null;
  const [scope, setScope] = useState("World");
  const [genre, setGenre] = useState("Drama");

  const [toast, setToast] = useState(null);
  const [showTop, setShowTop] = useState(false);
  const timer = useRef();
  const [still, setStill] = useState(() => { try { return localStorage.getItem("cm_still") === "1"; } catch { return false; } });
  const toggleStill = () => setStill((v) => { try { localStorage.setItem("cm_still", v ? "0" : "1"); } catch {} return !v; });

  useEffect(() => { getSession().then(setUser); }, []);
  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 500);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const ug = user?.genres ?? [];
  const wl = user?.watchlist ?? [];
  const genres = useFetch(getGenres, []);
  const featured = useFetch(getFeatured, []);
  const trending = useFetch(() => getTrending(scope), [scope]);
  const picked = useFetch(() => (ug.length ? getPicked(ug) : Promise.resolve([])), [ug.join(",")]);
  const gems = useFetch(getHiddenGems, []);
  const top = useFetch(() => getTopByGenre(genre), [genre]);
  const saved = useFetch(() => (wl.length ? getMoviesByIds(wl) : Promise.resolve([])), [wl.join(",")]);

  useEffect(() => {
    if (genres.data?.length && !genres.data.includes(genre)) {
      setGenre(genres.data[0]);
    }
  }, [genres.data, genre]);

  if (user === undefined) return <p className="sub" style={{ padding: 20 }}>Loading…</p>;
  if (!user) return <><Floaters movies={trending.data} still={still} /><Login onAuth={setUser} appName={APP_NAME} /></>;

  const clamp = (h, d) => ({ ...h, i: Math.min(Math.max(h.i + d, 0), h.items.length - 1) });
  const go = (v, f = {}) => {
    window.scrollTo(0, 0);
    if (v === view && v !== "browse") return;
    setHist((h) => ({ items: [...h.items.slice(0, h.i + 1), { view: v, filters: { ...DEFAULT_FILTERS, ...f } }], i: h.i + 1 }));
  };
  const setFilters = (f) => setHist((h) => ({ ...h, items: h.items.map((e, k) => (k === h.i ? { ...e, filters: f } : e)) }));
  const step = (d) => { setHist((h) => clamp(h, d)); window.scrollTo(0, 0); };
  const openMovie = (m) => setMh((h) => (h.i < 0 ? { items: [m], i: 0 } : { items: [...h.items.slice(0, h.i + 1), m], i: h.i + 1 }));
  const closeMovie = () => setMh({ items: [], i: -1 });
  const toggleGenre = async (g) => setUser(await saveGenres(user, ug.includes(g) ? ug.filter((x) => x !== g) : [...ug, g]));
  const show = (msg, id) => { clearTimeout(timer.current); setToast({ msg, id }); timer.current = setTimeout(() => setToast(null), 3000); };
  const toggleSaved = async (id, quiet) => {
    const was = wl.includes(id);
    setUser(await toggleWatchlist(user, id));
    if (!quiet) show(was ? "Removed from watchlist" : "Added to watchlist", id);
  };
  const reactions = user.reactions ?? {};
  const react = async (id, v) => setUser(await setReaction(user, id, v));
  const pickedVisible = { ...picked, data: picked.data?.filter((m) => reactions[m.id] !== -1) }; // hide disliked movies
  const f = featured.data;

  return (
    <WatchlistCtx.Provider value={{ ids: wl, toggle: toggleSaved, reactions, react }}>
      <Floaters movies={trending.data} still={still} />
      <header>
        <button className="logo brand" onClick={() => go("home")}>{APP_NAME}</button>
        <div className="steps">
          <button className="step" aria-label="Back" disabled={hist.i === 0} onClick={() => step(-1)}>‹</button>
          <button className="step" aria-label="Forward" disabled={hist.i === hist.items.length - 1} onClick={() => step(1)}>›</button>
        </div>
        <nav className="nav">
          {[["home", "Home"], ["browse", "Browse"], ["watchlist", `Watchlist${wl.length ? ` (${wl.length})` : ""}`]].map(([v, label]) => (
            <button key={v} aria-current={view === v ? "page" : undefined} onClick={() => go(v, v === "browse" ? {} : undefined)}>{label}</button>
          ))}
        </nav>
        <SearchBar onSubmit={(q) => go("browse", { q })} onOpen={openMovie} />
        <button className="ghost" onClick={async () => { await logout(); setUser(null); }}>Log out</button>
      </header>

      <main>
        <div key={view} className="view">
        {view === "browse" && <Browse filters={filters} setFilters={setFilters} genres={genres.data} onOpen={openMovie} />}

        {view === "watchlist" && (
          <>
            <h2 style={{ marginTop: 0 }}>Your watchlist</h2>
            {wl.length > 0 && saved.loading ? <p className="sub">Loading watchlist…</p>
              : saved.error ? <p className="err">{saved.error}</p>
              : saved.data?.length ? <div className="grid">{saved.data.map((m) => <MovieCard key={m.id} movie={m} onOpen={openMovie} />)}</div>
              : <p className="sub">Nothing saved yet. Use the + on any movie to add it here.</p>}
          </>
        )}

        {view === "home" && (
          <>
            {featured.loading ? (
              <section className="feature">
                <div>
                  <p className="sub">Featured this week</p>
                  <p className="sub">Loading featured movie…</p>
                </div>
              </section>
            ) : featured.error ? (
              <section className="feature">
                <div>
                  <p className="sub">Featured this week</p>
                  <p className="err">{featured.error}</p>
                </div>
              </section>
            ) : f && (
              <section className="feature">
                <div>
                  <p className="sub">Featured this week</p>
                  <h1>{f.title}</h1>
                  <p className="sub">
                    {f.year ?? "—"} · {f.genres?.length ? f.genres.join(", ") : "Movie"} · ★ {typeof f.rating === "number" ? f.rating.toFixed(1) : "—"}
                  </p>
                  <p>{f.overview}</p>
                  <button className="solid" onClick={() => openMovie(f)}>View details</button>{" "}
                  <button className="ghost" onClick={() => toggleSaved(f.id)}>{wl.includes(f.id) ? "✓ In watchlist" : "+ Watchlist"}</button>
                  <div className="actions"><Reactions id={f.id} /></div>
                </div>
                <Poster movie={f} />
              </section>
            )}

            <p className="sub" style={{ marginTop: 28 }}>Browse by genre</p>
            {genres.loading ? <p className="sub">Loading genres…</p>
              : genres.error ? <p className="err">{genres.error}</p>
              : <div className="chips">{genres.data?.map((g) => <button key={g} className="chip" onClick={() => go("browse", { genre: g })}>{g}</button>)}</div>}

            <MovieRow id="trending" title="Trending" sub="What people are watching right now" state={trending} onOpen={openMovie}
              onViewAll={() => go("browse", { sort: "popularity" })}
              extra={<div className="tabs">{["World", "India"].map((s) => <button key={s} className={"chip" + (scope === s ? " on" : "")} aria-pressed={scope === s} onClick={() => setScope(s)}>{s}</button>)}</div>} />
            <MovieRow title="Picked for you" sub="Choose your favourite genres to personalise this row" state={pickedVisible} onOpen={openMovie} empty="Select a genre to see picks."
              extra={genres.data && <GenreChips genres={genres.data} selected={ug} onToggle={toggleGenre} />} />
            <MovieRow title="Hidden gems" sub="Rated highly, but few people have seen them" state={gems} onOpen={openMovie} />
            <MovieRow title="Highest rated by genre" sub="Best rated in the genre you choose" state={top} onOpen={openMovie}
              onViewAll={() => go("browse", { genre, sort: "rating" })}
              extra={genres.data && <select className="chip" aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)}>{genres.data.map((g) => <option key={g}>{g}</option>)}</select>} />
          </>
        )}

        </div>
        <p className="foot">This product uses the TMDB API but is not endorsed or certified by TMDB. (Add the TMDB logo on an About page.) <button className="link" onClick={toggleStill}>{still ? "Turn on" : "Turn off"} background motion</button></p>
      </main>

      <div className="fab">
        {wl.length > 0 && view !== "watchlist" && <button className="pill" onClick={() => go("watchlist")}>Watchlist · {wl.length}</button>}
        {showTop && <button className="round" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>}
      </div>
      {toast && <div className="toast" role="status">{toast.msg}<button onClick={() => { toggleSaved(toast.id, true); setToast(null); }}>Undo</button></div>}

      {selected && <MovieModal movie={selected} onClose={closeMovie} onOpen={openMovie} onStep={(d) => setMh((h) => clamp(h, d))} canBack={mh.i > 0} canForward={mh.i < mh.items.length - 1} />}
    </WatchlistCtx.Provider>
  );
}

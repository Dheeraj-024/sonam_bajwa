import { browse, DECADES } from "../api.js";
import { useFetch } from "../hooks/useFetch.js";
import { MovieCard } from "./MovieRow.jsx";

export const DEFAULT_FILTERS = { q: "", genre: "", decade: "", minRating: 0, sort: "popularity" };

// Used for search results, "View all" links and genre browsing.
export default function Browse({ filters: f, setFilters, genres, onOpen }) {
  const set = (patch) => setFilters({ ...f, ...patch });
  const state = useFetch(() => browse(f), [JSON.stringify(f)]);
  const dirty = JSON.stringify(f) !== JSON.stringify(DEFAULT_FILTERS);
  const Sel = ({ label, k, children }) => (
    <label>{label}<select value={f[k]} onChange={(e) => set({ [k]: e.target.value })}>{children}</select></label>
  );
  return (
    <>
      <h2 style={{ marginTop: 0 }}>{f.q ? `Results for “${f.q}”` : f.genre ? f.genre : "Browse movies"}</h2>
      <div className="filters">
        <Sel label="Genre" k="genre"><option value="">All genres</option>{genres?.map((g) => <option key={g}>{g}</option>)}</Sel>
        <Sel label="Decade" k="decade"><option value="">Any</option>{DECADES.map((d) => <option key={d} value={d}>{d}s</option>)}</Sel>
        <Sel label="Rating" k="minRating"><option value={0}>Any</option>{[6, 7, 8].map((r) => <option key={r} value={r}>{r}+</option>)}</Sel>
        <Sel label="Sort by" k="sort"><option value="popularity">Popularity</option><option value="rating">Rating</option><option value="year">Newest</option></Sel>
        {dirty && <button className="link" onClick={() => setFilters(DEFAULT_FILTERS)}>Reset</button>}
      </div>
      {state.loading ? <p className="sub">Loading…</p>
        : state.error ? <p className="err">{state.error}</p>
        : state.data?.length ? (<><p className="sub">{state.data.length} movies</p><div className="grid">{state.data.map((m) => <MovieCard key={m.id} movie={m} onOpen={onOpen} />)}</div></>)
        : <p className="sub">No movies match these filters. Try removing one.</p>}
    </>
  );
}

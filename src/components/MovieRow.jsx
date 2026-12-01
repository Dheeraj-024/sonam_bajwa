import { useWatchlist } from "../WatchlistContext.jsx";

const TMDB_IMG = "https://image.tmdb.org/t/p/w500";

export function Poster({ movie }) {
  if (movie.poster) return <img className="poster" src={TMDB_IMG + movie.poster} alt={movie.title} loading="lazy" />;
  const hue = (movie.id * 47) % 360; // placeholder until the backend sends poster paths
  return <div className="poster" style={{ background: `hsl(${hue} 14% 32%)` }}>{movie.title}</div>;
}

export function MovieCard({ movie, onOpen }) {
  const { ids, toggle } = useWatchlist();
  const saved = ids.includes(movie.id);
  return (
    <div className="card">
      <button className="cardbtn" onClick={() => onOpen(movie)}>
        <Poster movie={movie} />
        <div className="meta"><b>{movie.title}</b><span>{movie.year} · ★ {movie.rating.toFixed(1)}</span></div>
      </button>
      <button className={"save" + (saved ? " on" : "")} aria-pressed={saved} aria-label={saved ? "Remove from watchlist" : "Add to watchlist"} onClick={() => toggle(movie.id)}>{saved ? "✓" : "+"}</button>
    </div>
  );
}

export default function MovieRow({ id, title, sub, state, onOpen, onViewAll, extra, empty = "Nothing here yet." }) {
  const { data, loading, error } = state;
  return (
    <section id={id}>
      <div className="rowhead"><h2>{title}</h2>{onViewAll && <button className="link" onClick={onViewAll}>View all</button>}</div>
      <p className="sub">{sub}</p>
      {extra}
      {loading && !data ? <p className="sub">Loading…</p>
        : error ? <p className="err">{error}</p>
        : data?.length ? <div className="row">{data.map((m) => <MovieCard key={m.id} movie={m} onOpen={onOpen} />)}</div>
        : <p className="sub">{empty}</p>}
    </section>
  );
}

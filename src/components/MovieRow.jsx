import { useEffect, useState } from "react";
import { useWatchlist } from "../WatchlistContext.jsx";

export function Poster({ movie }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [movie?.poster]);

  if (movie?.poster && !failed) {
    return (
      <img
        className="poster"
        src={movie.poster}
        alt={movie.title}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  const hue = ((Number(movie?.id) || 0) * 47) % 360;
  return (
    <div className="poster" style={{ background: `hsl(${hue} 14% 32%)` }}>
      {movie?.title || "Untitled"}
    </div>
  );
}

export function MovieCard({ movie, onOpen }) {
  const { ids, toggle } = useWatchlist();
  const saved = ids.includes(movie.id);
  const year = movie.year ?? "—";
  const rating = typeof movie.rating === "number" ? movie.rating.toFixed(1) : "—";

  return (
    <div className="card">
      <button className="cardbtn" onClick={() => onOpen(movie)}>
        <Poster movie={movie} />
        <div className="meta">
          <b>{movie.title}</b>
          <span>{year} · ★ {rating}</span>
        </div>
      </button>
      <button
        className={"save" + (saved ? " on" : "")}
        aria-pressed={saved}
        aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
        onClick={() => toggle(movie.id)}
      >
        {saved ? "✓" : "+"}
      </button>
    </div>
  );
}

export default function MovieRow({ id, title, sub, state, onOpen, onViewAll, extra, empty = "Nothing here yet." }) {
  const { data, loading, error } = state;
  return (
    <section id={id}>
      <div className="rowhead">
        <h2>{title}</h2>
        {onViewAll && <button className="link" onClick={onViewAll}>View all</button>}
      </div>
      <p className="sub">{sub}</p>
      {extra}
      {loading ? <p className="sub">Loading…</p>
        : error ? <p className="err">{error}</p>
        : data?.length ? <div className="row">{data.map((m) => <MovieCard key={m.id} movie={m} onOpen={onOpen} />)}</div>
        : <p className="sub">{empty}</p>}
    </section>
  );
}

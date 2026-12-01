import { useEffect } from "react";
import { getDetails, getSimilar } from "../api.js";
import { useFetch } from "../hooks/useFetch.js";
import { Poster, MovieCard } from "./MovieRow.jsx";
import Reactions from "./Reactions.jsx";
import { useWatchlist } from "../WatchlistContext.jsx";

export default function MovieModal({ movie, onClose, onOpen, onStep, canBack, canForward }) {
  const details = useFetch(() => getDetails(movie.id), [movie.id]);
  const similar = useFetch(() => getSimilar(movie.id), [movie.id]);
  const { ids, toggle } = useWatchlist();
  const m = details.data ?? movie;
  const rating = typeof m.rating === "number" ? m.rating.toFixed(1) : "—";
  const votes = typeof m.votes === "number" ? m.votes.toLocaleString() : "0";
  const metaParts = [
    m.genres?.length ? m.genres.join(", ") : null,
    m.runtime ? `${m.runtime} min` : null,
  ].filter(Boolean);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={m.title} onClick={(e) => e.stopPropagation()}>
        {(canBack || canForward) && (
          <div className="mnav">
            <button className="step" aria-label="Previous movie" disabled={!canBack} onClick={() => onStep(-1)}>‹</button>
            <button className="step" aria-label="Next movie" disabled={!canForward} onClick={() => onStep(1)}>›</button>
          </div>
        )}
        <div className="mtop">
          <Poster movie={m} />
          <div>
            <h2 style={{ marginTop: 0 }}>{m.title}{m.year ? ` (${m.year})` : ""}</h2>
            {metaParts.length > 0 && <p className="sub">{metaParts.join(" · ")}</p>}
            {m.tagline && <p className="sub"><em>{m.tagline}</em></p>}
            <p>{m.overview}</p>
            <p><b>TMDB ★ {rating}</b> · {votes} votes</p>
            {details.loading && <p className="sub">Loading full details…</p>}
            {details.error && <p className="err">{details.error}</p>}
            <div className="actions">
              <Reactions id={m.id} />
              <button className="ghost" onClick={() => toggle(m.id)}>
                {ids.includes(m.id) ? "✓ In watchlist" : "+ Watchlist"}
              </button>
            </div>
          </div>
        </div>
        <h3>More like this</h3>
        {similar.loading ? <p className="sub">Loading…</p>
          : similar.error ? <p className="err">{similar.error}</p>
          : similar.data?.length ? <div className="row">{similar.data.map((x) => <MovieCard key={x.id} movie={x} onOpen={onOpen} />)}</div>
          : <p className="sub">No recommendations found for this movie yet.</p>}
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

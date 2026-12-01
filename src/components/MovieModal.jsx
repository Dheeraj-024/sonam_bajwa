import { useEffect } from "react";
import { getDetails, getSimilar } from "../api.js";
import { useFetch } from "../hooks/useFetch.js";
import { Poster, MovieCard } from "./MovieRow.jsx";
import Reactions from "./Reactions.jsx";
import { useWatchlist } from "../WatchlistContext.jsx";

export default function MovieModal({ movie, onClose, onOpen, onStep, canBack, canForward }) {
  const details = useFetch(() => getDetails(movie), [movie.id]);
  const similar = useFetch(() => getSimilar(movie.id), [movie.id]);
  const { ids, toggle } = useWatchlist();
  const imdb = details.data?.imdbRating;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={movie.title} onClick={(e) => e.stopPropagation()}>
        {(canBack || canForward) && (
          <div className="mnav">
            <button className="step" aria-label="Previous movie" disabled={!canBack} onClick={() => onStep(-1)}>‹</button>
            <button className="step" aria-label="Next movie" disabled={!canForward} onClick={() => onStep(1)}>›</button>
          </div>
        )}
        <div className="mtop">
          <Poster movie={movie} />
          <div>
            <h2 style={{ marginTop: 0 }}>{movie.title} ({movie.year})</h2>
            <p className="sub">{movie.genres.join(", ")}</p>
            <p>{movie.overview}</p>
            <p><b>TMDB ★ {movie.rating.toFixed(1)}</b> · {movie.votes.toLocaleString()} votes</p>
            <p className="sub">{imdb ? `IMDb ★ ${imdb}` : "IMDb rating loads from OMDb once the backend is connected."}</p>
            <div className="actions"><Reactions id={movie.id} /><button className="ghost" onClick={() => toggle(movie.id)}>{ids.includes(movie.id) ? "✓ In watchlist" : "+ Watchlist"}</button></div>
          </div>
        </div>
        <h3>More like this</h3>
        {similar.loading ? <p className="sub">Loading…</p>
          : <div className="row">{similar.data?.map((m) => <MovieCard key={m.id} movie={m} onOpen={onOpen} />)}</div>}
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

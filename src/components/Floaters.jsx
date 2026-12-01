import { Poster } from "./MovieRow.jsx";

// Faint posters drifting slowly behind the page. Purely decorative.
const SPOTS = [
  { l: 3, t: 10, w: 120, r: -6, d: 18, s: -3 },
  { l: 12, t: 54, w: 96, r: 5, d: 22, s: -9 },
  { l: 4, t: 78, w: 130, r: -3, d: 20, s: -6 },
  { l: 88, t: 8, w: 110, r: 6, d: 21, s: -12 },
  { l: 93, t: 46, w: 130, r: -5, d: 17, s: -2 },
  { l: 84, t: 74, w: 100, r: 4, d: 24, s: -8 },
  { l: 24, t: 20, w: 84, r: 7, d: 19, s: -5 },
  { l: 72, t: 28, w: 90, r: -7, d: 23, s: -14 },
];

export default function Floaters({ movies, still })  {
  if (!movies?.length) return null;
  return (
    <div className={"floaters" + (still ? " still" : "")} aria-hidden="true">
      {SPOTS.map((p, i) => (
        <div key={i} className="floater" style={{ left: `${p.l}%`, top: `${p.t}%`, width: p.w, "--r": `${p.r}deg`, "--d": `${p.d}s`, "--s": `${p.s}s` }}>
          <Poster movie={movies[i % movies.length]} />
        </div>
      ))}
    </div>
  );
}

import { useWatchlist } from "../WatchlistContext.jsx";

const Thumb = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
  </svg>
);

export default function Reactions({ id }) {
  const { reactions, react } = useWatchlist();
  const v = reactions[id];
  return (
    <span className="reactions">
      <button className={"rbtn like" + (v === 1 ? " on" : "")} aria-pressed={v === 1} onClick={() => react(id, 1)}><Thumb />Like</button>
      <button className={"rbtn dislike" + (v === -1 ? " on" : "")} aria-pressed={v === -1} onClick={() => react(id, -1)}><Thumb />Dislike</button>
    </span>
  );
}

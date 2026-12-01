export default function GenreChips({ genres, selected, onToggle }) {
  return (
    <div className="chips">
      {genres.map((g) => (
        <button key={g} className={"chip" + (selected.includes(g) ? " on" : "")} aria-pressed={selected.includes(g)} onClick={() => onToggle(g)}>{g}</button>
      ))}
    </div>
  );
}

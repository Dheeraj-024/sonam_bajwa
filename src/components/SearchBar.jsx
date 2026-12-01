import { useEffect, useState } from "react";
import { searchMovies } from "../api.js";
import { useDebounce } from "../hooks/useFetch.js";

// Suggestions are debounced by 300 ms. Enter (or "See all results") opens the Browse page.
export default function SearchBar({ onSubmit, onOpen }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const debounced = useDebounce(value.trim(), 300);

  useEffect(() => {
    if (!debounced) return setSuggestions([]);
    let live = true;
    searchMovies(debounced)
      .then((r) => live && setSuggestions(r.slice(0, 5)))
      .catch(() => live && setSuggestions([]));
    return () => { live = false; };
  }, [debounced]);

  const submit = () => { if (!value.trim()) return; setOpen(false); onSubmit(value.trim()); };

  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input placeholder="Search movies" aria-label="Search movies" value={value}
        onChange={(e) => { setValue(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === "Enter" ? submit() : e.key === "Escape" && setOpen(false)} />
      {open && value.trim() && suggestions.length > 0 && (
        <div className="sugg">
          {suggestions.map((m) => (
            <button key={m.id} onClick={() => { setOpen(false); onOpen(m); }}>
              {m.title}
              <span>{m.year ?? "—"} · ★ {typeof m.rating === "number" ? m.rating.toFixed(1) : "—"}</span>
            </button>
          ))}
          <button className="all" onClick={submit}>See all results</button>
        </div>
      )}
    </div>
  );
}

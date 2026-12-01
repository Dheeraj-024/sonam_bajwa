import { useState } from "react";
import { login, signup, getGenres } from "../api.js";
import { useFetch } from "../hooks/useFetch.js";
import GenreChips from "./GenreChips.jsx";

export default function Login({ onAuth, appName }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [picked, setPicked] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const genres = useFetch(getGenres, []);

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email) || pw.length < 4) return setErr("Enter a valid email and a password of at least 4 characters.");
    if (mode === "signup" && picked.length === 0) return setErr("Pick at least one favourite genre.");
    setBusy(true); setErr("");
    try { onAuth(mode === "login" ? await login(email, pw) : await signup(email, pw, picked)); }
    catch (e) { setErr(e.message); setBusy(false); }
  };
  const toggle = (g) => setPicked((p) => (p.includes(g) ? p.filter((x) => x !== g) : [...p, g]));

  return (
    <div className="panel">
      <div className="logo">{appName}</div>
      <p className="sub">{mode === "login" ? "Welcome back. Sign in to see your picks." : "Create an account and pick your favourite genres."}</p>
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
      {mode === "signup" && (
        genres.loading ? <p className="sub">Loading genres…</p>
          : genres.error ? <p className="err">{genres.error}</p>
          : genres.data && <GenreChips genres={genres.data} selected={picked} onToggle={toggle} />
      )}
      <div className="err">{err}</div>
      <button className="primary" disabled={busy} onClick={submit}>{mode === "login" ? "Sign in" : "Create account"}</button>
      <p className="sub" style={{ marginTop: 14 }}>
        {mode === "login" ? "New here? " : "Have an account? "}
        <button className="link" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErr(""); }}>{mode === "login" ? "Create account" : "Sign in"}</button>
      </p>
    </div>
  );
}

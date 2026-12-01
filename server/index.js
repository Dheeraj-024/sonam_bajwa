import "dotenv/config";
import express from "express";
import { getTmdbAuth, proxyTmdbRequest } from "./tmdbProxy.js";

const app = express();
const PORT = Number(process.env.PORT) || 5001;

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasTmdbKey: Boolean(getTmdbAuth()) });
});

app.get("/api/tmdb/*", async (req, res) => {
  const result = await proxyTmdbRequest(req.params[0] || "", req.query);
  for (const [k, v] of Object.entries(result.headers)) {
    res.set(k, v);
  }
  return res.status(result.status).json(result.body);
});

app.listen(PORT, () => {
  console.log(`TMDB proxy listening on http://localhost:${PORT}`);
});

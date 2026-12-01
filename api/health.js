import { getTmdbAuth } from "../server/tmdbProxy.js";

export default function handler(_req, res) {
  return res.status(200).json({ ok: true, hasTmdbKey: Boolean(getTmdbAuth()) });
}

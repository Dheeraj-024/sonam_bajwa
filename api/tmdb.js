import { proxyTmdbRequest } from "../server/tmdbProxy.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ message: "Method not allowed" });
  }

  const { path, ...query } = req.query;
  const subpath = Array.isArray(path) ? path.join("/") : path || "";
  const result = await proxyTmdbRequest(subpath, query);

  for (const [k, v] of Object.entries(result.headers)) {
    res.setHeader(k, v);
  }
  return res.status(result.status).json(result.body);
}

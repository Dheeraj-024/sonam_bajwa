import dns from "node:dns";

// Prefer IPv4 to avoid Node fetch stalls on dual-stack networks.
dns.setDefaultResultOrder("ipv4first");

const DEFAULT_LANGUAGE = process.env.TMDB_LANGUAGE || "en-US";
const TMDB_HOSTS = [
  process.env.TMDB_BASE_URL,
  "https://api.themoviedb.org/3",
  "https://api.tmdb.org/3",
].filter(Boolean);

let preferredBase = TMDB_HOSTS[0];

/** Read key dynamically from env; supports both v3 API keys and v4 Bearer tokens. */
export function getTmdbAuth() {
  const raw = (process.env.TMDB_API_KEY || "").trim();
  if (!raw || raw === "your_tmdb_api_key_here") return null;
  return { raw, isBearer: raw.includes(".") };
}

function buildUrl(base, subpath, query, auth) {
  const url = new URL(`${base}/${subpath}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  if (!url.searchParams.has("language")) {
    url.searchParams.set("language", DEFAULT_LANGUAGE);
  }
  if (!auth.isBearer) {
    url.searchParams.set("api_key", auth.raw);
  }
  return url;
}

async function fetchFromTmdb(subpath, query, auth) {
  const headers = { Accept: "application/json" };
  if (auth.isBearer) {
    headers.Authorization = `Bearer ${auth.raw}`;
  }

  const orderedBases = [preferredBase, ...TMDB_HOSTS.filter((b) => b !== preferredBase)];
  let lastErr;

  for (const base of orderedBases) {
    try {
      const res = await fetch(buildUrl(base, subpath, query, auth), {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      preferredBase = base;
      return res;
    } catch (err) {
      lastErr = err;
      if (err?.name === "TimeoutError") throw err;
    }
  }
  throw lastErr;
}

/** Forward a TMDB v3 request and return { status, headers, body }. */
export async function proxyTmdbRequest(subpath, query = {}) {
  const auth = getTmdbAuth();
  if (!auth) {
    return {
      status: 500,
      headers: {},
      body: {
        message: "TMDB_API_KEY is not configured. Add it to your environment variables and restart.",
      },
    };
  }

  if (!subpath || subpath.includes("..")) {
    return { status: 400, headers: {}, body: { message: "Invalid TMDB endpoint path." } };
  }

  try {
    const upstream = await fetchFromTmdb(subpath, query, auth);

    if (upstream.status === 429) {
      const retryAfter = upstream.headers.get("retry-after");
      return {
        status: 429,
        headers: retryAfter ? { "Retry-After": retryAfter } : {},
        body: { message: "TMDB rate limit reached. Please wait a moment and try again." },
      };
    }

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return {
        status: upstream.status,
        headers: {},
        body: { message: data.status_message || `TMDB request failed (${upstream.status}).` },
      };
    }

    return { status: 200, headers: {}, body: data };
  } catch (err) {
    const isTimeout = err?.name === "TimeoutError";
    return {
      status: isTimeout ? 504 : 502,
      headers: {},
      body: {
        message: isTimeout
          ? "TMDB request timed out. Please try again."
          : "Unable to reach TMDB right now.",
      },
    };
  }
}

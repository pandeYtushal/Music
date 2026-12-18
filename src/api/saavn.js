import axios from 'axios';
import { sanitizeSongList } from '../utils/library.js';
import { searchYouTube } from './youtube.js';

const ENDPOINTS = [
  import.meta.env?.VITE_SAAVN_API_URL,
  'https://saavn.dev/api',
  'https://jiosaavn-api-privatecvc2.vercel.app',
  'https://jiosaavn-api-nu.vercel.app',
  'https://jiosaavn-api-2-harsh-patel.vercel.app',
].filter(Boolean);

const REQUEST_TIMEOUT = 9000; // ms per individual endpoint request

// ── Response cache ────────────────────────────────────────────────────────────
const cache    = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const cacheGet = (key) => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) { cache.delete(key); return null; }
  return entry.data;
};

const cacheSet = (key, data) => {
  if (cache.size > 100) {
    // Evict oldest entry
    const oldest = [...cache.entries()].sort((a, b) => a[1].ts - b[1].ts)[0];
    if (oldest) cache.delete(oldest[0]);
  }
  cache.set(key, { data, ts: Date.now() });
};

// Give the primary a head start. Only a usable stream can win.
async function fetchWithFallback(path, params, signal) {
  signal?.throwIfAborted();
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal?.addEventListener('abort', stop, {once:true});
  let empty = false;
  try {
    return await Promise.any(ENDPOINTS.map(async (base, index) => {
      if (index) await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, index * 350);
        controller.signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(controller.signal.reason);
        }, {once:true});
      });
      const {data} = await axios.get(base + path, {
        params, timeout:REQUEST_TIMEOUT, signal:controller.signal,
      });
      controller.signal.throwIfAborted();
      const body = data?.data ?? data;
      const rows = body?.results ?? body;
      const list = Array.isArray(rows) ? rows : params.id && rows?.id ? [rows] : null;
      if (!list) throw new Error('Invalid response');
      if (!list.length) empty = true;
      const songs = sanitizeSongList(list, Infinity).filter(song =>
        song.downloadUrl.length && (!params.id || song.id === params.id));
      if (!songs.length) throw new Error('No playable songs');
      return songs.slice(0, params.limit ?? 1);
    }));
  } catch (error) {
    signal?.throwIfAborted();
    if (empty) return [];
    throw error;
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
  }
}

// ── In-flight deduplication ───────────────────────────────────────────────────
const inFlight = new Map();

const dedupe = (key, signal, factory) => {
  if (signal) return factory(); // independent cancellation per consumer
  if (inFlight.has(key)) return inFlight.get(key);
  const promise = factory().finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
};

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Search for songs by query string.
 * Automatically falls back to YouTube search if all Saavn endpoints fail.
 *
 * @param {string}      query
 * @param {object}      [opts]
 * @param {number}      [opts.limit=10]
 * @param {number}      [opts.page=1]
 * @param {AbortSignal} [opts.signal]   Caller abort signal (e.g. from React useEffect cleanup)
 */
export const searchSongs = async (query, { limit = 10, page = 1, signal } = {}) => {
  signal?.throwIfAborted();
  const q = String(query || '').trim().slice(0, 120);
  if (!q) return [];

  const clampedLimit = Math.min(50, Math.max(1, limit));
  const dedupeKey    = `search:${q}:${clampedLimit}:${page}`;

  const cached = cacheGet(dedupeKey);
  if (cached) return cached;

  return dedupe(dedupeKey, signal, async () => {
    let songs;
    let unavailable = false;
    try {
      songs = await fetchWithFallback('/search/songs', {query:q, limit:clampedLimit, page}, signal);
    } catch {
      signal?.throwIfAborted();
      unavailable = true;
    }
    if (!songs?.length) {
      try {
        songs = sanitizeSongList(await searchYouTube(q, signal), clampedLimit);
      } catch (error) {
        signal?.throwIfAborted();
        if (unavailable) throw error;
        return [];
      }
    }
    if (songs.length) cacheSet(dedupeKey, songs);
    return songs;
  });
};

export async function getSongById(id, { signal } = {}) {
  const key = 'song:' + id;
  if (cacheGet(key)) return cacheGet(key);
  return dedupe(key, signal, async () => {
    const [song] = await fetchWithFallback('/songs', {id}, signal);
    if (song) cacheSet(key, song);
    return song ?? null;
  });
}

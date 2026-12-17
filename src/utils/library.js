import { cleanText } from './text';
import { safeUrl } from './media';

const MAX_TEXT_LENGTH = 180;
const MAX_LIST_ITEMS = 50;
const MAX_PLAYLISTS = 30;
const MAX_PLAYLIST_SONGS = 100;
const VALID_REPEAT_MODES = new Set(['off', 'all', 'one']);
const VALID_QUALITIES = new Set(['48kbps', '96kbps', '160kbps', '320kbps']);

const clampText = (value, fallback = '') => cleanText(value, fallback).slice(0, MAX_TEXT_LENGTH);

const sanitizeMediaList = (items) => {
  if (!items) return [];

  if (typeof items === 'string') {
    const link = safeUrl(items);
    return link ? [{ quality: '500x500', link }] : [];
  }

  if (Array.isArray(items)) {
    return items
      .map(item => {
        if (typeof item === 'string') {
          const link = safeUrl(item);
          return link ? { quality: '', link } : null;
        }
        if (item && typeof item === 'object') {
          const link = safeUrl(item.link || item.url || item.href);
          return link ? { quality: clampText(item.quality), link } : null;
        }
        return null;
      })
      .filter(Boolean)
      .slice(0, 8);
  }

  if (typeof items === 'object') {
    const link = safeUrl(items.link || items.url || items.href);
    return link ? [{ quality: clampText(items.quality), link }] : [];
  }

  return [];
};

export const sanitizeSong = (song) => {
  if (!song || !song.id) return null;

  let artistStr = '';
  if (typeof song.primaryArtists === 'string') {
    artistStr = clampText(song.primaryArtists, '');
  } else if (typeof song.artists === 'string') {
    artistStr = clampText(song.artists, '');
  } else if (Array.isArray(song.primaryArtists)) {
    artistStr = song.primaryArtists.map(a => typeof a === 'object' ? a.name : a).filter(Boolean).join(', ');
  } else if (song.artists?.primary) {
    artistStr = Array.isArray(song.artists.primary)
      ? song.artists.primary.map(a => typeof a === 'object' ? a.name : a).filter(Boolean).join(', ')
      : String(song.artists.primary);
  }

  const rawImage = song.image || song.images || song.album?.image;
  const rawDownloadUrl = song.downloadUrl || song.download_url || song.downloadUrls || song.url || song.media_url;

  return {
    id: clampText(song.id),
    name: clampText(song.name || song.title, 'Unknown Song'),
    primaryArtists: clampText(artistStr, 'Unknown Artist'),
    label: clampText(song.label, ''),
    language: typeof song.language === 'string' ? song.language.slice(0, 30).toLowerCase() : '',
    duration: Number.isFinite(Number(song.duration)) ? Math.max(0, Number(song.duration)) : 0,
    album: song.album?.name ? { name: clampText(song.album.name) } : (typeof song.album === 'string' ? { name: clampText(song.album) } : null),
    image: sanitizeMediaList(rawImage),
    downloadUrl: sanitizeMediaList(rawDownloadUrl),
  };
};

export const sanitizeSongList = (songs, limit = MAX_LIST_ITEMS) => {
  if (!Array.isArray(songs)) return [];

  const seen = new Set();
  const sanitized = [];

  for (const song of songs) {
    const item = sanitizeSong(song);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    sanitized.push(item);
    if (sanitized.length >= limit) break;
  }

  return sanitized;
};

export const sanitizePlaylistName = (name) => clampText(name, 'Untitled Playlist').slice(0, 60);

export const createPlaylistId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `playlist_${crypto.randomUUID()}`;
  }

  return `playlist_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const sanitizePlaylists = (playlists) => {
  if (!Array.isArray(playlists)) return [];

  return playlists
    .map(playlist => ({
      id: clampText(playlist?.id || createPlaylistId()),
      name: sanitizePlaylistName(playlist?.name),
      image: safeUrl(playlist?.image),
      songs: sanitizeSongList(playlist?.songs, MAX_PLAYLIST_SONGS),
    }))
    .slice(0, MAX_PLAYLISTS);
};

export const sanitizeLibrary = (library = {}) => ({
  favorites: sanitizeSongList(library.favorites, MAX_LIST_ITEMS),
  recentlyPlayed: sanitizeSongList(library.recentlyPlayed, 100),
  playlists: sanitizePlaylists(library.playlists),
  autoplay: typeof library.autoplay === 'boolean' ? library.autoplay : true,
  shuffle: typeof library.shuffle === 'boolean' ? library.shuffle : false,
  repeatMode: VALID_REPEAT_MODES.has(library.repeatMode) ? library.repeatMode : 'off',
  quality: VALID_QUALITIES.has(library.quality) ? library.quality : '320kbps',
});

export const isSongAcceptable = (song) => {
  if (!song) return false;

  const name = (song.name || '').toLowerCase();
  const album = (song.album?.name || '').toLowerCase();
  const artists = (song.primaryArtists || song.label || '').toLowerCase();

  const badKeywords = [
    'bhakti', 'bhajan', 'aarti', 'mantra', 'chalisa', 'devotional',
    'hanuman', 'krishna', 'shiv ji', 'ganesh', 'shree ram', 'ram stuti',
    'stotra', 'stotram', 'stuti', 'sloka', 'slokam', 'chalisha',
    'bhagwan', 'katha', 'shlok', 'shloka', 'stuti'
  ];

  if (badKeywords.some(kw => name.includes(kw) || album.includes(kw) || artists.includes(kw))) {
    return false;
  }

  // Removed strict language filtering to allow regional songs to flow freely into recommendations

  return true;
};

// Preserve alternate versions and user history. Group matching recordings only for display.
export function uniqueRecordings(songs) {
  const seen = new Set();
  return songs.filter(song=>{
    const key = [song.name, song.primaryArtists, song.duration].join('|').toLowerCase().replace(/\s+/g,' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

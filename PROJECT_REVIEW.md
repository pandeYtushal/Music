# Meld project review

This is the original audit, not a live streaming benchmark. The findings below describe the pre-upgrade code.

**Follow-up:** Implemented queue retention, provider fallback, local ranking and statistics, library backups, settings, shared links, mobile controls and regression tests. Remaining checks include live provider availability, mobile device testing and listening tests for EQ and crossfade. The 6/3/1 mix is a target when enough distinct candidates exist; it is not a measured result.

## 1. Protect the queue and saved music

- **Long sessions:** In `src/components/Player.jsx`, Next appends up to 16 recommendations. In `src/store/usePlayerStore.js`, setCurrentVideo keeps the first 100 tracks and defaults to index zero if the selected song is missing. Retire played tracks before trimming. Test that after track 100, the first recommendation plays, the highlighted row matches it, and Next plays the second recommendation.
- **Library limits:** Playlist creation and persistence disagree. Only 30 playlists survive sanitization, and favorites are limited to 50 (`src/utils/library.js`). Enforce limits before accepting edits and explain them, or migrate large libraries to IndexedDB. Provide export and restore before changing storage.
- **Playback controls:** Let manually queued songs finish even with autoplay off. Use autoplay only to decide whether to extend the queue. Route keyboard seeking through the same provider-aware action as the scrubber. Test audio → YouTube → same audio and the reverse, including pause, volume and error recovery.
- **Shared songs:** `src/pages/SharedSong.jsx` reads a query ID even though the router also accepts a path ID. Resolve both formats, retain the provider and land on a playable page instead of the welcome screen. Offer a Play button when browser autoplay is blocked.

## 2. Make recommendations reflect listening

Today the player searches for the current artist, another artist from history, and a random time-of-day mood. It rewards matching artists, album and language. Recent history stores one row per song, so a quick skip and ten full listens can look identical.

1. Keep Recent as a unique list. Separately track actual listening seconds, completions, replays, saves and early skips locally, with clear/reset controls. Do not count stream failures as skips.
2. For new listeners, offer optional language and artist choices. In `src/pages/Home.jsx`, make All a multilingual mix instead of a Hindi query. Use the same preferences for Discover, Home and autoplay.
3. Try a ten-track sequence: six familiar matches, three related artists and one discovery. Avoid adjacent repeats of the same lead artist. Deduplicate across providers using normalized title, artist and approximate duration while preserving live versions and remixes.
4. Replace the blanket keyword exclusions in `isSongAcceptable` with listener feedback. For example, a song can be rejected just because an artist is named Krishna. Add “Less like this” and show why a track was selected.
5. Compare early skips, completions, saves per ten recommendations and unique artists against the current ranking. Start with fixed test histories for a new user, a bilingual listener and someone who skips one artist repeatedly.

## 3. Improve search and speed

- `src/api/saavn.js`: A fast empty response can beat a slower useful one. Prefer a playable match, stagger backup requests, and distinguish a genuine empty result from provider failure. Test empty-first, timeout and partial failure with mocked responses.
- `src/pages/Search.jsx`: Stop obsolete searches when typing continues without cancelling requests still needed by other consumers. Test transliterated and native-script names.
- `src/components/Mixes.jsx`: Eight title searches across four mirrors can mean 32 requests for a cold mix. Resolve curated tracks to stable provider IDs, cache them and limit concurrent fallbacks.
- `src/components/player/WaveSeek.jsx`: Avoid downloading audio again for visualization. Cache waveform peaks and use a simple seek bar on constrained connections.

## 4. Make the interface trustworthy

- `src/pages/StatsDashboard.jsx`: Remove placeholder artists, estimated minutes with a 12-minute minimum, and language-derived genre labels. Show an empty state until actual listening data exists.
- `src/pages/Settings.jsx`: Equalizer and crossfade save settings but do not affect playback. Hide or label unsupported controls until the active provider can apply them.
- `src/api/youtube.js`: Show unknown duration instead of a default four minutes until verified metadata arrives. Exclude unknown durations from exact queue totals.
- Mobile checks: test the queue, mini-player and full-screen controls at 320px, 390px, landscape and desktop with long bilingual titles. Check focus return after closing a sheet, touch targets, safe areas and keyboard overlap.

## 5. Keep changes safe

Extract ranking and queue transitions from the player into independently tested functions. Add the queue, persistence, search and sharing cases above to CI alongside lint and build. Update README.md and ARCHITECTURE.md to describe local Zustand storage and the actual provider configuration instead of obsolete Firebase setup.

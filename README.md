# Meld

React music player with multilingual discovery, local playlists, listening statistics and a responsive queue.

## Run locally

Use Node 22.14 or later. Run `npm ci`, then `npm run dev`. Open the address Vite prints.

No Firebase configuration or account is required. Optional client-visible variables in .env.local:

- VITE_SAAVN_API_URL — preferred compatible catalog API base URL without a trailing slash.
- VITE_YOUTUBE_API_KEY — optional browser-restricted YouTube API key. Vite embeds this in the public bundle; never use a private server credential.

The client contacts external catalog and streaming providers. Availability, metadata, audio quality and support for effects vary by provider. Search and recommendation queries are sent to providers. Profile, favorites, history and listening statistics are stored locally in the browser, not synchronized across devices. Export your library from Settings before clearing site data.

## Verification

Run `npm test`, `npm run lint` and `npm run build`. Use `npm run preview` to inspect the production build. Automated tests mock provider responses; verify real streaming separately.

## Contributing

Contributions are welcome. Feel free to open an issue or submit a pull request.

## License

This project is private. All rights reserved.

---

Built by Tushal Pandey

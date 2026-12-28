# Thirdline deployment

## Vercel read-only demo

Use the frontend directory as the Vercel project root. If this directory is its own Git repository, import its root. The tracked vercel.json selects npm run build:demo and the vercel-demo output directory. No API credentials, Python process or hosted database are needed for this configuration. Use Node 22.18+ or 24. The demo reads the matches, club list, dates and model metrics from matches.json. The manual refresh button is intentionally unavailable there.

Run npm ci once and npm run build:demo to build locally. Serve vercel-demo with a static HTTP server. Redeploy after running python -m backend.dashboard from the parent project to update the archive. Keep .env.local, private database files and credentials out of the web root and repository.

## Dynamic service

Local development continues to use Python and SQLite. A future public API needs production serving, a persistent store, and authenticated refresh. The loopback server and X-Thirdline header are for local use only. The existing private Worker export is built separately with npm run build.

## Club artwork

Club crest PNGs are sourced from [gmorison-aiio/club_logos](https://github.com/gmorison-aiio/club_logos) and matched to the normalized English club names. Club badges and trademarks belong to their respective owners. Check permissions before public use. Colours are UI accents based on club kits. Historical tables show the same current badge for each season.

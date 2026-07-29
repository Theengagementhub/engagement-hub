# The Engagement Hub

Activity planning, task tracking, mood pulse checks, customer satisfaction
logging, and a confidential concerns channel — for retail People & Culture teams.

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL it prints (usually http://localhost:5173).

## Build for production

```bash
npm run build
```

This creates a `dist/` folder with the static site, ready to deploy anywhere
(Vercel, Netlify, GitHub Pages, etc.)

## About data storage

This version saves data to each browser's `localStorage` (see
`src/lib/storage.js`). That means it works instantly with no setup, but data
is **local to each browser/device** — it will not sync between different
managers. For a true shared, multi-manager version, replace `storage.js`
with calls to a real backend (Supabase, Firebase, or your own API).

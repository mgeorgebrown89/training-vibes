# Rubio 1500m Training Plan

## Run with Docker (recommended)

```bash
docker compose up --build
```

Then open http://localhost:3000 in your browser.

To stop:
```bash
docker compose down
```

---

## Run locally without Docker

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

---

## Notes

- Checkbox progress is saved to `localStorage` in your browser.
- Data persists across restarts as long as you use the same browser profile.
- To reset all progress: open browser DevTools → Application → Local Storage → delete `training-checked`.

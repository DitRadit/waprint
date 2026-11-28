# Waprint

Campus printing management. Data is held in memory (no database), as the assignment requires.

- `api/`: Express REST API. Public: place an order (with document upload) and track it. Admin (login): CRUD for users, printers, print-jobs, payments, plus document download
- `web/`: Next.js + Tailwind. Home, order form, order tracking with QRIS, admin dashboard (admin forms are generated from `/api/schema`)

## Run locally
```bash
cd api && npm install && npm test && npm run dev      # http://localhost:4000
cd web && npm install && npm run dev                  # http://localhost:3000
```

## Admin login
Default for local dev: `admin` / `admin123`. Set `ADMIN_USER`, `ADMIN_PASSWORD` and `AUTH_SECRET` on the API (required when `NODE_ENV=production`).
Uploaded documents are saved in `api/uploads` (or `UPLOAD_DIR`). QRIS is a demo QR; the admin confirms payment under Pembayaran.

## Deploy to Azure for Students
1. API: Azure App Service (Node 20, Linux). Set `WEB_ORIGIN` to the web URL. Start command: `npm start`.
2. Web: a second App Service (Node 20) or Azure Static Web Apps. Build with `NEXT_PUBLIC_API_URL` set to the API URL, then `npm run build && npm start`.
3. Scaling demo: App Service plan > Scale up (vertical) / Scale out (horizontal). Each instance has its own memory, so data is not shared between instances.

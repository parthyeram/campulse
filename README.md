# CamPulse: campus complaint management

The project now has a visible vertical structure under `server/`, `public/`,
and `docs/`. See [docs/architecture.md](docs/architecture.md) for the map.
Run (Node 20.12+): `npm install`, copy `.env.example` to `.env`, set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters), then `npm start` and open http://localhost:3000.
For Gemini, also set the key and a model name your key supports.

When a student submits a report, Campulse tries AI providers in order: Gemini Vision, Groq vision, and Hugging Face image analysis. If those providers are unavailable or their keys are missing, the built-in manual rules classifier provides the final fallback. The source is shown in the AI triage result. On mobile, students can tap **Take photo** to open the device camera, or choose an existing image.

Accounts: students register themselves. Sign in as admin and use the Staff tab to add maintenance staff. There are no built-in accounts.
The app starts with an empty local data store. Accounts and complaints are created only through the application. If an old `data.json` exists from an earlier run, remove it before starting a clean deployment.

Campus buildings, coordinates, rooms, and dependency metadata are configured in `server/data/campus.js`. Complaint records are kept in `data.json` as local runtime storage and are not seeded.

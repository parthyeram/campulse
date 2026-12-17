# Campulse architecture

```text
campulse/
├── server/
│   ├── server.js
│   ├── routes/
│   ├── services/
│   ├── data/
│   └── utils/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── docs/
│   └── architecture.md
├── README.md
└── package.json
```

## Current migration note

`npm start` launches `server/server.js`, the single application entry point.
Supporting campus data, validation, AI boundaries, impact logic, and ghost
grouping live in their own modules under `server/`.

## Request flow

```text
Student
  ↓
public/index.html → /api/analyze
  ↓
server/services/ai.js (Gemini Vision or rules fallback)
  ↓
server/routes/complaints.js
  ↓
TrustFix verification → resolved complaint
```

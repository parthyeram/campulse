# Campulse — project structure

Campus complaint management platform for students, maintenance teams, and administrators.

## Product flow

1. Student signs in or registers.
2. Student reports an issue with description, photo, and location.
3. Rules + optional Gemini Vision classify the issue and estimate severity.
4. Campulse assigns a department and checks for duplicates.
5. Students can use **Me too** to increase the affected count.
6. Ripple Intelligence estimates people, rooms, and activities at risk.
7. Maintenance starts work and uploads repair proof.
8. Affected students verify the repair or reopen the complaint.
9. Ghost Detector groups repeated small reports as an early-warning signal.

## Vertical folder map

```text
campulse/
├── public/
│   └── index.html       # UI, responsive layout, role navigation, Leaflet/Chart.js views
├── server.js            # Express + Socket.IO API and business rules
├── package.json         # start script and runtime dependencies
├── package-lock.json    # locked dependency versions
├── README.md            # setup and demo notes
└── CAMPULSE_STRUCTURE.md # this visual project guide
```

## Backend sections in `server.js`

```text
Campus data
  ├── buildings, rooms, people, dependencies
  └── department classification rules

Persistence
  ├── data.json demo store
  ├── password hashing
  └── in-memory sessions

Intelligence
  ├── Gemini Vision adapter
  ├── rule-based fallback classifier
  ├── duplicate similarity check
  ├── Ripple impact chain
  └── Ghost complaint grouping

API
  ├── authentication and registration
  ├── student complaint reporting
  ├── Me too support
  ├── maintenance work and repair proof
  ├── student TrustFix verification
  └── admin staff management and dashboard data
```

## Front-end screens

```text
Authentication
  ├── Student login / registration
  ├── Maintenance login
  └── Admin login

Student space
  ├── Overview: personal metrics, recent reports, campus alerts
  ├── Report issue: photo, description, building, floor, room, anonymous option
  └── My complaints: status rail, Me too, verification, reopen

Maintenance space
  └── Work orders: assigned issues, start work, upload proof

Admin space
  ├── Command centre: KPIs, live map, highest-impact issues
  ├── Live complaints: complete complaint feed
  ├── Ghost detector: recurring issue clusters
  ├── QR codes: room-prefilled report links
  └── Staff: add maintenance users
```

## Visual direction

The interface is intentionally different from the Samvedana Setu reference. Campulse uses a campus operations desk pattern: navy utility navigation, an off-white workspace, compact metric cards, status rails, impact language, and a split report flow. The palette is navy, blue, emerald, off-white, amber, and red for critical states.

## Demo script

```text
1. Register a student account.
2. Submit a real campus issue with a location and optional photo.
3. Review the AI category and severity suggestion.
4. Admin creates a maintenance account.
5. Maintenance starts the work and uploads repair proof.
6. An affected student confirms the repair or reopens it.
```

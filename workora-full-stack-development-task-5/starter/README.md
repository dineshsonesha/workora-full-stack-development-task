# Team Pulse

Team Pulse is a live availability board for a made-up team. Members can set Available, Busy, or Away with a short note. Express stores the current state, and Server-Sent Events push each change to every open board.

**Live app:** Add your public deployment URL before submitting.

**Screenshot:** Add `screenshot.png` here before publishing the repository.

## Features

- Fourteen sample members across four teams.
- Status counts, status filters, and team filters.
- Update status and an 80-character note from the dashboard.
- Server-Sent Events update open screens without reloading; EventSource reconnects and the page refreshes its data after reconnecting.
- Accessible text labels accompany the status colors.

## Run locally

Install Node.js 22 or newer. From this folder, run:

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. To restore the original team statuses, stop the server and run `npm run reset`.

## API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/members?status=&team=` | Returns members sorted by name, optionally filtered. |
| PATCH | `/api/members/:id/status` | Updates `{ "status": "available", "note": "..." }`; returns 200, 400, or 404. |
| GET | `/api/summary` | Counts statuses overall and by team. |
| GET | `/api/events` | Keeps an SSE connection open and emits `status` events. |

## Check the API and stream

With the local app running, open another terminal in this folder and run:

```sh
npm run check
```

The provided checker verifies filters, validation, summary counts, and that a PATCH update reaches an open event stream. Check a deployment with `node check-api.mjs https://your-app-url`.

## Deploy

Create a Node Web Service on Render connected to this repository. Set the root directory to `starter` if it is nested in the repository; otherwise leave it blank. Use `npm install` as the build command and `npm start` as the start command.

The starter stores members in a local JSON file and keeps live stream connections in server memory. Free hosting can reset the file on restart or deployment. Multi-instance production deployments need shared storage and a message broadcaster so all instances can publish updates to every connection.

## What I learned

This project demonstrates PATCH for partial updates and Server-Sent Events for one-way server-to-browser notifications. A production version would persist members in a database and use a shared pub/sub service when running multiple server instances.

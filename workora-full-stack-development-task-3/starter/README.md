# Brew Board

Vote for your favourite coffees and watch the counts and Top 5 update without reloading. The Express API saves each vote, allows one vote per coffee from each browser, and ranks tied coffees together.

**Live app:** https://workora-full-stack-development-task-3.onrender.com/

![Brew Board coffee cards, vote counts and leaderboard](screenshot.png)

## Features

- Twelve Indian coffee blends with origin, roast, tasting notes, and price.
- One vote per coffee per browser, remembered by a local voter ID.
- Counts update immediately after a click and refresh every 10 seconds.
- Top 5 leaderboard sorts by votes and shares rank for ties.
- Responsive coffee grid and accessible vote buttons.

## Run locally

Install Node.js 22 or newer. From this folder, run:

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. Keep the server running while voting. To restore the original sample counts, stop the server and run `npm run reset`.

## API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/coffees` | Returns the 12 coffees and each count. Send `X-Voter-Id` to include `myVote`. |
| POST | `/api/coffees/:id/vote` | Counts one vote. Send `X-Voter-Id`; returns 200, or 400, 404, or 409. |
| GET | `/api/leaderboard?limit=5` | Returns the ranked list, with `limit` from 1 to 12. |

## Check the API

With the app running, use a second terminal in this folder:

```sh
npm run check
```

The supplied checks include 20 simultaneous votes to ensure increments are not lost. Check a deployment with `node check-api.mjs https://your-app-url`.

## Deployment and data

The starter is set up for a Render Node Web Service: use `npm install` as the build command and `npm start` as the start command. The local JSON files are temporary on free hosting and may reset after a restart or deploy. For a production poll, use a database transaction and a unique `(coffee_id, voter_id)` constraint. The browser voter ID is stored in localStorage and is not identity verification; a private window or cleared site data can vote again.

## What I learned

This project shows how to increment counts safely in a synchronous request handler, validate one vote per browser, and keep the UI responsive with optimistic updates. A production version should store votes in a database transaction and tie them to authenticated users.
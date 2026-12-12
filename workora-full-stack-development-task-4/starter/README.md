# Quote Keeper

Quote Keeper shows a quote of the day, fetches new quotes from DummyJSON through the Express server, and lets people save, search, copy, and remove favorites. A built-in list keeps random quotes available when the outside service is slow or unavailable.

**Live app:** https://workora-full-stack-development-task-4.onrender.com/

![Quote Keeper with a quote and saved favorites](screenshot.png)

## Features

- Quote of the day cached in India time and stable across reloads for that day.
- New quotes from the external service, with a three-second timeout and built-in fallback.
- Saved favorites with duplicate detection, search, and remove actions.
- Copy quotes to the clipboard with a text-selection fallback.

## Run locally

Install Node.js 22 or newer. From this folder, run:

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. To reset saved quotes and the daily cache, stop the server and run `npm run reset`.

## API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| GET | `/api/quotes/random` | Returns an outside-service quote or a built-in fallback. |
| GET | `/api/quotes/today` | Returns the same cached quote for the day in India. |
| GET | `/api/favorites?q=words` | Returns saved quotes, newest first; search is optional. |
| POST | `/api/favorites` | Saves `{ "text": "...", "author": "..." }`; returns 201, 400, or 409 for a duplicate. |
| DELETE | `/api/favorites/:id` | Removes a saved quote; returns 204 or 404. |

## Check the API

With the local server running, use a second terminal in this folder and run `npm run check`. To check a deployment, run `node check-api.mjs https://your-app-url`.

## Deploy

For Render, create a Node Web Service from this repository. Set the root directory to `starter` if it is nested in the repository; otherwise leave it blank. Use `npm install` as the build command and `npm start` as the start command.

Favorites and the daily quote cache use a local JSON store. Free hosting can clear these files on restart or deploy; use a database for durable storage. The quote service can also be slow or unavailable, so the server falls back to the included 30-quote list.

For Vercel, set the project root to `starter` if needed. The app uses the function's temporary directory for its JSON writes because the deployment bundle is read-only; favorites and the daily cache are not guaranteed to persist between restarts or function instances.

## What I learned

This project practices calling an outside service from a backend with a timeout and fallback, caching a daily response, and saving searchable favorites. The clipboard feature uses the browser API when available and selects the quote text as a fallback.

# Study Locker

Create an account or sign in to keep private study goals. Passwords are stored as bcrypt hashes, and a signed one-hour JWT is held in an HTTP-only cookie. Each signed-in account can only list, update, or delete its own goals.

**Live app:** (https://workora-full-stack-development-task-6.onrender.com/)

![Study Locker sign-in and goals dashboard](screenshot.png)

## Features

- Account registration and sign-in with email normalization and password validation.
- HTTP-only, SameSite=Lax JWT cookie; Secure is enabled in production.
- Generic wrong-email/password response and a five-attempt sign-in cooldown.
- Private study goals with add, complete, list, and delete actions.
- Responsive sign-in and goals interface.

## Run locally

Use Node.js 22 or newer. In this folder, run:

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. For a stable local signing key, copy `.env.example` to `.env` and set `JWT_SECRET` to a random 32-byte hex value. `.env` is ignored by Git.

Run the API checks in another terminal:

```sh
npm run check
```

To restore an empty account and goal store, stop the server and run `npm run reset`.

## API

| Method | Endpoint | Behavior |
| --- | --- | --- |
| POST | `/api/auth/register` | Validate and create an account; hash its password; sign in. |
| POST | `/api/auth/login` | Verify credentials and sign in. |
| POST | `/api/auth/logout` | Clear the authentication cookie. |
| GET | `/api/auth/me` | Return the signed-in public profile and session expiry. |
| DELETE | `/api/auth/me` | Delete the account and its goals. |
| GET | `/api/goals` | List the signed-in account’s goals. |
| POST | `/api/goals` | Add a goal (up to 120 characters). |
| PATCH | `/api/goals/:id` | Set a goal’s `done` boolean. |
| DELETE | `/api/goals/:id` | Delete one of the signed-in account’s goals. |

## Postman

Import `postman/study-locker.postman_collection.json` into Postman and run the collection against `http://localhost:3000`. Its tests cover sign-up, cookie attributes, login, goal ownership, sign-out, lockout, and account deletion.

## Deploy to Render

Create a Node Web Service for this repository. Set the root directory to `starter` if this folder is inside a larger repository. Use `npm install` as the build command and `npm start` as the start command. Set `NODE_ENV=production` and provide a persistent `JWT_SECRET` with at least 32 random characters. After deployment, test the public URL with `node check-api.mjs https://your-app.onrender.com` and place that URL at the top of this README.

The JSON files are a learning store and may be cleared on free-host restarts or deploys. Use a persistent database for production accounts.

## What I learned

This project shows how bcrypt hashing, an HTTP-only cookie, and server-side JWT verification work together. Checking the account owner on every goal route prevents one user from seeing or changing another user’s records.

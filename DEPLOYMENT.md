# Deployment Guide

## Architecture Overview

- **Client**: React + Vite SPA deployed on **Vercel**
- **API + Socket.io**: Express + Socket.io server deployed on **Render**
- **Database**: MongoDB Atlas (managed MongoDB)

---

## Render Settings (Backend)

| Setting | Value |
|---------|-------|
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Node Version | 18+ (auto-detected from `engines` in package.json) |

### Environment Variables (Render)

Set these in Render Dashboard → Environment:

- `NODE_ENV` = `production`
- `PORT` = (Render injects automatically, but you can set explicitly)
- `MONGO_URI` = MongoDB Atlas connection string
- `JWT_SECRET` = Secure random string (32+ chars)
- `JWT_EXPIRE` = `7d`
- `REFRESH_TOKEN_SECRET` = Secure random string (32+ chars)
- `CLIENT_URL` = Vercel deployment URL (e.g., `https://your-app.vercel.app`)
- `DAILY_MESSAGE_LIMIT` = `100`
- `MAX_DAILY_MESSAGES` = `100`
- `MAX_INPUT_CHARS` = `1000`
- `AI_PROVIDER` = `openai` \| `gemini` \| `claude` \| `groq` \| `mock`
- `AI_API_KEY` = API key for chosen provider
- `AI_MAIN_MODEL` = Generation model (e.g., `gemini-2.5-flash`)
- `AI_CLASSIFIER_MODEL` = Fast classifier model (e.g., `gemini-2.5-flash-lite`)
- `MAX_OUTPUT_TOKENS` = `1024`

---

## Vercel Settings (Frontend)

| Setting | Value |
|---------|-------|
| Root Directory | `client` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### Environment Variables (Vercel)

Set these in Vercel Dashboard → Settings → Environment Variables:

- `VITE_API_URL` = Render backend URL + `/api` (e.g., `https://your-backend.onrender.com/api`)

---

## Deployment Order

1. **Deploy Backend to Render first**
   - Create new Web Service on Render
   - Connect GitHub repo, set Root Directory to `backend`
   - Add all environment variables listed above (except `CLIENT_URL` for now)
   - Deploy and note the Render URL (e.g., `https://your-backend.onrender.com`)

2. **Deploy Frontend to Vercel**
   - Import project on Vercel, set Root Directory to `client`
   - Add `VITE_API_URL` = `https://your-backend.onrender.com/api`
   - Deploy and note the Vercel URL (e.g., `https://your-app.vercel.app`)

3. **Update Backend with Client URL**
   - In Render Dashboard → Environment, set `CLIENT_URL` = `https://your-app.vercel.app`
   - Trigger a new deploy on Render (or wait for auto-deploy)

4. **Verify**
   - Visit `https://your-backend.onrender.com/health` → should return `"healthy"`
   - Visit `https://your-app.vercel.app` → login works
   - Open chat, send a message → socket chat message works (real-time streaming)

---

## Post-Deployment Checklist

- [ ] `GET /health` returns `{ "status": "healthy", ... }`
- [ ] User can register and login on Vercel frontend
- [ ] JWT access token stored in memory, refresh token in HTTP-only cookie
- [ ] Can create a new conversation
- [ ] Can select a bot
- [ ] Can send a chat message via Socket.io (`chat:send` event)
- [ ] Receives streaming tokens via `chat:token` events
- [ ] Receives `chat:done` when complete
- [ ] CORS errors: none in browser console
- [ ] Rate limiting works (no 429 on normal usage)

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| CORS error on login/chat | Ensure `CLIENT_URL` on Render matches Vercel URL exactly (no trailing slash needed, server normalizes) |
| Socket.io connection fails | Verify `VITE_API_URL` on Vercel points to Render `/api`, socket derives origin by stripping `/api` |
| 404 on refresh (Vercel) | Ensure `vercel.json` rewrites exist in `client/vercel.json` |
| Rate limit 429 on health checks | Health endpoints `/health` and `/api/health` are excluded from rate limiting |
| MongoDB connection fails | Verify `MONGO_URI` includes correct database name and network access (0.0.0.0/0 in Atlas) |

---

## Notes

- The backend normalizes `CLIENT_URL` by stripping trailing slashes, so both `https://x.vercel.app` and `https://x.vercel.app/` work.
- Socket.io CORS uses the same normalized origin list as Express CORS.
- `app.set('trust proxy', 1)` is configured for Render's proxy (required for express-rate-limit v8).
- Access tokens are kept in React memory only (not localStorage). Refresh tokens are HTTP-only cookies.
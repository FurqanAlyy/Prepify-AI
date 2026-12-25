# Prepify AI

Prepify AI is an interview preparation workbook. Each session pairs a résumé with one job description so you can assess your fit, practice questions for that role, and return to your answers and feedback.

## Run locally

Use Node.js 24, npm, and a running MongoDB instance. A local MongoDB server or a hosted connection URI works. You’ll also need a Google Gemini API key for résumé analysis, question generation, answer evaluation, and personalized coaching.

From the repository root, install both packages and create the server configuration. If you already have a `server/.env`, edit the existing file.

```sh
npm ci --prefix server
npm ci --prefix client
cp -n server/.env.example server/.env
```

Set these values in `server/.env` before starting the API.

| Variable | What to set |
| --- | --- |
| `MONGO_URI` | The template points to `mongodb://127.0.0.1:27017/prepify`. Replace it if you use a different database. |
| `JWT_SECRET` | A private random value for signing login tokens. Generate one with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. |
| `GEMINI_API_KEY` | Your Gemini API key. Keep it in the server configuration. |

Start the API and client in separate terminals, both from the repository root.

```sh
npm run dev --prefix server
```

```sh
npm run dev --prefix client
```

Open [the local app](http://localhost:5173), create an account, and start a session. To verify the database connection, open [the API health endpoint](http://localhost:5000/api/health). It returns HTTP 200 and `database: "connected"` when MongoDB is ready. If it returns 503, check that MongoDB is running and that `MONGO_URI` points to it.

## Prepare for a role

1. **Create a session.** Upload a PDF or DOCX résumé up to 5 MB and paste the job description. You can add the job title and company to identify the session later. The parser needs at least 50 characters of extractable text, so use a text-based résumé.
2. **Check the match.** The match score gives equal weight to skill overlap and Gemini’s assessment of fit. Review matched skills, missing skills, and recommendations alongside the score.
3. **Review the résumé.** The ATS Optimizer checks sections, action verbs, quantified achievements, keywords, contact details, and length. It also provides issues and suggested edits for the target role.
4. **Practice an interview.** Generate 5–20 questions and choose the difficulty and mix of behavioral, technical, and situational questions. Submit an answer for scores on clarity, depth, and relevance, plus written feedback. Generating a fresh set replaces the session’s previous questions and answers.
5. **Track progress.** Revisit sessions in History or open Analytics for score trends, practice activity, and performance by category and difficulty. Personalized coaching becomes available after three evaluated answers.

## How the app works

The [React client](client/src/App.jsx) uses Vite, React Router, Zustand, and Tailwind CSS. It calls an [Express API](server/server.js), which authenticates users, parses uploads in memory, and persists data through Mongoose. MongoDB stores the extracted résumé text and job description in a session. Interview questions, answers, and evaluations live in separate question documents linked to that session. The [server services](server/services/) send relevant résumé, job, or interview content to Gemini when an AI feature runs.

| API path | Purpose |
| --- | --- |
| `/api/health` | Check API and database readiness. |
| `/api/auth` | Register, sign in or out, retrieve the current user, and update profile or password. |
| `/api/sessions` | Create a session with a multipart upload, list sessions, or retrieve and delete one by ID. |
| `/api/sessions/:id/analyze` and `/api/sessions/:id/ats-analyze` | Run match or ATS analysis with POST. Both reuse saved results unless called with `?force=true`. |
| `/api/sessions/:id/questions` | List practice questions, generate a set at `/generate`, or submit an answer at `/:qid/answer`. |
| `/api/analytics` | Retrieve overview, trends, topic mastery, and weak-area coaching for the signed-in user. |

## Tests and build

Run these commands from the repository root after installing dependencies.

| Command | Purpose |
| --- | --- |
| `npm test --prefix server` | Run Node tests for missing Gemini credentials, unreadable PDFs, and skill matching. |
| `npm run lint --prefix client` | Check the client with ESLint. |
| `npm run build --prefix client` | Build the frontend into `client/dist/`. |
| `npm test --prefix client` | Run the Playwright browser tests for theme preferences and the interview workflow. |

For browser tests, install Chromium once with `(cd client && npx playwright install chromium)` and make the `mongod` executable available on your PATH. Playwright starts its own client (5193), API (5093), and temporary MongoDB instance (27953). It uses fixture responses for Gemini, so the suite can run without a live API key.

## Deployment configuration

Serve `client/dist/` with a fallback to `index.html` for React Router paths. Set `VITE_API_URL` in the client environment **before building** if the API is hosted somewhere other than `http://localhost:5000/api`. Include the `/api` suffix.

Run the server with `npm start --prefix server`. Set `NODE_ENV=production`, supply the database URI and secrets, and set `CLIENT_URL` to the frontend’s HTTPS origin. The API accepts a comma-separated list of origins. Optional server settings include `PORT` (default `5000`), `JWT_EXPIRES_IN` (default `7d`), and `GEMINI_MODEL` (default `gemini-2.5-flash`).

# Thirdline

The English and Persian React dashboard reads completed English Premier League matches from the agent. Season views include ten full campaigns and the current campaign when available. Points earned are calculated from results before disciplinary deductions. Missing shot values are excluded from shot metrics.

## Local use

Activate the Agents environment and install the Python dependencies in the parent project's agent/requirements.txt. With Node 22.18+ or 24+, run npm ci once and npm run dev here. Vite forwards /api to the loopback Python server on port 8035. Set THIRDLINE_PYTHON if Python is outside PATH. The standalone server also serves build-client after npm run build.

- GET /api/dashboard reads the last published SQLite output. Dates are ISO dates. Each row contains season, date, home and away club indices, home and away goals, home and away shots, and source.
- GET /api/health returns match count and the date of the latest result.
- POST /api/refresh requires X-Thirdline set to dashboard. DataScout invokes the agent for the current season, preserving validated archive data if a source is down.
- Run npm test to check season aggregation. After npm run build, run node --test tests/worker.check.mjs to verify the bundled server.

## Private deployment

Run python -m backend.dashboard from the parent project to regenerate worker/agent.json after a successful agent run. Build and redeploy for new archive details, model results or a new season. The bundled server uses that public match export and can supplement the same season from completed Premier League fixtures. A manual hosted refresh never executes Python on the user's computer. The hosted cache is best effort. The browser also retains a copy for API failures.

Sources include [Football-Data](https://www.football-data.co.uk/englandm.php) and [Premier League](https://fantasy.premierleague.com/api/fixtures/).

import { readFileSync, writeFileSync } from 'node:fs'
// Only the public football fields are part of the read-only deployment.
const { clubs, rows, asOf, metrics, warnings } = JSON.parse(readFileSync('worker/agent.json', 'utf8'))
if (!rows?.length) throw Error('Run python -m backend.dashboard to export match data')
writeFileSync(
  'vercel-demo/matches.json',
  JSON.stringify({ clubs, rows, asOf, metrics, warnings, mode: 'cloud' }),
)

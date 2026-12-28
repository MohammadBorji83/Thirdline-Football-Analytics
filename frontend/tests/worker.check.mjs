import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'

const get = (path, init) => worker.fetch(new Request('https://thirdline.test' + path, init))
test('client, assets, API and last-good fallback', async (t) => {
  const html = await (await get('/')).text()
  assert.match(html, /Thirdline/)
  for (const [, path] of html.matchAll(/(?:src|href)="\.([^"]+)"/g))
    assert.equal((await get(path)).status, 200)
  const data = await (await get('/api/dashboard')).json()
  assert.equal(data.mode, 'cloud')
  assert.equal((await (await get('/api/health')).json()).matches, data.rows.length)
  assert.equal((await get('/api/refresh', { method: 'POST' })).status, 403)
  const refresh = async () =>
    (await get('/api/refresh', { method: 'POST', headers: { 'X-Thirdline': 'dashboard' } })).json()
  const fail = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('Unavailable')
  })
  const saved = await refresh()
  assert.deepEqual(saved.rows, data.rows)
  assert.equal(saved.warnings, 1)
  fail.mock.restore()
  const current = data.rows.filter((r) => r[0] === data.rows.at(-1)[0])
  const ids = new Set(current.flatMap((r) => [r[2], r[3]]))
  const teams = [...ids].map((id) => ({ id, name: data.clubs[id] }))
  const fixtures = current.map(([, kickoff_time, team_h, team_a, team_h_score, team_a_score]) => ({
    finished: true,
    kickoff_time,
    team_h,
    team_a,
    team_h_score,
    team_a_score,
  }))
  t.mock.method(globalThis, 'fetch', async (path) =>
    Response.json(path.includes('bootstrap') ? { teams } : fixtures),
  )
  const ok = await refresh()
  assert.equal(ok.warnings, 0)
  assert.deepEqual(ok.rows, data.rows)
  fixtures.push(fixtures[0])
  assert.equal((await refresh()).warnings, 1)
})

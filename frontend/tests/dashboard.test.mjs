import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stats, unpack, cumulative } from '../src/data.ts'

const seed = JSON.parse(readFileSync('worker/agent.json'))
const data = unpack(seed)
test('archive and current fixtures never overlap', () => {
  const ids = new Set(data.rows.map(([s, , h, a]) => [s, h, a].join('/')))
  assert.equal(ids.size, data.rows.length)
  assert.ok(data.seasons.length >= 10)
  assert.equal(data.games.filter((g) => g.length === 760).length >= 10, true)
  for (const games of data.games) {
    assert.equal(new Set(games.map((g) => g.team)).size, 20)
    const totals = stats(games)
    assert.equal(totals.gf, totals.ga)
    assert.equal(totals.w, totals.l)
    for (const id of new Set(games.map((g) => g.team))) {
      const team = games.filter((g) => g.team === id)
      assert.equal(cumulative(team).at(-1), stats(team).pts)
      assert.equal(team.at(-1).round, team.length)
    }
  }
})
test('missing shots stay missing, a measured zero counts', () => {
  const game = data.games[0][0]
  const statsForShots = stats([null, 0, 10].map((shots) => ({ ...game, shots })))
  assert.equal(statsForShots.shots / statsForShots.shotGames, 5)
})
test('season stats match the 2023-24 final results', () => {
  const games = data.games[data.seasons.indexOf('2023-24')]
  if (!games) return
  const arsenal = stats(games.filter((g) => data.clubs[g.team] === 'Arsenal'))
  assert.deepEqual([arsenal.gf, arsenal.ga, arsenal.pts, arsenal.n], [91, 29, 89, 38])
})

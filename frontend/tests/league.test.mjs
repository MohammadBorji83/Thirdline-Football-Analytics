import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { standings, meetings, unpack } from '../src/data.ts'
import { kit } from '../src/kits.ts'
const data = unpack(JSON.parse(readFileSync('worker/agent.json')))
test('every archived club has its own local badge and two colours', () => {
  const assets = new Set()
  for (const club of data.clubs) {
    const [file, primary, trim] = kit(club)
    for (const color of [primary, trim]) assert.match(color, /^#[0-9a-f]{6}$/i)
    const content = readFileSync('public/crests/' + file + '.png')
    assert.equal(content.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.ok(content.readUInt32BE(16) > 0 && content.readUInt32BE(20) > 0)
    assets.add(file)
  }
  assert.equal(assets.size, data.clubs.length)
})
test('league table reconciles points and 2023-24 deductions', () => {
  for (const [i, season] of data.seasons.entries()) {
    const table = standings(data.games[i], season, data.clubs)
    assert.equal(table.length, 20)
    assert.equal(
      table.reduce((sum, row) => sum + row.deducted, 0),
      season === '2023-24' ? 12 : 0,
    )
    for (const [j, row] of table.entries()) {
      assert.equal(row.rank, j + 1)
      assert.equal(row.points, row.w * 3 + row.d - row.deducted)
      if (j > 0) assert.ok(table[j - 1].points >= row.points)
    }
    if (season === '2023-24') {
      assert.equal(data.clubs[table[0].id], 'Manchester City')
      assert.equal(table[0].points, 91)
      assert.equal(table.find((r) => data.clubs[r.id] === 'Everton').points, 40)
      assert.equal(table.find((r) => data.clubs[r.id] === 'Nottingham Forest').points, 32)
    }
  }
})
test('head-to-head counts each match once, regardless of home and away', () => {
  let total = 0
  for (let a = 0; a < data.clubs.length; a++)
    for (let b = a + 1; b < data.clubs.length; b++) {
      const matches = meetings(data.rows, a, b)
      total += matches.length
      assert.deepEqual(matches, meetings(data.rows, b, a))
      for (const [i, m] of matches.entries()) {
        if (i) assert.ok(matches[i - 1].date >= m.date)
        assert.equal(m.winner, m.hg === m.ag ? null : m.hg > m.ag ? m.h : m.a)
      }
    }
  assert.equal(total, data.rows.length)
  const games = meetings(data.rows, 0, 1, '2023-24')
  assert.equal(games.length, 2)
  assert.deepEqual(
    games.map((m) => m.winner),
    [null, 0],
  )
  assert.equal(meetings(data.rows, 0, 1, '1900-01').length, 0)
})

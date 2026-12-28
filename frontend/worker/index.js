// The build prefixes this module with the public agent export and Vite assets.
async function feed(path) {
  const response = await fetch('https://fantasy.premierleague.com/api/' + path + '/', {
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  })
  if (!response.ok) throw Error('Feed unavailable')
  return response.json()
}

// Only extend the season covered by the agent. Never erase detailed archive rows.
function supplement(data, teams, fixtures, now) {
  const season = data.rows.at(-1)[0]
  const year = Number(season.slice(0, 4))
  const members = new Set(data.rows.filter((r) => r[0] === season).flatMap((r) => [r[2], r[3]]))
  const ids = new Map(
    teams.map(({ id, name }) => {
      const key = name.trim().replace(/ (FC|AFC)$/, '')
      return [id, data.clubs.indexOf(seed.aliases[key] ?? key)]
    }),
  )
  if (
    ids.size !== 20 ||
    new Set(ids.values()).size !== 20 ||
    Array.from(ids.values()).some((i) => i < 0 || !members.has(i))
  )
    throw Error('Unexpected clubs')
  const known = new Map(data.rows.filter((r) => r[0] === season).map((r) => [r[2] + '/' + r[3], r]))
  const rows = data.rows.slice()
  const seen = new Set()
  for (const fixture of fixtures) {
    if (fixture.finished !== true) continue
    const day = new Date(fixture.kickoff_time).toISOString().slice(0, 10)
    const h = ids.get(fixture.team_h),
      a = ids.get(fixture.team_a)
    const hg = fixture.team_h_score,
      ag = fixture.team_a_score
    const key = h + '/' + a
    if (
      !/^\d{4}-\d\d-\d\d$/.test(day) ||
      day < year + '-07-01' ||
      day >= year + 1 + '-07-01' ||
      day > now ||
      !members.has(h) ||
      !members.has(a) ||
      h === a ||
      seen.has(key) ||
      ![hg, ag].every((n) => Number.isInteger(n) && n >= 0 && n <= 30)
    )
      throw Error('Invalid fixture')
    seen.add(key)
    const old = known.get(key)
    if (old) {
      if (old[1] !== day || old[4] !== hg || old[5] !== ag) throw Error('Inconsistent sources')
    } else rows.push([season, day, h, a, hg, ag, null, null, 'Premier League'])
  }
  if (!seen.size || [...known.keys()].some((key) => !seen.has(key))) throw Error('Incomplete results')
  rows.sort((a, b) => a[1].localeCompare(b[1]))
  return { ...data, rows, warnings: 0 }
}

function json(obj, status = 200) {
  return Response.json(obj, { status, headers: { 'cache-control': 'no-store' } })
}
async function api(request, path) {
  const refresh = path === '/api/refresh'
  if (!refresh && !['/api/dashboard', '/api/health'].includes(path))
    return json({ error: 'Not found' }, 404)
  if (request.method !== (refresh ? 'POST' : 'GET')) return json({ error: 'Wrong method' }, 405)
  if (refresh && request.headers.get('X-Thirdline') !== 'dashboard')
    return json({ error: 'Forbidden' }, 403)
  const { aliases, ...original } = seed
  const key = new URL('/_archive/' + seed.asOf + '/' + seed.rows.length, request.url).href
  let data = original
  const cache = globalThis.caches?.default
  try {
    const stored = await cache?.match(key)
    if (stored) data = await stored.json()
  } catch {}
  if (path === '/api/health')
    return json({
      status: 'ok',
      matches: data.rows.length,
      asOf: data.asOf,
      latest: data.rows.at(-1)[1],
    })
  if (refresh) {
    try {
      const [bootstrap, fixtures] = await Promise.all([feed('bootstrap-static'), feed('fixtures')])
      data = supplement(data, bootstrap.teams, fixtures, new Date().toISOString().slice(0, 10))
    } catch {
      return json({ ...data, warnings: 1 })
    }
    try {
      await cache?.put(
        key,
        Response.json(data, { headers: { 'cache-control': 'public, max-age=604800' } }),
      )
    } catch {}
  }
  return json(data)
}

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (path.startsWith('/api/')) return api(request, path)
    const asset = assets[path === '/' ? '/index.html' : path]
    if (!asset || !['GET', 'HEAD'].includes(request.method))
      return new Response('Not found', { status: 404 })
    const [type, bytes] = asset
    const body = request.method === 'HEAD' ? null : Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0))
    return new Response(body, {
      headers: {
        'content-type': type,
        'x-content-type-options': 'nosniff',
        'cache-control': path.startsWith('/assets/')
          ? 'private, max-age=31536000, immutable'
          : 'no-cache',
      },
    })
  },
}

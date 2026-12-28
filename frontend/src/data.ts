export type Row = [
  season: string,
  date: string,
  home: number,
  away: number,
  hg: number,
  ag: number,
  hs: number | null,
  as: number | null,
  source: string,
]
export type Dataset = {
  rows: Row[]
  clubs: string[]
  asOf: string
  mode: 'local' | 'cloud'
  warnings: number
  metrics: { model: string; test_season: string; test_matches: number; accuracy: number }[]
}

const names: Record<string, string> = {
  Arsenal: 'آرسنال',
  'Manchester City': 'منچستر سیتی',
  Liverpool: 'لیورپول',
  Chelsea: 'چلسی',
  'Manchester United': 'منچستر یونایتد',
  'Tottenham Hotspur': 'تاتنهام',
  'Aston Villa': 'استون ویلا',
  'Newcastle United': 'نیوکاسل یونایتد',
  Brentford: 'برنتفورد',
  'Brighton & Hove Albion': 'برایتون',
  Everton: 'اورتون',
  'Leicester City': 'لسترسیتی',
  'Hull City': 'هال سیتی',
  'West Ham United': 'وستهام یونایتد',
  'AFC Bournemouth': 'بورنموث',
  'Crystal Palace': 'کریستال پالاس',
  'Leeds United': 'لیدز یونایتد',
  'Nottingham Forest': 'ناتینگهام فارست',
  'Wolverhampton Wanderers': 'ولورهمپتون',
  Fulham: 'فولام',
  Sunderland: 'ساندرلند',
  'Swansea City': 'سوانزی',
  Burnley: 'برنلی',
  'Stoke City': 'استوک سیتی',
  Watford: 'واتفورد',
  'Coventry City': 'کاونتری سیتی',
  Southampton: 'ساوتهمپتون',
  'Cardiff City': 'کاردیف سیتی',
  'West Bromwich Albion': 'وست برومویچ',
  'Sheffield United': 'شفیلد یونایتد',
  'Huddersfield Town': 'هادرسفیلد',
  'Luton Town': 'لوتون تاون',
  'Ipswich Town': 'ایپسویچ تاون',
  'Norwich City': 'نوریچ سیتی',
  Middlesbrough: 'میدلزبرو',
}
export type Game = {
  team: number
  opponent: number
  round: number
  home: boolean
  gf: number
  ga: number
  shots: number | null
  date: string
}
export const result = (g: Game) => (g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D')
export const points = (g: Game) => (g.gf > g.ga ? 3 : g.gf < g.ga ? 0 : 1)

export function unpack(data: Dataset) {
  if (!data.rows?.length || !data.clubs?.length) throw Error('Missing matches')
  const bySeason = new Map<string, Game[]>()
  const played = new Map<string, number>()
  for (const [season, date, h, a, hg, ag, hs, as] of data.rows) {
    const games = bySeason.get(season) ?? []
    const add = (
      team: number,
      opponent: number,
      home: boolean,
      gf: number,
      ga: number,
      shots: number | null,
    ) => {
      const key = season + '/' + team
      const round = (played.get(key) ?? 0) + 1
      played.set(key, round)
      games.push({ team, opponent, home, gf, ga, shots, round, date })
    }
    add(h, a, true, hg, ag, hs)
    add(a, h, false, ag, hg, as)
    bySeason.set(season, games)
  }
  const seasons = Array.from(bySeason.keys()).sort().reverse()
  return {
    ...data,
    seasons,
    games: seasons.map((s) => bySeason.get(s)!),
    persian: data.clubs.map((c) => names[c] ?? c),
    latest: data.rows[data.rows.length - 1][1],
  }
}
export function stats(games: Game[]) {
  const n = games.length,
    w = games.filter((g) => result(g) === 'W').length,
    d = games.filter((g) => result(g) === 'D').length
  const sum = (k: 'gf' | 'ga' | 'shots') => games.reduce((s, g) => s + (g[k] ?? 0), 0)
  const gf = sum('gf'),
    ga = sum('ga')
  return {
    n,
    w,
    d,
    l: n - w - d,
    pts: 3 * w + d,
    gf,
    ga,
    gd: gf - ga,
    shots: sum('shots'),
    shotGames: games.filter((g) => g.shots !== null).length,
    clean: games.filter((g) => !g.ga).length,
    rate: n ? (100 * w) / n : 0,
  }
}
export const cumulative = (games: Game[]) => {
  let total = 0
  return games.map((g) => (total += points(g)))
}
export function interval(games: Game[]) {
  const { n, w } = stats(games)
  if (!n) return null
  const z = 1.96,
    p = w / n,
    k = (z * z) / n,
    center = (p + k / 2) / (1 + k),
    spread = (z * Math.sqrt((p * (1 - p) + k / 4) / n)) / (1 + k)
  return [Math.max(0, 100 * (center - spread)), p * 100, Math.min(100, 100 * (center + spread))]
}
export function correlation(games: Game[], metric: (game: Game) => number) {
  const n = games.length,
    x = games.map(metric),
    y = games.map(points)
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
  const dev = (v: number[]) => n * sum(v.map((a) => a * a)) - sum(v) ** 2
  const den = Math.sqrt(dev(x) * dev(y))
  return den ? (n * sum(x.map((a, i) => a * y[i])) - sum(x) * sum(y)) / den : null
}

export function standings(games: Game[], season: string, clubs: string[]) {
  const teams = new Map<number, Game[]>()
  for (const game of games) {
    if (!teams.has(game.team)) teams.set(game.team, [])
    teams.get(game.team)!.push(game)
  }
  const penalties: Record<string, number> =
    season === '2023-24' ? { Everton: 8, 'Nottingham Forest': 4 } : {}
  return [...teams]
    .map(([id, fixtures]) => {
      const totals = stats(fixtures)
      const deducted = penalties[clubs[id]] ?? 0
      return { ...totals, id, deducted, points: totals.pts - deducted, form: fixtures.slice(-5) }
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.gd - a.gd ||
        b.gf - a.gf ||
        clubs[a.id].localeCompare(clubs[b.id], 'en'),
    )
    .map((row, i) => ({ ...row, rank: i + 1 }))
}

export function meetings(rows: Row[], first: number, second: number, season?: string) {
  return rows
    .filter(
      ([s, , h, a]) =>
        (!season || season === s) && ((h === first && a === second) || (h === second && a === first)),
    )
    .reverse()
    .map(([season, date, h, a, hg, ag, , , source]) => ({
      season,
      date,
      h,
      a,
      hg,
      ag,
      source,
      winner: hg === ag ? null : hg > ag ? h : a,
    }))
}

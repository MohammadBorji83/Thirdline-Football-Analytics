import { useState } from 'react'
import { kit, clubStyle } from './kits'
import { useLocale } from './locale'
import { type Game, stats, result, cumulative } from './data'
import { useAgent } from './Agent'

export function Crest({ id }: { id: number }) {
  const {
    data: { clubs },
  } = useAgent()
  const club = clubs[id]
  const [failed, setFailed] = useState('')
  const [file] = kit(club)
  if (!file || failed === club)
    return (
      <span className="crest fallback" aria-hidden="true" style={clubStyle(club)}>
        {club.slice(0, 3).toUpperCase()}
      </span>
    )
  return (
    <img
      className="crest"
      width="40"
      height="40"
      src={'./crests/' + file + '.png'}
      alt=""
      onError={() => setFailed(club)}
    />
  )
}
export function Form({ games }: { games: Game[] }) {
  const { fa, t } = useLocale()
  return (
    <div dir="ltr" className="form">
      {games.map((g) => {
        const r = result(g)
        return (
          <i
            key={g.round}
            className={r}
            title={r === 'W' ? t('Win', 'برد') : r === 'D' ? t('Draw', 'مساوی') : t('Loss', 'باخت')}
          >
            {fa ? { W: 'ب', D: 'م', L: 'ش' }[r] : r}
          </i>
        )
      })}
    </div>
  )
}
export function Chart({ a, b, bars = false }: { a: Game[]; b?: Game[]; bars?: boolean }) {
  const { t, num, team } = useLocale()
  const [hover, setHover] = useState<number | null>(null)
  const lines = bars
    ? [a.map((g) => g.gf), a.map((g) => g.ga)]
    : b
      ? [cumulative(a), cumulative(b)]
      : [cumulative(a)]
  const colors = ['#c3f652', '#57c8f5'],
    max = Math.max(4, 4 * Math.ceil(Math.max(...lines.flat()) / 4))
  const axis = b && b.length > a.length ? b : a
  const step = 575 / Math.max(1, axis.length - (bars ? 0 : 1))
  const bar = Math.min(11, step * 0.36)
  const x = (i: number) => 46 + (i + (bars ? 0.5 : 0)) * step
  const y = (n: number) => 221 - (192 * n) / max
  const names = bars
    ? [t('Scored', 'زده'), t('Allowed', 'خورده')]
    : [team(a[0].team), b ? team(b[0].team) : '']
  return (
    <article className="panel chart">
      <h3>{bars ? t('Goals by match', 'گل‌های هر بازی') : t('Points over time', 'روند امتیازها')}</h3>
      <div className="legend">
        {lines.map((l, i) => (
          <span key={i}>
            <u style={{ background: colors[i] }} />
            {names[i]} <b>{hover !== null && hover < l.length ? num(l[hover]) : ''}</b>
          </span>
        ))}
      </div>
      <svg
        viewBox="0 0 648 256"
        style={{ direction: 'ltr' }}
        role="img"
        aria-label={names.join(' / ') + ' ' + lines.map((l) => l.join(', ')).join(' — ')}
        onPointerLeave={() => setHover(null)}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path d={'M39 ' + y((i * max) / 4) + 'h596'} stroke="#293d3d" strokeDasharray="4 4" />
            <text x="20" y={y((i * max) / 4) + 5}>
              {num((i * max) / 4)}
            </text>
          </g>
        ))}
        {lines.map((l, i) => {
          const path = l.map((v, j) => (j ? 'L' : 'M') + x(j) + ' ' + y(v)).join(' ')
          return (
            <g key={i} fill={colors[i]}>
              {!bars && (
                <>
                  <path d={path + ' V221 H46 Z'} opacity=".055" />
                  <path
                    className="linePath"
                    d={path}
                    pathLength={1}
                    stroke={colors[i]}
                    strokeWidth="3.7"
                    fill="none"
                    strokeLinejoin="round"
                  />
                </>
              )}
              {l.map((v, j) =>
                bars ? (
                  <rect
                    key={j}
                    x={x(j) + (i ? 1 : -bar - 1)}
                    y={y(v)}
                    height={221 - y(v)}
                    width={bar}
                    rx="2"
                  />
                ) : (
                  <circle
                    key={j}
                    cx={x(j)}
                    cy={y(v)}
                    r={hover === j ? 7 : 4.5}
                    stroke="#111b1d"
                    strokeWidth="2"
                  />
                ),
              )}
            </g>
          )
        })}
        {axis.map((g, i) => (
          <g key={g.round} onPointerEnter={() => setHover(i)}>
            <text x={x(i)} y="246">
              {i % Math.ceil(axis.length / 10) === 0 ? num(b ? i + 1 : g.round) : ''}
            </text>
            <rect
              x={x(i) - step / 2}
              y={5}
              width={step}
              height="245"
              fill={hover === i ? '#ffffff08' : 'transparent'}
            />
          </g>
        ))}
      </svg>
    </article>
  )
}
export function Results({ games }: { games: Game[] }) {
  const { num, t } = useLocale(),
    s = stats(games)
  return (
    <article className="panel">
      <div className="spread">
        <h3>{t('Results', 'نتایج')}</h3>
        <span>
          {num(s.n)} {t('matches', 'بازی')}
        </span>
      </div>
      <div className="results">
        <div
          className="ring"
          style={{
            background:
              'conic-gradient(var(--lime) ' +
              (s.w * 100) / s.n +
              '%,#89a59f 0 ' +
              ((s.w + s.d) * 100) / s.n +
              '%,#ff896f 0)',
          }}
        >
          <div>
            <strong>{num(s.rate, 1)}%</strong>
            {t('win rate', 'درصد برد')}
          </div>
        </div>
        <div className="legend vertical">
          {[s.w, s.d, s.l].map((v, i) => (
            <span key={i}>
              <u style={{ background: ['#c3f652', '#89a59f', '#ff896f'][i] }} />
              {num(v)} {[t('wins', 'برد'), t('draws', 'مساوی'), t('losses', 'باخت')][i]}
            </span>
          ))}
        </div>
      </div>
    </article>
  )
}
export function Averages({ a, b, league = false }: { a: Game[]; b: Game[]; league?: boolean }) {
  const { num, t, team } = useLocale(),
    s = stats(a),
    r = stats(b)
  const keys = ['gf', 'ga', 'shots', 'pts'] as const
  return (
    <article className="panel">
      <h3>
        {league
          ? t('Against league average', 'مقایسه با میانگین لیگ')
          : t('Per match', 'میانگین در هر بازی')}
      </h3>
      <div className="legend">
        <span>
          <u />
          {team(a[0].team)}
        </span>
        <span>
          <u />
          {league ? t('League', 'لیگ') : team(b[0].team)}
        </span>
      </div>
      {keys.map((k, i) => {
        const first = k === 'shots' ? s.shotGames : s.n
        const second = k === 'shots' ? r.shotGames : r.n
        const v = s[k] / (first || 1),
          w = r[k] / (second || 1)
        return (
          <div className="metric" key={k}>
            <div className="spread">
              <span>
                {
                  [
                    t('Goals scored', 'گل زده'),
                    t('Goals allowed', 'گل خورده'),
                    t('Shots', 'شوت'),
                    t('Points', 'امتیاز'),
                  ][i]
                }
              </span>
              <b className="lime">{first ? num(v, 2) : '—'}</b>
              <b className="blue">{second ? num(w, 2) : '—'}</b>
            </div>
            <i style={{ width: (95 * v) / Math.max(0.1, v, w) + '%' }} />
            <i style={{ width: (95 * w) / Math.max(0.1, v, w) + '%' }} />
          </div>
        )
      })}
    </article>
  )
}

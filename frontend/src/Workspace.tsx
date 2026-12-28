import { useEffect, useState } from 'react'
import { ArrowLeftRight, ArrowUpRight, ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import { result, stats, standings, type Game } from './data'
import { useAgent } from './Agent'
import { Averages, Chart, Crest, Form, Results } from './Charts'
import { useLocale, type Page } from './locale'
import { League, HeadToHead } from './League'
import { clubStyle } from './kits'
import { Mining, Scout } from './Insights'

import { Choice, Dialog } from './Controls'

function MatchLog({ data }: { data: Game[] }) {
  const [older, setOlder] = useState(0)
  const total = Math.ceil(data.length / 6)
  const { fa, t, team, num } = useLocale()
  const rows = data
    .slice()
    .reverse()
    .slice(older * 6, older * 6 + 6)
  return (
    <article className="panel reveal">
      <div className="spread">
        <h3>{t('Match log', 'گزارش بازی‌ها')}</h3>
        {data.length > 6 && (
          <div className="controls">
            <button className="inlineLink" disabled={!older} onClick={() => setOlder(older - 1)}>
              {t('Newer', 'جدیدتر')}
            </button>
            <bdi>
              {num(older + 1)} / {num(total)}
            </bdi>
            <button
              className="inlineLink"
              disabled={older >= total - 1}
              onClick={() => setOlder(older + 1)}
            >
              {t('Older', 'قدیمی‌تر')}
            </button>
          </div>
        )}
      </div>
      <div className="tableBox" data-lenis-prevent>
        <table>
          <thead>
            <tr>
              {[
                t('Date', 'تاریخ'),
                t('Opponent', 'حریف'),
                t('Venue', 'محل'),
                t('GF – GA', 'زده – خورده'),
                t('Shots', 'شوت'),
                t('Result', 'نتیجه'),
              ].map((v) => (
                <th key={v}>{v}</th>
              ))}
            </tr>
          </thead>
          <tbody key={String(older)}>
            {rows.map((g) => (
              <tr key={g.round}>
                <td>
                  {new Date(g.date).toLocaleDateString(fa ? 'fa-IR-u-ca-gregory' : 'en-GB', {
                    month: 'short',
                    day: '2-digit',
                    timeZone: 'UTC',
                  })}
                </td>
                <td>
                  <div className="withLogo">
                    <Crest id={g.opponent} />
                    {team(g.opponent)}
                  </div>
                </td>
                <td>{g.home ? t('Home', 'خانگی') : t('Away', 'بیرون')}</td>
                <td dir="ltr">
                  {num(g.gf)} – {num(g.ga)}
                </td>
                <td>{g.shots === null ? '—' : num(g.shots)}</td>
                <td>
                  <Form games={[g]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  )
}
function Totals({ a, b }: { a: Game[]; b: Game[] }) {
  const { t, num, team } = useLocale()
  const x = stats(a),
    y = stats(b)
  const keys = ['pts', 'w', 'd', 'l', 'gf', 'ga', 'gd'] as const
  const names = [
    t('Points earned', 'امتیاز کسب‌شده'),
    t('Wins', 'برد'),
    t('Draws', 'مساوی'),
    t('Losses', 'باخت'),
    t('Goals scored', 'گل زده'),
    t('Goals allowed', 'گل خورده'),
    t('Goal difference', 'تفاضل گل'),
  ]
  return (
    <article className="panel reveal">
      <h3>{t('Totals', 'مجموع عملکرد')}</h3>
      <table>
        <thead>
          <tr>
            <th>{t('Metric', 'شاخص')}</th>
            <th className="lime">{team(a[0].team)}</th>
            <th className="blue">{team(b[0].team)}</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k, i) => (
            <tr key={k}>
              <td>{names[i]}</td>
              <td>{num(x[k])}</td>
              <td>{num(y[k])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}

export function Workspace({ page }: { page: Page }) {
  const { t, fa, num, team, pages } = useLocale()
  const {
    data: { games: history, seasons, clubs, persian },
  } = useAgent()
  const [preferred, select] = useState(0),
    [rival, setOther] = useState(1),
    [last, setLast] = useState(false)
  const [year, setYear] = useState(0),
    [venue, setVenue] = useState(0)
  const [picker, setPicker] = useState<null | 'one' | 'two' | 'filters'>(null),
    [query, search] = useState('')
  const show = (mode: typeof picker) => {
    search('')
    setPicker(mode)
  }
  useEffect(() => {
    setPicker(null)
  }, [page])
  const [scope, setScope] = useState(0)
  const head = page === 'h2h',
    table = page === 'table'
  const comparison = page === 'compare',
    profile = page === 'profile',
    overview = page === 'overview'
  const games = history[year] || []
  const playing = new Set(games.map((g) => g.team))
  const available = clubs.map((_, i) => i).filter((i) => playing.has(i))
  const rank = standings(games, seasons[year], clubs)
  const id = head || playing.has(preferred) ? preferred : available[0]
  const other = (head || playing.has(rival)) && rival !== id ? rival : available.find((i) => i !== id)!
  const filter = (g: Game) => !venue || g.home === (venue === 1)
  const slice = (club: number) =>
    games.filter((g) => g.team === club && (comparison || filter(g))).slice(comparison && last ? -6 : 0)
  const a = slice(id),
    b = slice(other),
    s = stats(a)
  const years = seasons.map((s) => (fa ? s.replace(/\d/g, (c) => num(+c)) : s))
  const venues = [t('All venues', 'همهٔ بازی‌ها'), t('Home', 'خانگی'), t('Away', 'بیرون از خانه')]
  const reset = () => {
    setLast(false)
    setYear(0)
    setVenue(0)
    setPicker(null)
  }
  const visible = (head ? clubs.map((_, i) => i) : available).filter(
    (i) =>
      (clubs[i] + persian[i]).toLowerCase().includes(query.trim().toLowerCase()) &&
      (!(comparison || head) || i !== (picker === 'two' ? id : other)),
  )
  const choose = (i: number) => {
    if (picker === 'two') setOther(i)
    else {
      if (i === other) setOther(id)
      select(i)
    }
    setPicker(null)
  }
  const titles = {
    home: '',
    overview: t('Team search  /  Season report', 'جست‌وجوی تیم  /  گزارش فصل'),
    profile: t('Team profile', 'پروفایل تیم'),
    compare: t('Side by side', 'مقایسه عملکرد'),
    table: t('Premier League  /  Season rankings', 'لیگ برتر انگلیس  /  رتبه‌بندی فصل'),
    h2h: t('Premier League  /  Match archive', 'لیگ برتر انگلیس  /  آرشیو دیدارها'),
    mining: t('Exploratory analysis', 'تحلیل اکتشافی'),
    scout: t('Premier League  /  Agent', 'لیگ برتر انگلیس  /  ایجنت'),
  }
  const filters = (
    <>
      <span className="leagueName">{t('Premier League', 'لیگ برتر انگلیس')}</span>
      <Choice label={t('Season', 'فصل')} value={year} onChange={setYear} values={years} />
    </>
  )
  const vSelect = (
    <Choice label={t('Venue', 'محل بازی')} value={venue} onChange={setVenue} values={venues} />
  )
  const kpi = profile
    ? [
        t('Goals scored', 'گل زده'),
        t('Goals allowed', 'گل خورده'),
        t('Clean sheets', 'کلین شیت'),
        t('Win rate', 'درصد برد'),
      ]
    : [
        t('Points earned', 'امتیاز کسب‌شده'),
        t('Goals scored', 'گل زده'),
        t('Goals allowed', 'گل خورده'),
        t('Wins', 'برد'),
      ]
  return (
    <section className="workspace" key={page}>
      <div className="workHeader spread">
        <div>
          <p className="eyebrow">{titles[page]}</p>
          <h1>{profile ? team(id) : pages[page]}</h1>
        </div>
        {head ? (
          <div className="controls competitionTools">
            <Choice
              label={t('Season', 'فصل')}
              value={scope}
              onChange={setScope}
              values={[t('All seasons', 'همهٔ فصل‌ها'), ...years]}
            />
          </div>
        ) : table ? (
          <div className="controls competitionTools">{filters}</div>
        ) : (
          page !== 'scout' && (
            <div className="controls">
              {!comparison && (
                <button className="search" onClick={() => show('one')}>
                  <Search />
                  {overview ? t('Search teams', 'جست‌وجوی تیم') : team(id)}
                </button>
              )}
              {filters}
              {!comparison && (
                <button
                  className={'iconBtn ' + (venue ? 'active' : '')}
                  aria-label={t('Season filters', 'فیلترهای فصل')}
                  onClick={() => show('filters')}
                >
                  <SlidersHorizontal />
                </button>
              )}
            </div>
          )
        )}
      </div>
      {table ? (
        <League
          year={year}
          selected={id}
          open={(i) => {
            choose(i)
            setVenue(0)
            location.hash = 'profile'
          }}
        />
      ) : head ? (
        <HeadToHead
          key={[id, other, scope].join()}
          first={id}
          second={other}
          season={seasons[scope - 1]}
          pick={show}
          swap={() => {
            select(other)
            setOther(id)
          }}
        />
      ) : page === 'scout' ? (
        <Scout />
      ) : !a.length || (comparison && !b.length) ? (
        <div className="panel empty">
          <h3>{t('No matches', 'بازی‌ای پیدا نشد')}</h3>
          <p>{t('Try a different season or venue.', 'فصل یا محل بازی را تغییر بده.')}</p>
          <button className="btn primary" onClick={reset}>
            {t('Clear filters', 'حذف فیلترها')}
          </button>
        </div>
      ) : page === 'mining' ? (
        <Mining
          games={a}
          previous={(history[year + 1] ?? []).filter((g) => g.team === id && filter(g))}
          year={year}
        />
      ) : comparison ? (
        <>
          <div className="spread">
            <a
              className="inlineLink"
              href="#h2h"
              onClick={() => {
                select(id)
                setOther(other)
                setScope(0)
              }}
            >
              {pages.h2h} <ArrowUpRight />
            </a>
            <div className="seg">
              {[t('All matches', 'همه بازی‌ها'), t('Last 6', '۶ بازی اخیر')].map((v, i) => (
                <button key={i} aria-pressed={last === !!i} onClick={() => setLast(!!i)}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="pair">
            {[a, b].map((v, i) => (
              <button
                key={i}
                className="club panel teamPanel"
                style={clubStyle(clubs[v[0].team])}
                onClick={() => show(i ? 'two' : 'one')}
              >
                <Crest id={v[0].team} />
                <div>
                  <h3>{team(v[0].team)}</h3>
                  <span>
                    {num(stats(v).w)} {t('wins', 'برد')} · {num(stats(v).pts)} {t('pts', 'امتیاز')}
                  </span>
                </div>
                <ChevronDown />
              </button>
            ))}
          </div>
          <div className="duo" key={[id, other, last, year].join()}>
            <Chart a={a} b={b} />
            <Averages a={a} b={b} />
          </div>
          <Totals a={a} b={b} />
        </>
      ) : (
        <>
          <div className="panel spread selectedClub teamPanel" style={clubStyle(clubs[id])}>
            <button className="club" onClick={() => show('one')}>
              <Crest id={id} />
              <div>
                <h3>{team(id)}</h3>
                <span>
                  {num(s.n)} {t('matches', 'بازی')} · {venues[venue]} ·{' '}
                  <bdi>
                    {s.gd > 0 ? '+' : ''}
                    {num(s.gd)} {t('GD', 'تفاضل')}
                  </bdi>
                </span>
              </div>
              <ChevronDown />
            </button>
            <div className="formSummary">
              <a href="#table" className="rankLink">
                {t('League rank', 'رتبه لیگ')} <bdi>#{num(rank.find((r) => r.id === id)!.rank)}</bdi>
              </a>
              <Form games={a.slice(-6)} />
            </div>
            <div className="controls">
              <a
                className="btn"
                href="#h2h"
                onClick={() => {
                  select(id)
                  setOther(other)
                  setScope(0)
                }}
              >
                {t('Head-to-head', 'رودررو')}
              </a>
              <a className="btn" href="#compare">
                {pages.compare}
                <ArrowLeftRight />
              </a>
              <a href={profile ? '#mining' : '#profile'} className="btn primary">
                {profile ? pages.mining : pages.profile}
                <ArrowUpRight />
              </a>
            </div>
          </div>
          <div className="kpis">
            {kpi.map((name, i) => {
              const val = (profile ? [s.gf, s.ga, s.clean, s.rate] : [s.pts, s.gf, s.ga, s.w])[i]
              const spark = a.map(
                (g) =>
                  (profile
                    ? [g.gf, g.ga, +!g.ga, +('W' === result(g))]
                    : [g.gf > g.ga ? 3 : +(g.gf === g.ga), g.gf, g.ga, +('W' === result(g))])[i],
              )
              return (
                <article className="panel" key={name}>
                  <span>{name}</span>
                  <strong>{i === 3 && profile ? num(val, 1) + '%' : num(val)}</strong>
                  <small>
                    {i === 3
                      ? num(s.d) +
                        ' ' +
                        t('draws', 'مساوی') +
                        ' / ' +
                        num(s.l) +
                        ' ' +
                        t('losses', 'باخت')
                      : num(val / s.n, 2) + ' ' + t('per match', 'در هر بازی')}
                  </small>
                  <div className="spark" dir="ltr">
                    {spark.slice(-12).map((v, j) => (
                      <i key={j} style={{ height: Math.min(100, 10 + v * 22) + '%' }} />
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
          <div className="duo" key={[id, year, venue].join()}>
            <Chart a={a} bars={profile} />
            {profile ? <Averages a={a} b={games.filter(filter)} league /> : <Results games={a} />}
          </div>
          {profile ? (
            <article className="panel reveal">
              <div className="spread">
                <h3>{t('Match outcomes', 'نتایج مسابقات')}</h3>
                <Form games={a} />
                <a href="#compare" className="inlineLink">
                  {pages.compare}
                  <ArrowLeftRight />
                </a>
              </div>
            </article>
          ) : (
            <MatchLog data={a} key={'log-' + [id, year, venue].join()} />
          )}
        </>
      )}
      {picker && (
        <Dialog
          close={() => setPicker(null)}
          title={
            picker === 'filters' ? t('Season filters', 'فیلترهای فصل') : t('Find a team', 'انتخاب تیم')
          }
        >
          {picker === 'filters' ? (
            <div className="options">
              {filters}
              {vSelect}
              <button className="btn primary" onClick={() => setPicker(null)}>
                {t('Done', 'تأیید')}
              </button>
              <button onClick={reset}>{t('Clear filters', 'حذف فیلترها')}</button>
            </div>
          ) : (
            <>
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder={t('Search teams', 'جست‌وجوی تیم')}
                aria-label={t('Search teams', 'جست‌وجوی تیم')}
              />
              {visible.map((i) => (
                <button
                  key={i}
                  style={clubStyle(clubs[i])}
                  className="pickerRow"
                  onClick={() => choose(i)}
                >
                  <Crest id={i} />
                  {team(i)}
                  <ArrowUpRight />
                </button>
              ))}
              {!visible.length && <p>{t('No teams found', 'تیمی پیدا نشد')}</p>}
            </>
          )}
        </Dialog>
      )}
    </section>
  )
}

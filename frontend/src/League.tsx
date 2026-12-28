import { useState } from 'react'
import { ArrowUpRight, ChevronDown, ArrowLeftRight, Trophy, Goal, ShieldCheck } from 'lucide-react'
import { useAgent } from './Agent'
import { useLocale } from './locale'
import { Crest, Form } from './Charts'
import { clubStyle, kit } from './kits'
import { standings, meetings } from './data'

export function League({
  year,
  open,
  selected,
}: {
  year: number
  open: (id: number) => void
  selected: number
}) {
  const {
    data: { games, seasons, clubs },
  } = useAgent()
  const { team, t, num } = useLocale()
  const [sort, setSort] = useState<'points' | 'gf' | 'clean' | 'w'>('points')
  const table = standings(games[year], seasons[year], clubs)
  const order = (key: typeof sort) => [...table].sort((a, b) => b[key] - a[key] || a.rank - b.rank)
  const highlights = [
    { key: 'points', title: t('League leader', 'صدرنشین'), label: t('pts', 'امتیاز'), Icon: Trophy },
    { key: 'gf', title: t('Most goals', 'بیشترین گل زده'), label: t('goals', 'گل'), Icon: Goal },
    {
      key: 'clean',
      title: t('Most clean sheets', 'بیشترین کلین‌شیت'),
      label: t('clean sheets', 'کلین‌شیت'),
      Icon: ShieldCheck,
    },
  ] as const
  const measures = [
    ['n', t('PL', 'بازی'), t('Played', 'بازی')],
    ['w', t('W', 'برد'), t('Wins', 'برد')],
    ['d', t('D', 'تساوی'), t('Draws', 'مساوی')],
    ['l', t('L', 'باخت'), t('Losses', 'باخت')],
    ['gf', t('GF', 'زده'), t('Goals scored', 'گل زده')],
    ['ga', t('GA', 'خورده'), t('Goals conceded', 'گل خورده')],
    ['gd', t('GD', 'تفاضل'), t('Goal difference', 'تفاضل گل')],
    ['clean', t('CS', 'کلین‌شیت'), t('Clean sheets', 'کلین‌شیت')],
    ['points', t('Pts', 'امتیاز'), t('League points', 'امتیاز لیگ')],
  ] as const
  const columns = [...measures].sort(([a], [b]) => Number(b === sort) - Number(a === sort))
  const penalties = table.filter((r) => r.deducted)
  return (
    <>
      <section className="honours" key={year}>
        {highlights.map(({ title, label, key, Icon }) => {
          const row = order(key)[0]
          const ties = table.filter((r) => r[key] === row[key]).length - 1
          return (
            <button
              className="panel honour"
              onClick={() => open(row.id)}
              style={clubStyle(clubs[row.id])}
              key={key}
            >
              <div className="spread">
                <small>
                  <Icon />
                  {title}
                </small>
                <ArrowUpRight />
              </div>
              <div className="medalist">
                <Crest id={row.id} />
                <div>
                  <h3>{team(row.id)}</h3>
                  <span>
                    <b>{num(row[key])}</b> {label}
                    {ties > 0 && key !== 'points'
                      ? ' · ' + t('tied with ', 'مشترک با ') + num(ties) + t(' more', ' تیم')
                      : ''}
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </section>
      <article className="panel leaguePanel">
        <div className="spread">
          <h3>
            {t('Standings', 'جدول رده‌بندی')}{' '}
            <small>
              {' '}
              · {num(games[year].length / 2)} {t('matches', 'بازی')}
            </small>
          </h3>
          <div className="seg">
            {(['points', 'w', 'gf', 'clean'] as const).map((key, i) => (
              <button key={key} aria-pressed={sort === key} onClick={() => setSort(key)}>
                {
                  [
                    t('Points', 'امتیاز'),
                    t('Wins', 'برد'),
                    t('Goals', 'گل'),
                    t('Clean sheets', 'کلین‌شیت'),
                  ][i]
                }
              </button>
            ))}
          </div>
        </div>
        <div className="tableBox" data-lenis-prevent>
          <table className="leagueTable">
            <thead>
              <tr>
                <th>{t('Pos', 'رتبه')}</th>
                <th>{t('Club', 'باشگاه')}</th>
                {columns.map(([key, label, tooltip]) => (
                  <th key={key} title={tooltip} aria-sort={sort === key ? 'descending' : undefined}>
                    {label}
                  </th>
                ))}
                <th>{t('Last 5', '۵ بازی اخیر')}</th>
              </tr>
            </thead>
            <tbody key={year + sort}>
              {order(sort).map((row) => (
                <tr
                  key={row.id}
                  className={row.id === selected ? 'selectedRow' : ''}
                  style={clubStyle(clubs[row.id])}
                >
                  <td>
                    <b>{num(row.rank)}</b>
                  </td>
                  <td>
                    <button className="withLogo" onClick={() => open(row.id)}>
                      <Crest id={row.id} />
                      {team(row.id)}
                      {row.deducted > 0 && <sup>*</sup>}
                    </button>
                  </td>
                  {columns.map(([k]) => (
                    <td key={k} className={sort === k ? 'rankingValue' : ''}>
                      <bdi dir="ltr">
                        {k === 'gd' && row.gd > 0 ? '+' : ''}
                        {num(row[k])}
                      </bdi>
                    </td>
                  ))}
                  <td>
                    <Form games={row.form} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {penalties.length > 0 && (
          <p className="deductions">
            * {t('Points deducted', 'کسر امتیاز')} ·{' '}
            {penalties.map((r) => team(r.id) + ' −' + num(r.deducted)).join('  /  ')}
          </p>
        )}
        <p>
          {t(
            'League position uses points, goal difference, then goals scored. Select a club to open its profile.',
            'رتبه بر اساس امتیاز، تفاضل و سپس گل زده است. برای دیدن پروفایل، باشگاه را انتخاب کن.',
          )}
        </p>
      </article>
    </>
  )
}

type HeadProps = {
  first: number
  second: number
  season?: string
  pick: (p: 'one' | 'two') => void
  swap: () => void
}
export function HeadToHead({ first, second, season, pick, swap }: HeadProps) {
  const {
    data: { rows, clubs },
  } = useAgent()
  const { team, t, num } = useLocale()
  const [limit, more] = useState(8)
  const matches = meetings(rows, first, second, season)
  const outcomes = [first, null, second].map((id) => matches.filter((m) => m.winner === id).length)
  const goals = (id: number) => matches.reduce((n, m) => n + (m.h === id ? m.hg : m.ag), 0)
  const colors = [kit(clubs[first])[1], '#7e9193', kit(clubs[second])[1]]
  const sides = [first, second]
  return (
    <>
      <article className="panel headPanel">
        <div className="rivals">
          {sides.map((id, i) => (
            <button
              className="rival"
              style={clubStyle(clubs[id])}
              key={id}
              onClick={() => pick(i ? 'two' : 'one')}
            >
              <Crest id={id} />
              <h3>
                {team(id)} <ChevronDown />
              </h3>
              <small>
                {num(goals(id))} {t('goals scored', 'گل زده')}
              </small>
            </button>
          ))}
          <button className="swap" aria-label={t('Swap teams', 'جابجایی تیم‌ها')} onClick={swap}>
            <ArrowLeftRight />
          </button>
        </div>
        {matches.length > 0 ? (
          <div className="balance">
            <div className="balanceTitle">
              {num(matches.length)} {t('league meetings', 'دیدار لیگ')}
            </div>
            <div className="splitBar">
              {outcomes.map(
                (v, i) => v > 0 && <i key={i} style={{ flex: v, background: colors[i] }} />,
              )}
            </div>
            <div className="balanceNumbers">
              {outcomes.map((v, i) => (
                <div key={i}>
                  <strong>{num(v)}</strong>
                  <span>{i === 1 ? t('Draws', 'مساوی') : t('Wins', 'برد')}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="noMeeting">
            {t(
              'No league meetings in this period. Try another season or another team.',
              'در این بازه دیداری در لیگ ثبت نشده. فصل یا تیم دیگری را انتخاب کن.',
            )}
          </p>
        )}
      </article>
      {matches.length > 0 && (
        <article className="panel meetings">
          <div className="spread">
            <h3>{t('Match history', 'تاریخچه دیدارها')}</h3>
            <span>{t('Home team on the left', 'میزبان در سمت چپ')}</span>
          </div>
          {matches.slice(0, limit).map((m) => (
            <div className="meeting" key={m.date}>
              <time dateTime={m.date} dir="ltr">
                {m.date}
              </time>
              <div className="scoreLine">
                <div className={m.winner === m.h ? 'victor' : ''}>
                  {team(m.h)}
                  <Crest id={m.h} />
                </div>
                <b dir="ltr">
                  {num(m.hg)} – {num(m.ag)}
                </b>
                <div className={m.winner === m.a ? 'victor' : ''}>
                  <Crest id={m.a} />
                  {team(m.a)}
                </div>
              </div>
              <small dir="ltr">{m.season}</small>
            </div>
          ))}
          {limit < matches.length && (
            <button className="btn showOlder" onClick={() => more(limit + 8)}>
              {t('Show older matches', 'دیدارهای قدیمی‌تر')}
              <ChevronDown />
            </button>
          )}
        </article>
      )}
    </>
  )
}

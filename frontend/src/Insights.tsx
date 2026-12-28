import { useState } from 'react'
import { CheckCircle2, Play, FileCode2 } from 'lucide-react'
import { Choice } from './Controls'
import { type Game, type Row, interval, stats, correlation } from './data'
import { useAgent, archiveOnly } from './Agent'
import { useLocale } from './locale'

export function Mining({ games, previous, year }: { games: Game[]; previous: Game[]; year: number }) {
  const { t, num, team } = useLocale()
  const [cut, setCut] = useState(13)
  const {
    data: { seasons },
  } = useAgent()
  const known = games.filter((g): g is Game & { shots: number } => g.shots !== null)
  const groups = [known.filter((g) => g.shots >= cut), known.filter((g) => g.shots < cut)]
  const high = stats(groups[0]),
    low = stats(groups[1]),
    s = stats(games),
    p = stats(previous)
  return (
    <>
      <div className="panel finding">
        <p className="eyebrow">
          {team(games[0].team)}　/　{t('Shot volume', 'تعداد شوت')}
        </p>
        <h2>
          {high.n
            ? t(
                'Won ' + high.w + ' of ' + high.n + ' games with at least ' + cut + ' shots.',
                'با حداقل ' + num(cut) + ' شوت، ' + num(high.w) + ' برد از ' + num(high.n) + ' بازی.',
              )
            : t('No games above this threshold.', 'بازی با این تعداد شوت پیدا نشد.')}
        </h2>
        <p>
          {t(
            'With fewer shots, the team won ' +
              low.w +
              ' of ' +
              low.n +
              '. This small sample is sensitive to opponent strength.',
            'با شوت کمتر، تیم از ' +
              num(low.n) +
              ' بازی، ' +
              num(low.w) +
              ' برد داشت. قدرت حریف می‌تواند روی این الگو اثر بگذارد.',
          )}
        </p>
        <label>
          {t('Shot threshold', 'آستانهٔ شوت')} <b>{num(cut)}</b>
          <input
            type="range"
            min="7"
            max="30"
            step="1"
            value={cut}
            onChange={(e) => setCut(+e.target.value)}
          />
        </label>
      </div>
      <div className="pair">
        <article className="panel">
          <h3>{t('Win rate by shot count', 'درصد برد بر اساس تعداد شوت')}</h3>
          <p>
            {t('95% Wilson intervals', 'بازه اطمینان ۹۵٪ ویلسون')} · {num(known.length)} / {num(s.n)}{' '}
            {t('matches with shot data', 'بازی با آمار شوت')}
          </p>
          {groups.map((g, i) => {
            const v = interval(g)
            return (
              <div key={i} className="dist">
                <div className="spread">
                  <bdi>
                    {i ? num(0) + '–' + num(cut - 1) : num(cut) + '+'} {t('shots', 'شوت')}
                  </bdi>
                  <bdi>
                    {v ? num(v[1], 1) + '%  (' + num(v[0], 1) + '–' + num(v[2], 1) + '%)' : '—'}
                  </bdi>
                </div>
                <div className="axis">
                  {v && (
                    <>
                      <i style={{ left: v[0] + '%', width: v[2] - v[0] + '%' }} />
                      <b style={{ left: v[1] + '%' }} />
                    </>
                  )}
                </div>
              </div>
            )
          })}
          <div className="spread" dir="ltr">
            <span>{num(0)}%</span>
            <span>{num(50)}%</span>
            <span>{num(100)}%</span>
          </div>
        </article>
        <article className="panel">
          <h3>{t('What moves with points?', 'همبستگی با امتیاز')}</h3>
          <p>{t('Pearson correlation', 'ضریب همبستگی پیرسون')}</p>
          {['shots', 'ga', 'home'].map((k, i) => {
            const r = correlation(k === 'shots' ? known : games, (g) =>
              Number(g[k as 'shots' | 'ga' | 'home']),
            )
            return (
              <div key={k} className="corr">
                <span>
                  {[t('Shots', 'شوت'), t('Goals allowed', 'گل خورده'), t('Home venue', 'میزبانی')][i]}
                </span>
                <div className="axis">
                  <i
                    style={{
                      left: 50 + Math.min(0, r ?? 0) * 50 + '%',
                      width: Math.abs(r ?? 0) * 50 + '%',
                      background: (r ?? 0) < 0 ? '#ff896f' : 'var(--lime)',
                    }}
                  />
                </div>
                <bdi>{r === null ? '—' : (r > 0 ? '+' : '') + num(r, 2)}</bdi>
              </div>
            )
          })}
          <small>
            {t(
              'Correlation alone cannot establish cause or predict a result.',
              'همبستگی به‌تنهایی علت را مشخص نمی‌کند و نتیجه را پیش‌بینی نمی‌کند.',
            )}
          </small>
        </article>
      </div>
      <article className="panel reveal">
        <h3>{t('Season comparison', 'مقایسه فصل‌ها')}</h3>
        <table>
          <thead>
            <tr>
              {[
                t('Season', 'فصل'),
                t('Played', 'بازی'),
                t('Points earned', 'امتیاز کسب‌شده'),
                t('For', 'زده'),
                t('Against', 'خورده'),
              ].map((v) => (
                <th key={v}>{v}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(p.n ? [s, p] : [s]).map((v, i) => (
              <tr key={i}>
                <td dir="ltr">{seasons[year + i]}</td>
                <td>{num(v.n)}</td>
                <td>{num(v.pts)}</td>
                <td>{num(v.gf)}</td>
                <td>{num(v.ga)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!p.n && (
          <p>
            {t(
              'No earlier season available for this team and filter.',
              'با این فیلتر برای این تیم در فصل قبل بازی ثبت نشده است.',
            )}
          </p>
        )}
      </article>
    </>
  )
}

function download(rows: Row[], clubs: string[], format: string, season: string) {
  const matches = rows.map(([season, date, h, a, hg, ag, hs, as, source]) => ({
    season,
    date,
    home: clubs[h],
    away: clubs[a],
    home_goals: hg,
    away_goals: ag,
    home_shots: hs,
    away_shots: as,
    source,
  }))
  const csv = format === 'CSV'
  const body = csv
    ? [
        Object.keys(matches[0]).join(','),
        ...matches.map((g) =>
          Object.values(g)
            .map((v) => (v == null ? '' : JSON.stringify(v)))
            .join(','),
        ),
      ].join('\r\n')
    : JSON.stringify(matches, null, 2)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([body], { type: csv ? 'text/csv;charset=utf-8' : 'application/json' }),
  )
  link.download = 'thirdline-' + season + '.' + format.toLowerCase()
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function Scout() {
  const { t, num, team } = useLocale()
  const { data, busy, status, refresh } = useAgent()
  const [year, setYear] = useState(0)
  const season = data.seasons[year]
  const rows = season ? data.rows.filter((r) => r[0] === season) : data.rows
  const rich = rows.filter((r) => r[6] !== null && r[7] !== null).length
  const local = data.mode === 'local'
  const unavailable = status === 'offline' || status === 'warning'
  return (
    <>
      <div className="pair">
        <article className="panel settings">
          <h3>{t('Premier League', 'لیگ برتر انگلیس')}</h3>
          <fieldset disabled={busy}>
            <label>{t('Season for preview and download', 'فصل برای نمایش و دانلود')}</label>
            <Choice
              label={t('Season', 'فصل')}
              value={year}
              onChange={setYear}
              values={[...data.seasons, t('All seasons', 'همهٔ فصل‌ها')]}
            />
          </fieldset>
          <p>
            {archiveOnly
              ? t(
                  'This demo uses a saved agent report. Select a season to preview or download the matches.',
                  'این دمو از گزارش ذخیره‌شدهٔ ایجنت استفاده می‌کند. فصل دلخواه را برای مشاهده یا دانلود انتخاب کن.',
                )
              : local
                ? t(
                    'The Python agent checks Football-Data and Premier League results, then rebuilds the local database.',
                    'ایجنت پایتون نتایج فوتبال‌دیتا و لیگ برتر را بررسی و دیتابیس محلی را به‌روز می‌کند.',
                  )
                : t(
                    'This archive comes from the Python agent. Refresh checks the Premier League feed for new final scores.',
                    'آرشیو از ایجنت پایتون گرفته شده است. به‌روزرسانی، نتایج نهایی جدید را از لیگ برتر می‌گیرد.',
                  )}
          </p>
          {!archiveOnly && (
            <button className="btn primary" disabled={busy} onClick={refresh}>
              <Play />
              {busy
                ? t('Checking sources…', 'بررسی منابع…')
                : local
                  ? t('Run agent', 'اجرای ایجنت')
                  : t('Refresh results', 'به‌روزرسانی نتایج')}
            </button>
          )}
          <p role="status">
            {busy
              ? t('Keeping your results on screen.', 'نتایج قبلی در دسترس‌اند.')
              : unavailable
                ? t(
                    'Refresh incomplete. Showing saved data.',
                    'به‌روزرسانی کامل نشد. اطلاعات ذخیره‌شده نمایش داده می‌شود.',
                  )
                : status === 'updated'
                  ? t('Sources checked.', 'منابع بررسی شدند.')
                  : t('Latest recorded match', 'آخرین بازی ثبت‌شده')}{' '}
            · <bdi>{data.latest}</bdi>
          </p>
        </article>
        <article className="panel run">
          <div className="spread">
            <p className="eyebrow">{season ?? t('All seasons', 'همهٔ فصل‌ها')}</p>
            <span className="inlineLink">
              {!unavailable && <CheckCircle2 />}
              {local ? 'SQLite' : t('Agent archive', 'آرشیو ایجنت')}
            </span>
          </div>
          <h2 dir="ltr">{num(rows.length)}</h2>
          <p>{t('Completed matches', 'بازی پایان‌یافته')}</p>
          <progress
            value={busy ? undefined : rich}
            max={rows.length}
            aria-label={t('Shot coverage', 'پوشش شوت')}
          />
          <div className="spread">
            <span>{t('Both shot counts recorded', 'آمار شوت هر دو تیم')}</span>
            <bdi>
              {num(rich)} / {num(rows.length)}
            </bdi>
          </div>
          <div className="spread">
            <span>{t('Last match in selection', 'آخرین بازی انتخاب‌شده')}</span>
            <bdi>{rows[rows.length - 1][1]}</bdi>
          </div>
          <div className="spread">
            <span>{t('Agent report date', 'تاریخ گزارش ایجنت')}</span>
            <bdi>{data.asOf}</bdi>
          </div>
        </article>
      </div>
      <article className="panel reveal">
        <div className="spread">
          <h3>{t('Latest results', 'آخرین نتایج')}</h3>
          <div className="controls">
            {['CSV', 'JSON'].map((v) => (
              <button
                className="btn"
                key={v}
                onClick={() => download(rows, data.clubs, v, season ?? 'all')}
              >
                <FileCode2 />
                {v}
              </button>
            ))}
          </div>
        </div>
        <p>
          {t(
            'Download all selected matches. Missing shots are excluded from averages.',
            'همهٔ بازی‌های انتخاب‌شده را دانلود کن. آمار شوت ناموجود در میانگین لحاظ نمی‌شود.',
          )}
        </p>
        <div className="tableBox" data-lenis-prevent>
          <table>
            <thead>
              <tr>
                {[
                  t('Date', 'تاریخ'),
                  t('Home', 'میزبان'),
                  t('Score', 'نتیجه'),
                  t('Away', 'مهمان'),
                  t('Source', 'منبع'),
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .slice(-6)
                .reverse()
                .map(([, date, h, a, hg, ag, , , source]) => (
                  <tr key={date + h}>
                    <td dir="ltr">{date}</td>
                    <td>{team(h)}</td>
                    <td dir="ltr">
                      {num(hg)} – {num(ag)}
                    </td>
                    <td>{team(a)}</td>
                    <td>{source}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </article>
      <article className="panel reveal">
        <h3>{t('Model accuracy on held-out matches', 'دقت مدل روی بازی‌های آزمون')}</h3>
        {data.metrics.map((m) => (
          <div className="spread modelRow" key={m.model}>
            <span>
              {m.model === 'softmax'
                ? t('Softmax', 'سافت‌مکس')
                : t('Historical frequency', 'فراوانی نتایج گذشته')}
            </span>
            <bdi>
              {m.test_season} · {num(m.test_matches)} {t('matches', 'بازی')}
            </bdi>
            <bdi className="lime">{num(m.accuracy * 100, 1)}%</bdi>
          </div>
        ))}
      </article>
    </>
  )
}

import { useState, useLayoutEffect, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/vazirmatn/index.css'
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  Menu,
  X,
  Globe2,
  FlaskConical,
  RotateCcw,
} from 'lucide-react'
import { Language, useLocale, type Page } from './locale'
import { AgentProvider, useAgent } from './Agent'
import { stats, standings } from './data'
import { Crest } from './Charts'
import { Pitch } from './Pitch'
import { Workspace } from './Workspace'
import './styles.css'
import './league.css'

function Intro() {
  const { t, fa, pages, team, num } = useLocale()
  const { data } = useAgent()
  const games = data.games[0].filter((g) => g.team === 0)
  const shots = games.flatMap((g) => (g.shots === null ? [] : [g.shots])).slice(-12)
  const high = stats(games.filter((g) => g.shots !== null && g.shots >= 13))
  const [finished, finish] = useState(false)
  const leaders = standings(data.games[0], data.seasons[0], data.clubs).slice(0, 3)
  const links = [
    [
      'overview',
      t('Explore teams', 'بررسی تیم‌ها'),
      num(data.clubs.length) +
        ' ' +
        t('clubs', 'باشگاه') +
        '  /  ' +
        num(data.rows.length) +
        ' ' +
        t('matches', 'بازی'),
    ],
    ['table', pages.table, t('Top three', 'سه تیم برتر')],
    ['h2h', pages.h2h, team(0) + t(' vs ', ' مقابل ') + team(1)],
  ]
  return (
    <>
      <section className="hero">
        <div className="copy">
          <p className="eyebrow">{t('Football intelligence  /  01', 'تحلیل فوتبال  /  ۰۱')}</p>
          <h1>
            <span>{t('Read the', 'بازی رو')}</span> <em>{t('Game.', 'بخون.')}</em>
          </h1>
          <p className="desc">
            {t(
              'Explore form, compare clubs and trace every finding back to the match that shaped it.',
              'عملکرد تیم‌ها را بررسی کن، باشگاه‌ها را مقایسه کن و ببین هر نتیجه از کدام بازی به دست آمده.',
            )}
          </p>
          <div className="actions flex gap-4">
            <a className="btn primary" href="#overview">
              {t('Open dashboard', 'ورود به داشبورد')}
              <ArrowUpRight />
            </a>
            {finished ? (
              <button className="btn" onClick={() => finish(false)}>
                {t('Try again', 'شوت دوباره')}
                <RotateCcw />
              </button>
            ) : (
              <a className="btn" href="#mining">
                {t('View patterns', 'بررسی الگوها')}
                <ChartNoAxesCombined />
              </a>
            )}
          </div>
        </div>
        <Pitch finished={finished} onFinish={finish} />
      </section>
      <div className="launchpad">
        <p className="eyebrow">
          {t('Premier League', 'لیگ برتر انگلیس') + '  /  ' + data.seasons[0] + '  •  ' + data.latest}
        </p>
        <div className="shortcuts">
          {links.map(([href, title, sub], i) => (
            <a key={href} href={'#' + href}>
              <small>{fa ? '۰' + ['۱', '۲', '۳'][i] : '0' + (i + 1)}</small>
              <div>
                <h3>{title}</h3>
                {href === 'table' ? (
                  <span className="topThree">
                    {leaders.map((r) => (
                      <span className="miniLeader" key={r.id} title={team(r.id)}>
                        <Crest id={r.id} />
                        {num(r.points)}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span>{sub}</span>
                )}
              </div>
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </div>
      <section className="feature reveal">
        <div>
          <p className="eyebrow">{team(0) + '  /  ' + data.seasons[0]}</p>
          <h2>{t('Shots & results', 'شوت و نتیجه')}</h2>
          <p>
            {t(
              team(0) +
                ' won ' +
                high.w +
                ' of ' +
                high.n +
                ' matches with at least 13 shots. Explore the full season.',
              team(0) +
                ' از ' +
                num(high.n) +
                ' بازی با حداقل ۱۳ شوت، ' +
                num(high.w) +
                ' بازی را برده. عملکرد کل فصل را ببین.',
            )}
          </p>
          <a href="#mining" className="btn primary">
            {pages.mining}
            <ArrowUpRight />
          </a>
        </div>
        <div className="shotBars" dir="ltr">
          {shots.map((v, i) => (
            <div
              key={i}
              style={{ height: (v * 90) / Math.max(1, ...shots) + '%' }}
              className={v >= 13 ? 'strong' : ''}
            >
              <span>{fa ? v.toLocaleString('fa') : v}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function route(): Page {
  const key = location.hash.slice(1)
  return (
    ['overview', 'table', 'h2h', 'profile', 'compare', 'mining', 'scout'].includes(key) ? key : 'home'
  ) as Page
}

function Site({ swap }: { swap: () => void }) {
  const { t, fa, pages } = useLocale()
  const { data, status } = useAgent()
  const [page, setPage] = useState(route)
  const [menu, setMenu] = useState(false)
  const scroller = useRef<Lenis | null>(null)
  const nav = (Object.keys(pages) as Page[]).filter((k) => k !== 'home' && k !== 'profile')
  useLayoutEffect(() => {
    document.documentElement.lang = fa ? 'fa' : 'en'
    document.documentElement.dir = fa ? 'rtl' : 'ltr'
    document.title =
      'Thirdline — ' + (page === 'home' ? t('Football Intelligence', 'تحلیل فوتبال') : pages[page])
  }, [fa, page])
  useEffect(() => {
    const change = () => {
      setPage(route())
      setMenu(false)
    }
    function esc(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', esc)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function setup() {
      scroller.current?.destroy()
      scroller.current = media.matches
        ? null
        : new Lenis({ autoRaf: true, lerp: 0.115, smoothWheel: true, allowNestedScroll: true })
    }
    setup()
    media.addEventListener('change', setup)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', esc)
      media.removeEventListener('change', setup)
      scroller.current?.destroy()
    }
  }, [])
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    scroller.current?.scrollTo(0, { immediate: true, force: true })
    const boot = document.getElementById('boot')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      boot?.remove()
      return
    }
    let active = true
    const context = gsap.context(() => {})
    const obs = new IntersectionObserver(
      (events) =>
        events.forEach((e) => {
          if (e.isIntersecting) {
            obs.unobserve(e.target)
            if (e.boundingClientRect.top > 40)
              context.add(() =>
                gsap.from(e.target, {
                  opacity: 0,
                  y: 22,
                  duration: 0.65,
                  ease: 'power3.out',
                  clearProps: 'transform,opacity',
                }),
              )
          }
        }),
      { threshold: 0.04 },
    )
    async function begin() {
      if (boot)
        await Promise.all([
          Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1400))]),
          new Promise((r) => setTimeout(r, Math.max(0, 835 - performance.now()))),
        ])
      if (!active) return
      context.add(() => {
        if (boot) gsap.to(boot, { opacity: 0, duration: 0.32, onComplete: () => boot.remove() })
        if (page === 'home') {
          gsap.from('.copy > p,.copy h1 span,.copy h1 em,.actions', {
            opacity: 0,
            y: 24,
            duration: 0.74,
            stagger: 0.074,
            ease: 'power3.out',
            clearProps: 'opacity,transform',
          })
          gsap.from('.pitch', {
            opacity: 0,
            scale: 0.97,
            duration: 1.04,
            ease: 'power3.out',
            clearProps: 'opacity,transform',
          })
          gsap.from('.shortcuts a', {
            opacity: 0,
            y: 15,
            duration: 0.6,
            delay: 0.3,
            stagger: 0.07,
            clearProps: 'opacity,transform',
          })
        } else
          gsap.from('.workspace', {
            opacity: 0,
            y: 10,
            duration: 0.39,
            clearProps: 'opacity,transform',
          })
        document.querySelectorAll('.reveal').forEach((el) => {
          if (el.getBoundingClientRect().top > window.innerHeight * 0.95) obs.observe(el)
        })
      })
    }
    begin()
    return () => {
      active = false
      context.revert()
      obs.disconnect()
    }
  }, [page])
  return (
    <>
      <header className="header">
        <div className="shell bar">
          <a
            href="#home"
            className="brand"
            dir="ltr"
            onClick={() => {
              setMenu(false)
              if (scroller.current) scroller.current.scrollTo(0)
              else window.scrollTo(0, 0)
            }}
          >
            <img src="./mark.svg" alt="" />
            THIRDLINE
          </a>
          <nav className={menu ? 'open' : ''} aria-label={t('Navigation', 'ناوبری')}>
            {nav.map((k) => (
              <a
                href={'#' + k}
                onClick={() => setMenu(false)}
                key={k}
                aria-current={
                  page === k || (page === 'profile' && k === 'overview') ? 'page' : undefined
                }
              >
                {pages[k]}
              </a>
            ))}
          </nav>
          <div className="tools flex items-center">
            <button
              className="language"
              aria-label={t('تغییر زبان به فارسی', 'Switch to English')}
              onClick={() => {
                setMenu(false)
                swap()
              }}
            >
              <Globe2 size={17} />
              {fa ? 'EN' : 'فارسی'}
            </button>
            {page === 'home' ? (
              <a className="btn primary headLink" href="#overview">
                {t('Open dashboard', 'ورود به داشبورد')}
                <ArrowUpRight />
              </a>
            ) : (
              <a href="#scout" className="sampleBadge">
                <FlaskConical size={17} />
                {data.latest}
              </a>
            )}
            <button
              className="hamburger"
              aria-expanded={menu}
              aria-label={t('Toggle navigation', 'فهرست')}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {menu && (
        <button
          className="scrim"
          onClick={() => setMenu(false)}
          aria-label={t('Close menu', 'بستن فهرست')}
        />
      )}
      <main className="shell">
        {(status === 'offline' || status === 'warning') && (
          <p role="status" className="agentNotice">
            {t(
              'Some sources are unavailable. Showing saved results through ',
              'دریافت کامل اطلاعات ممکن نشد. نمایش نتایج ذخیره‌شده تا ',
            )}
            <bdi>{data.latest}</bdi> ·{' '}
            <a href="#scout">
              {t('Check your connection and retry', 'اتصال اینترنت را بررسی کن و دوباره تلاش کن')}
            </a>
          </p>
        )}
        {page === 'home' ? <Intro /> : <Workspace page={page} />}
      </main>
      <footer className="shell foot">
        <a href="#home" className="brand" dir="ltr">
          <img src="./mark.svg" alt="" />
          THIRDLINE
        </a>
        <span>
          {t('Premier League  /  Through ', 'لیگ برتر انگلیس  /  تا ')}
          <bdi>{data.latest}</bdi>
        </span>
        <a className="inlineLink" href={page === 'scout' ? '#overview' : '#scout'}>
          {page === 'scout' ? pages.overview : t('View source in DataScout', 'دیدن منبع در داده‌یاب')}
          <ArrowUpRight />
        </a>
      </footer>
    </>
  )
}
function App() {
  const [fa, setFa] = useState(() => {
    try {
      return localStorage.getItem('thirdline.language') === 'fa'
    } catch {
      return false
    }
  })
  return (
    <Language.Provider value={fa}>
      <AgentProvider fa={fa}>
        <Site
          swap={() => {
            setFa(!fa)
            try {
              localStorage.setItem('thirdline.language', fa ? 'en' : 'fa')
            } catch {}
          }}
        />
      </AgentProvider>
    </Language.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

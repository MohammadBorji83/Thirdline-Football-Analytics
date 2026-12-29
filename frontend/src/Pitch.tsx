import { useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from 'react'
import gsap from 'gsap'
import { Crosshair, RotateCcw } from 'lucide-react'
import { useLocale } from './locale'

type Point = { x: number; y: number }
// All coordinates use the 760 × 642 viewBox of the stadium and goal.
const spot = { x: 380, y: 500 }
const initial = { x: 574, y: 202 }
const constrain = (x: number, y: number): Point => ({
  x: Math.max(138, Math.min(622, x)),
  y: Math.max(182, Math.min(297, y)),
})

function randomShot(previous: Point) {
  // Change lanes on consecutive taps and vary the height inside the net.
  const lane = Math.min(2, Math.floor((previous.x - 138) / 162))
  const next = (lane + 1 + Math.floor(Math.random() * 2)) % 3
  return { x: 146 + next * 162 + Math.random() * 144, y: 182 + Math.random() * 115 }
}
function path(target: Point, p: number) {
  const lift = 4 * p * (1 - p)
  return {
    x: spot.x + (target.x - spot.x) * (p - 0.085 * lift),
    y: spot.y + (target.y - spot.y) * p - 54 * lift,
  }
}

export function Pitch({ finished, onFinish }: { finished: boolean; onFinish: (v: boolean) => void }) {
  const { t, fa } = useLocale()
  const stage = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLButtonElement>(null)
  const net = useRef<HTMLImageElement>(null)
  const [aim, setAim] = useState(initial)
  const [flying, setFlying] = useState(false)
  const drag = useRef<(Point & { id: number }) | null>(null)
  const motion = useRef<gsap.core.Timeline | null>(null)
  const previous = useRef(initial)
  const keyboardAim = useRef(false)
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function position(clientX: number, clientY: number) {
    const r = stage.current!.getBoundingClientRect()
    return { x: (760 * (clientX - r.left)) / r.width, y: (642 * (clientY - r.top)) / r.height }
  }
  function aimDrag(e: PointerEvent) {
    const start = drag.current!
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y
    if (Math.hypot(dx, dy) < 6) return null
    const p = position(e.clientX, e.clientY)
    if (p.y <= 332) return constrain(p.x, p.y)
    // A short swipe still reaches the net.
    const scale = 760 / stage.current!.getBoundingClientRect().width
    return constrain(spot.x + dx * scale * 1.65, 297 + dy * scale * 0.67)
  }

  useLayoutEffect(() => {
    if (finished) return
    const el = ball.current!
    const goal = net.current!
    const returning = motion.current !== null
    motion.current?.kill()
    gsap.set(goal, { clearProps: 'transform,transformOrigin' })
    gsap.to(el, {
      xPercent: 0,
      yPercent: 0,
      scale: 1,
      rotation: 0,
      duration: returning && !reduced() ? 0.32 : 0,
      ease: 'power2.out',
      overwrite: true,
    })
    return () => {
      gsap.killTweensOf(el)
    }
  }, [finished])
  useLayoutEffect(
    () => () => {
      motion.current?.kill()
    },
    [],
  )

  function shoot(target: Point) {
    if (flying || finished) return
    const el = ball.current!
    const quiet = reduced()
    keyboardAim.current = false
    previous.current = target
    setAim(target)
    setFlying(true)
    gsap.killTweensOf(el)
    gsap.set(el, { xPercent: 0, yPercent: 0, rotation: 0, scale: 1 })
    const move = gsap.quickSetter(el, 'css')
    const spin = target.x < spot.x ? -510 : 510
    const progress = { p: 0 }
    const tl = gsap.timeline()
    motion.current = tl
    tl.to(progress, {
      p: 1,
      duration: quiet ? 0.04 : 0.58 + Math.abs(target.x - 380) * 0.0004,
      ease: 'power1.out',
      onUpdate() {
        const p = progress.p
        const point = path(target, p)
        move({
          xPercent: ((point.x - spot.x) * 100) / 126,
          yPercent: ((point.y - spot.y) * 100) / 126,
          rotation: p * spin,
          scale: 1 - 0.63 * p,
        })
      },
    })
    tl.call(() => {
      setFlying(false)
      onFinish(true)
    })
    if (!quiet) {
      tl.to(net.current, {
        scaleX: 1.021,
        scaleY: 1.042,
        transformOrigin: 100 - target.x / 7.6 + '% ' + (target.y < 238 ? '52%' : '22%'),
        duration: 0.12,
        repeat: 1,
        yoyo: true,
        ease: 'power1.out',
      })
      tl.to(el, { scale: 0.42, rotation: spin * 1.08, duration: 0.23, ease: 'back.out(2)' }, '<')
    }
    tl.call(() => onFinish(false), [], '+=2.05')
  }
  const status = flying
    ? t('Shot in flight', 'توپ در حال حرکت')
    : finished
      ? t('Shoot again', 'شوت دوباره')
      : t('Tap the ball or aim anywhere in the goal', 'روی توپ بزن یا هر جای دروازه رو نشونه بگیر')
  const keys: Record<string, Point> = {
    ArrowLeft: { x: -76, y: 0 },
    ArrowRight: { x: 76, y: 0 },
    ArrowUp: { x: 0, y: -34 },
    ArrowDown: { x: 0, y: 34 },
  }
  return (
    <div dir="ltr" className={'pitch ' + (finished ? 'scored ' : flying ? 'flying' : '')} ref={stage}>
      <img className="scene" src="./stadium.svg" alt="" draggable="false" />
      <img className="scene net" ref={net} src="./goal.svg" alt="" draggable="false" />
      <img className="scene marker" src="./spot.svg" alt="" draggable="false" />
      <span className="distance">{t('7.32 M', '۷٫۳۲ متر')}</span>
      <div className="spotLabel" dir={fa ? 'rtl' : 'ltr'}>
        <b>{t('FIG. 01  /  11 M', 'شکل ۰۱  /  ۱۱ متر')}</b>
        {t('Penalty spot', 'نقطه پنالتی')}
      </div>
      <svg className="scene arc" viewBox="0 0 760 642" aria-hidden="true">
        {Array.from({ length: 27 }, (_, i) => {
          const u = (i + 1) / 30
          const pt = path(aim, u)
          return (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r={i % 3 === 2 ? 3 : 1.65}
              fill="#c3f652"
              opacity={0.3 + 0.67 * u}
            />
          )
        })}
      </svg>
      <button
        className="goalArea"
        type="button"
        disabled={flying || finished}
        aria-label={t('Shoot at the target', 'شوت به نقطهٔ هدف')}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || flying || finished || drag.current) return
          const p = position(e.clientX, e.clientY)
          setAim(constrain(p.x, p.y))
        }}
        onClick={(e) => {
          if (drag.current) return
          const p = position(e.clientX, e.clientY)
          shoot(e.detail === 0 ? aim : constrain(p.x, p.y))
        }}
      />
      <span
        aria-hidden="true"
        className="target selected"
        style={{ left: aim.x / 7.6 + '%', top: aim.y / 6.42 + '%' }}
      >
        <Crosshair />
      </span>
      <div className="shadowBall" />
      <button
        ref={ball}
        type="button"
        className="football"
        aria-label={t(
          'Shoot. Use arrow keys to aim and Enter to kick.',
          'با کلیدهای جهت نشانه بگیر و با اینتر شوت کن',
        )}
        aria-disabled={flying || finished}
        onKeyDown={(e) => {
          if (flying || finished || !Object.hasOwn(keys, e.key)) return
          e.preventDefault()
          keyboardAim.current = true
          const d = keys[e.key]
          setAim((a) => constrain(a.x + d.x, a.y + d.y))
        }}
        onClick={(e) => {
          if (e.detail === 0) shoot(keyboardAim.current ? aim : randomShot(previous.current))
        }}
        onPointerDown={(e) => {
          if (flying || finished || e.button !== 0 || drag.current) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId) return
          const p = aimDrag(e)
          if (p) setAim(p)
        }}
        onPointerUp={(e) => {
          if (drag.current?.id !== e.pointerId) return
          const target = aimDrag(e)
          drag.current = null
          shoot(target ?? randomShot(previous.current))
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
      >
        <img alt="" src="./ball.svg" draggable="false" />
      </button>
      {finished && (
        <div className="celebration" aria-hidden="true">
          <div className="impact" style={{ left: aim.x / 7.6 + '%', top: aim.y / 6.42 + '%' }} />
          <div className="goalShout" lang="en" dir="ltr">
            GOALLLLL<span>!!!!!!!!!!!!!!!!</span>
          </div>
          {Array.from({ length: 30 }, (_, i) => {
            const angle = (i * 137.5 * Math.PI) / 180
            const size = 19 + (i % 6) * 4
            return (
              <i
                key={i}
                style={
                  {
                    '--dx': Math.cos(angle) * size + 'cqw',
                    '--dy': Math.sin(angle) * size - 10 + 'cqw',
                    '--delay': (i % 5) * 24 + 'ms',
                    '--spin': (i % 2 ? 1 : -1) * (240 + i * 19) + 'deg',
                  } as CSSProperties
                }
              />
            )
          })}
        </div>
      )}
      <div className="pitchHint" role="status" dir={fa ? 'rtl' : 'ltr'}>
        {finished ? (
          <button onClick={() => onFinish(false)}>
            <span className="sr-only">{t('Goal!', 'گل!')}</span>
            {status}
            <RotateCcw size={15} />
          </button>
        ) : (
          status
        )}
      </div>
    </div>
  )
}

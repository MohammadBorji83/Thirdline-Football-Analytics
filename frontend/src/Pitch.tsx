import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import gsap from 'gsap'
import { Crosshair, RotateCcw } from 'lucide-react'
import { useLocale } from './locale'

type Side = -1 | 1
export function Pitch({ finished, onFinish }: { finished: boolean; onFinish: (v: boolean) => void }) {
  const { t, fa } = useLocale()
  const stage = useRef<HTMLDivElement>(null),
    ball = useRef<HTMLButtonElement>(null)
  const [aim, setAim] = useState<Side>(1),
    [flying, setFlying] = useState(false)
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const motion = useRef<gsap.core.Timeline | null>(null)
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function reset() {
    motion.current?.kill()
    onFinish(false)
    setFlying(false)
    gsap.to(ball.current, {
      xPercent: 0,
      yPercent: 0,
      scale: 1,
      rotation: 0,
      duration: reduced() ? 0 : 0.45,
      ease: 'power3.out',
    })
  }
  useLayoutEffect(() => {
    if (!finished && !flying) reset()
  }, [finished])
  useLayoutEffect(
    () => () => {
      motion.current?.kill()
      gsap.killTweensOf(ball.current)
    },
    [],
  )
  function shoot(side: Side) {
    if (flying) return
    if (finished) {
      reset()
      return
    }
    setAim(side)
    setFlying(true)
    const el = ball.current!,
      rise = (-293 / 126) * 100,
      across = (207 / 126) * 100 * side
    gsap.killTweensOf(el)
    const fromX = Number(gsap.getProperty(el, 'xPercent')),
      fromY = Number(gsap.getProperty(el, 'yPercent'))
    const v = { p: 0 }
    const move = gsap.quickSetter(el, 'css')
    const tl = gsap.timeline({
      onComplete() {
        setFlying(false)
        onFinish(true)
      },
    })
    motion.current = tl
    tl.to(v, {
      p: 1,
      duration: reduced() ? 0.06 : 0.64,
      ease: 'power1.out',
      onUpdate() {
        const p = v.p
        move({
          xPercent: fromX + (across - fromX) * p - 45 * side * p * (1 - p),
          yPercent: fromY + (rise - fromY) * p - 179 * p * (1 - p),
          rotation: p * side * 535,
          scale: 1 - 0.63 * p,
        })
      },
    })
    if (!reduced()) {
      tl.to(
        stage.current!.querySelector('.net'),
        {
          scaleX: 1.027,
          scaleY: 1.05,
          transformOrigin: side === 1 ? '35% 36%' : '65% 36%',
          duration: 0.11,
          yoyo: true,
          repeat: 1,
        },
        '-=0.06',
      )
      tl.to(el, { rotation: side * 560, scale: 0.42, duration: 0.19, ease: 'back.out(2)' }, '<')
    }
  }
  function offset(e: PointerEvent) {
    const pos = drag.current!,
      s = 760 / stage.current!.getBoundingClientRect().width
    return { x: (e.clientX - pos.x) * s, y: (e.clientY - pos.y) * s }
  }
  const status = flying
    ? t('Shot in flight', 'شوت در مسیر دروازه')
    : finished
      ? aim === 1
        ? t('Goal  /  Top right', 'گل  /  گوشهٔ راست')
        : t('Goal  /  Top left', 'گل  /  گوشهٔ چپ')
      : t('Tap a corner or drag the ball', 'گوشهٔ دروازه را لمس کن یا توپ را بکش')
  return (
    <div
      dir="ltr"
      className={'pitch ' + (finished ? 'scored ' : '') + (flying ? 'flying' : '')}
      ref={stage}
      onPointerMove={(e) => {
        if (!drag.current && !flying && !finished && e.pointerType === 'mouse') {
          const r = e.currentTarget.getBoundingClientRect()
          setAim(e.clientX < r.left + r.width / 2 ? -1 : 1)
        }
      }}
    >
      <img className="scene" src="./stadium.svg" alt="" draggable="false" />
      <img className="scene net" src="./goal.svg" alt="" draggable="false" />
      <img className="scene marker" src="./spot.svg" alt="" draggable="false" />
      <span className="distance">{t('7.32 M', '۷٫۳۲ متر')}</span>
      <div className="spotLabel" dir={fa ? 'rtl' : 'ltr'}>
        <b>{t('FIG. 01  /  11 M', 'شکل ۰۱  /  ۱۱ متر')}</b>
        {t('Penalty spot', 'نقطه پنالتی')}
      </div>
      <svg className="scene arc" viewBox="0 0 760 642" aria-hidden="true">
        {Array.from({ length: 29 }, (_, i) => {
          const u = (i + 1) / 30
          return (
            <circle
              key={i}
              cx={380 + aim * (45 * u + 162 * u * u)}
              cy={500 - 530 * u + 237 * u * u}
              r={i % 3 === 2 ? 3 : 1.65}
              fill="#c3f652"
              opacity={0.3 + 0.67 * u}
            />
          )
        })}
      </svg>
      {([-1, 1] as const).map((side) => (
        <button
          type="button"
          className={'target ' + (side === aim ? 'selected' : '')}
          key={side}
          style={{ left: (380 + 207 * side) / 7.6 + '%' }}
          onClick={() => shoot(side)}
          onFocus={() => !finished && !flying && setAim(side)}
          aria-label={
            side === 1
              ? t('Shoot top right', 'شوت به گوشهٔ راست')
              : t('Shoot top left', 'شوت به گوشهٔ چپ')
          }
          disabled={flying || finished}
        >
          <Crosshair />
        </button>
      ))}
      <div className="shadowBall" />
      <button
        type="button"
        ref={ball}
        className="football"
        aria-label={t(
          'Shoot the ball. Use left or right arrow to aim.',
          'شوت به دروازه با کلیدهای چپ یا راست',
        )}
        onClick={(e) => {
          if (e.detail === 0) shoot(aim)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            shoot(e.key === 'ArrowLeft' ? -1 : 1)
          }
        }}
        onPointerDown={(e) => {
          if (flying || e.button !== 0 || drag.current) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
          gsap.killTweensOf(e.currentTarget)
        }}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId || finished) return
          const { x, y } = offset(e)
          if (Math.abs(x) > 5) setAim(x > 0 ? 1 : -1)
          gsap.set(ball.current, {
            xPercent: Math.max(-90, Math.min(90, x * 0.48)),
            yPercent: Math.max(-93, Math.min(18, y * 0.42)),
            rotation: x * 0.25,
          })
        }}
        onPointerUp={(e) => {
          if (drag.current?.id !== e.pointerId) return
          const { x } = offset(e)
          drag.current = null
          shoot(Math.abs(x) < 8 ? aim : x > 0 ? 1 : -1)
        }}
        onPointerCancel={() => {
          drag.current = null
          reset()
        }}
      >
        <img alt="" src="./ball.svg" draggable="false" />
      </button>
      <div className="pitchHint" role="status">
        {finished ? (
          <button onClick={reset}>
            {status} <RotateCcw size={15} />
          </button>
        ) : (
          status
        )}
      </div>
    </div>
  )
}

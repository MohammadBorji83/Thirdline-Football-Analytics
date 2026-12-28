import { useEffect, useRef, type ReactNode } from 'react'
import { X, ChevronDown } from 'lucide-react'
import { useLocale } from './locale'

export function Choice({
  values,
  value,
  onChange,
  label,
}: {
  values: string[]
  value: number
  onChange: (i: number) => void
  label: string
}) {
  return (
    <label className="choice">
      <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {values.map((v, i) => (
          <option value={i} key={i}>
            {v}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t } = useLocale()
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      data-lenis-prevent
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <div className="spread">
          <h2>{title}</h2>
          <button className="iconBtn" aria-label={t('Close', 'بستن')} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}

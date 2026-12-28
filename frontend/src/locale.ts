import { createContext, useContext } from 'react'
import { useAgent } from './Agent'
export const Language = createContext(false)
export function useLocale() {
  const {
    data: { clubs, persian },
  } = useAgent()
  const fa = useContext(Language)
  const t = (en: string, ir: string) => (fa ? ir : en)
  const num = (v: number, d = 0) =>
    v.toLocaleString(fa ? 'fa-IR' : 'en-US', {
      maximumFractionDigits: d,
      minimumFractionDigits: d,
      useGrouping: false,
    })
  const team = (id: number) => (fa ? persian : clubs)[id]
  const pages = {
    home: t('Home', 'خانه'),
    overview: t('Overview', 'نمای کلی'),
    table: t('League table', 'جدول لیگ'),
    h2h: t('Head-to-head', 'رودررو'),
    profile: t('Team profile', 'پروفایل تیم'),
    compare: t('Compare', 'مقایسه'),
    mining: t('Data Mining', 'داده‌کاوی'),
    scout: t('DataScout', 'داده‌یاب'),
  }
  return { fa, t, num, team, pages }
}
export type Page = keyof ReturnType<typeof useLocale>['pages']

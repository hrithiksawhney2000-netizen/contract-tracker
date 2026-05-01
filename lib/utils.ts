import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CONTRACT_START, CONTRACT_END, CONTRACT_XP, MAX_CONTRACT_XP, ItemKey } from './constants'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getKuwaitDate(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuwait' })
}

export function getKuwaitDayOfWeek(dateStr: string): number {
  const d = new Date(dateStr + 'T12:00:00+03:00')
  return d.getDay() // 0=Sun … 6=Sat
}

export function getDefaultStudyHours(dateStr: string): number {
  const day = getKuwaitDayOfWeek(dateStr)
  return day === 5 || day === 6 ? 5 : 3
}

export function calcDailyXP(checked: Partial<Record<ItemKey, boolean>>): number {
  return Object.entries(CONTRACT_XP).reduce((sum, [key, xp]) => {
    return sum + (checked[key as ItemKey] ? (xp ?? 0) : 0)
  }, 0)
}

export function calcContractProgress(totalXpEarned: number): number {
  return Math.min(100, Math.round((totalXpEarned / MAX_CONTRACT_XP) * 100))
}

export function calcDailyProgress(checked: Partial<Record<ItemKey, boolean>>): number {
  return Math.round((calcDailyXP(checked) / 100) * 100)
}

export function calcSectionProgress(keys: ItemKey[], checked: Partial<Record<ItemKey, boolean>>): number {
  if (!keys.length) return 0
  return Math.round((keys.filter(k => checked[k]).length / keys.length) * 100)
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
}

export function getDaysElapsed(): number {
  const today = new Date(getKuwaitDate())
  if (today < CONTRACT_START) return 0
  const end = today > CONTRACT_END ? CONTRACT_END : today
  return Math.floor((end.getTime() - CONTRACT_START.getTime()) / 86400000) + 1
}

import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CONTRACT_START, CONTRACT_END, CONTRACT_XP, MAX_CONTRACT_XP, ItemKey, RANKS, XP_PER_LEVEL } from './constants'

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

export function getDaysInRange(from: string, to: string): number {
  const a = new Date(from + 'T12:00:00')
  const b = new Date(to + 'T12:00:00')
  return Math.max(0, Math.floor((b.getTime() - a.getTime()) / 86400000) + 1)
}

export function getLevel(totalXP: number) {
  const level = Math.min(Math.floor(totalXP / XP_PER_LEVEL) + 1, RANKS.length)
  const rank = RANKS[level - 1]
  const xpInLevel = totalXP % XP_PER_LEVEL
  const isMaxLevel = level >= RANKS.length
  return { level, rank, xpInLevel, xpForNextLevel: XP_PER_LEVEL, isMaxLevel }
}

export function computeStreak(dates: string[]): { current: number; best: number } {
  if (dates.length === 0) return { current: 0, best: 0 }
  const sorted = [...dates].sort()
  let best = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const diff = Math.round(
      (new Date(sorted[i] + 'T12:00:00').getTime() - new Date(sorted[i - 1] + 'T12:00:00').getTime()) / 86400000
    )
    if (diff === 1) { run++; best = Math.max(best, run) }
    else { run = 1 }
  }
  best = Math.max(best, run)
  const today = getKuwaitDate()
  const yesterday = new Date(new Date(today + 'T12:00:00').getTime() - 86400000).toISOString().slice(0, 10)
  const lastDate = sorted[sorted.length - 1]
  const current = (lastDate === today || lastDate === yesterday) ? run : 0
  return { current, best }
}

'use client'

import { useState, useEffect, useCallback, useTransition } from 'react'
import { ChevronDown, ChevronRight, ChevronLeft, Flame } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SECTIONS, CONTRACT_XP, ItemKey, MAX_CONTRACT_XP } from '@/lib/constants'
import {
  getKuwaitDate,
  getDefaultStudyHours,
  calcDailyProgress,
  calcSectionProgress,
  formatDate,
  getLevel,
} from '@/lib/utils'
import XPProgressBar from './XPProgressBar'
import { loadEntries, saveEntry, getTotalContractXP } from '@/app/actions/entries'

type EntryMap = Partial<Record<ItemKey, boolean>>
type HoursMap = Partial<Record<ItemKey, string>>

function getDayLabel(dateStr: string) {
  const today = getKuwaitDate()
  if (dateStr === today) return 'Today'
  const yesterday = new Date(new Date(today + 'T12:00:00').getTime() - 86400000).toISOString().slice(0, 10)
  if (dateStr === yesterday) return 'Yesterday'
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function shiftDate(dateStr: string, days: number) {
  const d = new Date(dateStr + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export default function TrackerClient({
  initialTotalXP,
  rebootStreak,
}: {
  initialTotalXP: number
  rebootStreak: { current: number; best: number }
}) {
  const [selectedDate, setSelectedDate] = useState(getKuwaitDate())
  const [checked, setChecked] = useState<EntryMap>({})
  const [hours, setHours] = useState<HoursMap>({})
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    lock_in: true, daily_conditioning: true, brain_rot: true, other: false,
  })
  const [totalXP, setTotalXP] = useState(initialTotalXP)
  const [streak, setStreak] = useState(rebootStreak)
  const [loading, setLoading] = useState(true)
  const [, startTransition] = useTransition()

  useEffect(() => {
    setLoading(true)
    loadEntries(selectedDate).then((data) => {
      const newChecked: EntryMap = {}
      const newHours: HoursMap = {}
      data?.forEach((row: { item_key: string; is_checked: boolean; hours_value: number | null }) => {
        newChecked[row.item_key as ItemKey] = row.is_checked
        if (row.hours_value != null) newHours[row.item_key as ItemKey] = String(row.hours_value)
      })
      setChecked(newChecked)
      setHours(newHours)
      setLoading(false)
    })
  }, [selectedDate])

  const refreshTotalXP = useCallback(() => {
    getTotalContractXP().then(setTotalXP)
  }, [])

  const handleCheck = useCallback((key: ItemKey, value: boolean) => {
    setChecked(prev => {
      const hoursVal = key === 'work_study'
        ? parseFloat(hours['work_study'] ?? String(getDefaultStudyHours(selectedDate)))
        : undefined
      startTransition(() => {
        saveEntry(selectedDate, key, value, hoursVal).then(refreshTotalXP)
      })
      return { ...prev, [key]: value }
    })
    if (key === 'work_study' && value && !hours['work_study']) {
      setHours(prev => ({ ...prev, work_study: String(getDefaultStudyHours(selectedDate)) }))
    }
    if (key === 'reboot' && selectedDate === getKuwaitDate()) {
      startTransition(async () => {
        const { getRebootStreak } = await import('@/app/actions/entries')
        getRebootStreak().then(setStreak)
      })
    }
  }, [selectedDate, hours, refreshTotalXP])

  const handleHoursChange = useCallback((val: string) => {
    setHours(prev => ({ ...prev, work_study: val }))
    const num = parseFloat(val)
    if (!isNaN(num)) {
      startTransition(() => {
        saveEntry(selectedDate, 'work_study', checked['work_study'] ?? false, num).then(refreshTotalXP)
      })
    }
  }, [selectedDate, checked, refreshTotalXP])

  const handleMainCheck = useCallback((sectionId: string, targetKeys: ItemKey[] | null) => {
    if (!targetKeys) return
    const allChecked = targetKeys.every(k => checked[k])
    targetKeys.forEach(k => handleCheck(k, !allChecked))
  }, [checked, handleCheck])

  const today = getKuwaitDate()
  const contractProgress = Math.min(100, Math.round((totalXP / MAX_CONTRACT_XP) * 100))
  const dailyProgress = calcDailyProgress(checked)
  const { level, rank, xpInLevel, xpForNextLevel, isMaxLevel } = getLevel(totalXP)

  return (
    <div className="max-w-2xl mx-auto pb-24 md:pb-8">

      {/* Day navigation */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0d1117] sticky top-12 z-40 border-b border-white/5">
        <button
          onClick={() => setSelectedDate(d => shiftDate(d, -1))}
          className="w-11 h-11 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 active:scale-90 transition-all text-gray-300"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="text-center">
          <p className="text-white font-bold text-base leading-tight">{getDayLabel(selectedDate)}</p>
          <p className="text-gray-500 text-xs">{formatDate(selectedDate)}</p>
        </div>

        <button
          onClick={() => setSelectedDate(d => shiftDate(d, 1))}
          disabled={selectedDate >= today}
          className="w-11 h-11 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 active:scale-90 transition-all text-gray-300 disabled:opacity-20 disabled:cursor-not-allowed"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Level + rank card */}
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold bg-amber-400/10 text-amber-400 border border-amber-400/30 px-2 py-0.5 rounded">
                LVL {level}
              </span>
              <span className={cn('font-bold text-base', rank.color)}>{rank.name}</span>
            </div>
            <span className="text-xs text-gray-500">
              {isMaxLevel ? 'MAX' : `${xpInLevel} / ${xpForNextLevel} XP`}
            </span>
          </div>
          {!isMaxLevel && (
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', rank.color.replace('text-', 'from-') + ' to-amber-300')}
                style={{ width: `${Math.round((xpInLevel / xpForNextLevel) * 100)}%` }}
              />
            </div>
          )}
        </div>

        {/* Progress bars */}
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4 space-y-4">
          <XPProgressBar
            label="Contract Progress"
            value={contractProgress}
            sublabel={`${totalXP.toLocaleString()} / ${MAX_CONTRACT_XP.toLocaleString()} XP`}
            variant="contract"
          />
          <XPProgressBar
            label="Today's Progress"
            value={dailyProgress}
            sublabel={`${dailyProgress} / 100 XP`}
            variant="daily"
          />
        </div>

        {/* Sections */}
        {loading ? (
          <div className="text-center text-gray-500 py-12">Loading…</div>
        ) : (
          <div className="space-y-3">
            {SECTIONS.map(section => {
              const sectionKeys = section.subItems.map(i => i.key)
              const sectionProgress = calcSectionProgress(sectionKeys, checked)
              const mainKeys = section.mainCheckBehavior
              const isMainChecked = mainKeys ? mainKeys.every(k => checked[k]) : false
              const isExpanded = expanded[section.id] ?? true

              return (
                <div key={section.id} className="bg-[#161b22] border border-white/10 rounded-xl overflow-hidden">
                  {/* Section progress bar */}
                  <div className="px-4 pt-3 pb-2">
                    <XPProgressBar label={section.label} value={sectionProgress} variant="section" />
                  </div>

                  {/* Section header row */}
                  <div className="px-4 py-2.5 flex items-center gap-3 border-t border-white/5">
                    <input
                      type="checkbox"
                      checked={section.hasSubItems ? isMainChecked : (checked[sectionKeys[0]] ?? false)}
                      onChange={() => section.hasSubItems
                        ? handleMainCheck(section.id, mainKeys)
                        : handleCheck(sectionKeys[0], !(checked[sectionKeys[0]] ?? false))
                      }
                      className="w-5 h-5 accent-amber-400 cursor-pointer flex-shrink-0"
                    />
                    <span className="flex-1 font-semibold text-sm text-white">{section.label}</span>
                    {section.hasSubItems && (
                      <button
                        onClick={() => setExpanded(prev => ({ ...prev, [section.id]: !prev[section.id] }))}
                        className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white transition-colors"
                      >
                        {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    )}
                  </div>

                  {/* Sub-items */}
                  {section.hasSubItems && isExpanded && (
                    <div className="pb-3 px-4 space-y-1">
                      {section.subItems.map(item => {
                        const isChecked = checked[item.key] ?? false
                        return (
                          <label
                            key={item.key}
                            className="flex items-center gap-3 pl-6 py-2 rounded-lg active:bg-white/5 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => handleCheck(item.key, e.target.checked)}
                              className="w-5 h-5 cursor-pointer accent-emerald-400 flex-shrink-0"
                            />
                            <span className={cn(
                              'flex-1 text-sm transition-colors',
                              item.isContract
                                ? isChecked ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'
                                : isChecked ? 'text-gray-400 line-through' : 'text-gray-400'
                            )}>
                              {item.label}
                              {item.isContract && (
                                <span className={cn('ml-2 text-xs font-bold',
                                  isChecked ? 'text-emerald-500' : 'text-red-500')}>
                                  +{CONTRACT_XP[item.key]} XP
                                </span>
                              )}
                            </span>

                            {/* Reboot streak */}
                            {item.key === 'reboot' && (
                              <div className={cn(
                                'flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold flex-shrink-0',
                                streak.current > 0
                                  ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                  : 'bg-white/5 text-gray-600 border border-white/10'
                              )}>
                                <Flame size={10} />
                                {streak.current}d
                                {streak.best > 0 && (
                                  <span className="text-gray-600 ml-1">/{streak.best}</span>
                                )}
                              </div>
                            )}

                            {/* Hours field */}
                            {item.hasHours && (
                              <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.preventDefault()}>
                                <input
                                  type="number"
                                  value={hours['work_study'] ?? ''}
                                  onChange={e => handleHoursChange(e.target.value)}
                                  min={getDefaultStudyHours(selectedDate)}
                                  step="0.5"
                                  placeholder={String(getDefaultStudyHours(selectedDate))}
                                  className="w-14 bg-white/5 border border-white/10 text-white text-xs rounded px-2 py-1 focus:outline-none focus:border-amber-400/50 text-center"
                                />
                                <span className="text-xs text-gray-500">h</span>
                              </div>
                            )}
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

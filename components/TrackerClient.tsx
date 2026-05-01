'use client'

import { useState, useEffect, useCallback, useTransition } from 'react'
import { ChevronDown, ChevronRight, Flame } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SECTIONS, CONTRACT_XP, ItemKey, MAX_CONTRACT_XP } from '@/lib/constants'
import {
  getKuwaitDate,
  getDefaultStudyHours,
  calcDailyProgress,
  calcSectionProgress,
  formatDate,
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
  return formatDate(dateStr)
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
      const next = { ...prev, [key]: value }
      const hoursVal = key === 'work_study'
        ? parseFloat(hours['work_study'] ?? String(getDefaultStudyHours(selectedDate)))
        : undefined
      startTransition(() => {
        saveEntry(selectedDate, key, value, hoursVal).then(refreshTotalXP)
      })
      return next
    })
    if (key === 'work_study' && value && !hours['work_study']) {
      setHours(prev => ({ ...prev, work_study: String(getDefaultStudyHours(selectedDate)) }))
    }
    // Refresh streak when reboot is toggled on today's date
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

  const contractProgress = Math.min(100, Math.round((totalXP / MAX_CONTRACT_XP) * 100))
  const dailyProgress = calcDailyProgress(checked)

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Date picker */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-bold text-lg">{getDayLabel(selectedDate)}</h2>
          <p className="text-gray-500 text-xs">{formatDate(selectedDate)}</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="bg-white/5 border border-white/10 text-white text-sm rounded px-3 py-1.5 focus:outline-none focus:border-amber-400/50"
        />
      </div>

      {/* Progress bars */}
      <div className="bg-[#161b22] border border-white/10 rounded-xl p-4 space-y-4">
        <XPProgressBar
          label="Contract Progress"
          value={contractProgress}
          sublabel={`${totalXP} / ${MAX_CONTRACT_XP} XP`}
          variant="contract"
        />
        <XPProgressBar
          label="Daily Progress"
          value={dailyProgress}
          sublabel={`${dailyProgress} / 100 XP`}
          variant="daily"
        />
      </div>

      {/* Sections */}
      {loading ? (
        <div className="text-center text-gray-500 py-8">Loading entries…</div>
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
                <div className="px-4 pt-4 pb-2">
                  <XPProgressBar label={section.label} value={sectionProgress} variant="section" />
                </div>

                <div className="px-4 py-2 flex items-center gap-3 border-t border-white/5">
                  {section.hasSubItems ? (
                    <input type="checkbox" checked={isMainChecked}
                      onChange={() => handleMainCheck(section.id, mainKeys)}
                      className="w-4 h-4 accent-amber-400 cursor-pointer" />
                  ) : (
                    <input type="checkbox" checked={checked[sectionKeys[0]] ?? false}
                      onChange={e => handleCheck(sectionKeys[0], e.target.checked)}
                      className="w-4 h-4 accent-amber-400 cursor-pointer" />
                  )}
                  <span className="flex-1 font-semibold text-sm text-white">{section.label}</span>
                  {section.hasSubItems && (
                    <button onClick={() => setExpanded(prev => ({ ...prev, [section.id]: !prev[section.id] }))}
                      className="text-gray-500 hover:text-white transition-colors">
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                  )}
                </div>

                {section.hasSubItems && isExpanded && (
                  <div className="pb-3 px-4 space-y-2">
                    {section.subItems.map(item => {
                      const isChecked = checked[item.key] ?? false
                      return (
                        <div key={item.key} className="flex items-center gap-3 pl-6">
                          <input type="checkbox" id={`${section.id}-${item.key}`}
                            checked={isChecked}
                            onChange={e => handleCheck(item.key, e.target.checked)}
                            className="w-4 h-4 cursor-pointer accent-emerald-400" />
                          <label htmlFor={`${section.id}-${item.key}`}
                            className={cn(
                              'flex-1 text-sm cursor-pointer transition-colors',
                              item.isContract
                                ? isChecked ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'
                                : isChecked ? 'text-gray-300 line-through' : 'text-gray-400'
                            )}>
                            {item.label}
                            {item.isContract && (
                              <span className={cn('ml-2 text-xs font-bold',
                                isChecked ? 'text-emerald-500' : 'text-red-500')}>
                                +{CONTRACT_XP[item.key]} XP
                              </span>
                            )}
                          </label>

                          {/* Reboot streak badge */}
                          {item.key === 'reboot' && (
                            <div className="flex items-center gap-2">
                              <div className={cn(
                                'flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold',
                                streak.current > 0
                                  ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                  : 'bg-white/5 text-gray-500 border border-white/10'
                              )}>
                                <Flame size={10} />
                                {streak.current}d
                              </div>
                              {streak.best > 0 && (
                                <span className="text-xs text-gray-600" title="Best streak">
                                  best {streak.best}d
                                </span>
                              )}
                            </div>
                          )}

                          {/* Hours field for work_study */}
                          {item.hasHours && (
                            <div className="flex items-center gap-1">
                              <input type="number" value={hours['work_study'] ?? ''}
                                onChange={e => handleHoursChange(e.target.value)}
                                min={getDefaultStudyHours(selectedDate)} step="0.5"
                                placeholder={String(getDefaultStudyHours(selectedDate))}
                                className="w-16 bg-white/5 border border-white/10 text-white text-xs rounded px-2 py-1 focus:outline-none focus:border-amber-400/50 text-center" />
                              <span className="text-xs text-gray-500">hrs</span>
                            </div>
                          )}
                        </div>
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
  )
}

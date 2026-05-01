'use client'

import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  LineChart, Line, ResponsiveContainer,
} from 'recharts'
import { SECTIONS } from '@/lib/constants'
import { computeStreak } from '@/lib/utils'
import { Flame } from 'lucide-react'

type Row = {
  user_id: string
  item_key: string
  entry_date: string
  is_checked: boolean
  hours_value: number | null
  profiles: { username: string }[] | { username: string } | null
}

function getUsername(profiles: Row['profiles'], fallback: string): string {
  if (!profiles) return fallback
  if (Array.isArray(profiles)) return profiles[0]?.username ?? fallback
  return profiles.username ?? fallback
}

const ALL_ITEMS = SECTIONS.flatMap(s => s.subItems)
const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#06b6d4']

export default function TrackerDashboardClient({ data }: { data: Row[] }) {
  const [selectedUser, setSelectedUser] = useState<string>('all')

  const users = useMemo(() => {
    const map = new Map<string, string>()
    data.forEach(r => map.set(r.user_id, getUsername(r.profiles, r.user_id)))
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [data])

  const filtered = useMemo(() => {
    if (selectedUser === 'all') return data
    return data.filter(r => r.user_id === selectedUser)
  }, [data, selectedUser])

  // Reboot streaks per user
  const rebootStreaks = useMemo(() => {
    const byUser: Record<string, string[]> = {}
    data.forEach(r => {
      if (r.item_key === 'reboot' && r.is_checked) {
        if (!byUser[r.user_id]) byUser[r.user_id] = []
        byUser[r.user_id].push(r.entry_date)
      }
    })
    return users.map(u => ({
      username: u.name,
      userId: u.id,
      streak: computeStreak(byUser[u.id] ?? []),
    })).sort((a, b) => b.streak.current - a.streak.current)
  }, [data, users])

  // Completion rate per item
  const completionRates = useMemo(() => {
    const counts: Record<string, { done: number; total: Set<string> }> = {}
    ALL_ITEMS.forEach(item => { counts[item.key] = { done: 0, total: new Set() } })
    filtered.forEach(r => {
      if (!counts[r.item_key]) return
      counts[r.item_key].total.add(r.entry_date)
      if (r.is_checked) counts[r.item_key].done++
    })
    return ALL_ITEMS.map(item => ({
      name: item.label,
      rate: counts[item.key].total.size > 0
        ? Math.round((counts[item.key].done / counts[item.key].total.size) * 100)
        : 0,
    })).sort((a, b) => b.rate - a.rate)
  }, [filtered])

  // Section completion rates
  const sectionRates = useMemo(() => {
    return SECTIONS.map(section => {
      const keys = section.subItems.map(i => i.key)
      const dates = new Set<string>()
      let done = 0
      filtered.forEach(r => {
        if (keys.includes(r.item_key as never)) {
          dates.add(r.entry_date)
          if (r.is_checked) done++
        }
      })
      const possible = dates.size * keys.length
      return {
        name: section.label,
        rate: possible > 0 ? Math.round((done / possible) * 100) : 0,
      }
    })
  }, [filtered])

  // Study hours over time
  const hoursData = useMemo(() => {
    const byDate: Record<string, number> = {}
    filtered
      .filter(r => r.item_key === 'work_study' && r.hours_value != null)
      .forEach(r => { byDate[r.entry_date] = (r.hours_value ?? 0) })
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, hours]) => ({ date, hours }))
  }, [filtered])

  // Heatmap: daily completion score (0–6 sections)
  const heatmap = useMemo(() => {
    const byDate: Record<string, number> = {}
    filtered.forEach(r => {
      if (r.is_checked) byDate[r.entry_date] = (byDate[r.entry_date] ?? 0) + 1
    })
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }))
  }, [filtered])

  function heatColor(count: number) {
    if (count === 0) return 'bg-white/5'
    if (count < 3) return 'bg-amber-900/60'
    if (count < 7) return 'bg-amber-500/60'
    if (count < 12) return 'bg-amber-400'
    return 'bg-emerald-400'
  }

  return (
    <div className="space-y-8">
      {/* User filter */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-400">Player:</span>
        <select
          value={selectedUser}
          onChange={e => setSelectedUser(e.target.value)}
          className="bg-[#161b22] border border-white/10 text-white text-sm rounded px-3 py-1.5 focus:outline-none focus:border-blue-400/50"
        >
          <option value="all">All Players</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>

      {/* Reboot streaks */}
      {rebootStreaks.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-orange-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Flame size={14} /> Reboot Streak
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rebootStreaks.map(({ username, streak }) => (
              <div key={username} className={`rounded-lg p-3 border flex items-center justify-between ${
                streak.current > 0 ? 'bg-orange-500/10 border-orange-500/30' : 'bg-white/3 border-white/10'
              }`}>
                <div>
                  <p className="text-sm font-semibold text-white">{username}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Best: {streak.best} day{streak.best !== 1 ? 's' : ''}</p>
                </div>
                <div className="text-right">
                  <div className={`flex items-center gap-1 text-2xl font-bold ${
                    streak.current > 0 ? 'text-orange-400' : 'text-gray-600'
                  }`}>
                    <Flame size={20} className={streak.current > 0 ? 'text-orange-400' : 'text-gray-600'} />
                    {streak.current}
                  </div>
                  <p className="text-xs text-gray-500">current</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity heatmap */}
      <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Activity Heatmap</h2>
        <div className="flex flex-wrap gap-1">
          {heatmap.map(({ date, count }) => (
            <div
              key={date}
              className={`w-5 h-5 rounded-sm ${heatColor(count)} transition-colors`}
              title={`${date}: ${count} items`}
            />
          ))}
          {heatmap.length === 0 && <p className="text-gray-500 text-sm">No activity yet</p>}
        </div>
        <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
          <span>Less</span>
          {['bg-white/5', 'bg-amber-900/60', 'bg-amber-500/60', 'bg-amber-400', 'bg-emerald-400'].map(c => (
            <div key={c} className={`w-3 h-3 rounded-sm ${c}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Section completion rates */}
      <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Section Completion Rate</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={sectionRates} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fill: '#9ca3af', fontSize: 11 }} unit="%" />
            <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 11 }} width={140} />
            <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #ffffff20', borderRadius: 8 }}
              formatter={(v: unknown) => [`${v}%`, 'Rate']} />
            <Bar dataKey="rate" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Item completion rates */}
      <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Item Completion Rates</h2>
        <div className="space-y-2">
          {completionRates.map(({ name, rate }) => (
            <div key={name} className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-40 truncate">{name}</span>
              <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all"
                  style={{ width: `${rate}%` }}
                />
              </div>
              <span className="text-xs text-white w-8 text-right">{rate}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Study hours trend */}
      {hoursData.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">Study Hours over Time</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={hoursData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="date" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #ffffff20', borderRadius: 8 }}
                formatter={(v: unknown) => [`${v}h`, 'Hours']} />
              <Line type="monotone" dataKey="hours" stroke={COLORS[0]} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

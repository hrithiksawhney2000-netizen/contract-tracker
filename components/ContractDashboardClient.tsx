'use client'

import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, ResponsiveContainer,
} from 'recharts'
import { CONTRACT_XP, ItemKey, MAX_CONTRACT_XP } from '@/lib/constants'
import { getDaysElapsed, getDaysInRange } from '@/lib/utils'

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

const CONTRACT_KEYS = Object.keys(CONTRACT_XP) as ItemKey[]
const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#06b6d4']

export default function ContractDashboardClient({ data }: { data: Row[] }) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const daysElapsed = useMemo(() => {
    if (dateFrom && dateTo) return getDaysInRange(dateFrom, dateTo)
    return getDaysElapsed()
  }, [dateFrom, dateTo])

  const filtered = useMemo(() => {
    return data.filter(r => {
      if (dateFrom && r.entry_date < dateFrom) return false
      if (dateTo && r.entry_date > dateTo) return false
      return true
    })
  }, [data, dateFrom, dateTo])

  // Leaderboard: total XP per user
  const leaderboard = useMemo(() => {
    const map: Record<string, { username: string; xp: number; breakdown: Record<string, number> }> = {}
    filtered.forEach(r => {
      const xp = CONTRACT_XP[r.item_key as ItemKey] ?? 0
      if (!map[r.user_id]) {
        map[r.user_id] = { username: getUsername(r.profiles, r.user_id), xp: 0, breakdown: {} }
      }
      map[r.user_id].xp += xp
      map[r.user_id].breakdown[r.item_key] = (map[r.user_id].breakdown[r.item_key] ?? 0) + xp
    })
    return Object.values(map).sort((a, b) => b.xp - a.xp)
  }, [filtered])

  // Expected XP per pillar (same for everyone, based on days elapsed)
  const expectedByPillar = useMemo(() => {
    const result: Record<string, number> = {}
    CONTRACT_KEYS.forEach(key => {
      result[key] = (CONTRACT_XP[key] ?? 0) * daysElapsed
    })
    return result
  }, [daysElapsed])

  const totalExpected = daysElapsed * 100

  // Expected vs Achieved per pillar per user
  const expectedVsAchieved = useMemo(() => {
    return CONTRACT_KEYS.map(key => {
      const entry: Record<string, string | number> = {
        pillar: key.replace(/_/g, ' '),
        Expected: expectedByPillar[key],
      }
      leaderboard.forEach(u => {
        entry[u.username] = u.breakdown[key] ?? 0
      })
      return entry
    })
  }, [leaderboard, expectedByPillar])

  // Per-user pace summary
  const paceSummary = useMemo(() => {
    return leaderboard.map(u => {
      const deficit = totalExpected - u.xp
      const pacePercent = totalExpected > 0 ? Math.round((u.xp / totalExpected) * 100) : 0
      return { ...u, deficit, pacePercent, onTrack: deficit <= 0 }
    })
  }, [leaderboard, totalExpected])

  // Daily XP trend per user
  const trendData = useMemo(() => {
    const byDate: Record<string, Record<string, number>> = {}
    const usernames = new Set<string>()
    filtered.forEach(r => {
      const xp = CONTRACT_XP[r.item_key as ItemKey] ?? 0
      const username = getUsername(r.profiles, r.user_id)
      usernames.add(username)
      if (!byDate[r.entry_date]) byDate[r.entry_date] = {}
      byDate[r.entry_date][username] = (byDate[r.entry_date][username] ?? 0) + xp
    })
    return {
      points: Object.entries(byDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, vals]) => ({ date, ...vals })),
      usernames: Array.from(usernames),
    }
  }, [filtered])

  // Pillar breakdown bar chart
  const pillarData = useMemo(() => {
    return CONTRACT_KEYS.map(key => {
      const entry: Record<string, string | number> = { pillar: key.replace(/_/g, ' ') }
      leaderboard.forEach(u => {
        entry[u.username] = u.breakdown[key] ?? 0
      })
      return entry
    })
  }, [leaderboard])

  const usernames = leaderboard.map(u => u.username)

  return (
    <div className="space-y-8">
      {/* Date filter */}
      <div className="flex gap-4 items-center flex-wrap">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span>From</span>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            className="bg-[#161b22] border border-white/10 text-white text-sm rounded px-3 py-1.5 focus:outline-none focus:border-amber-400/50" />
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span>To</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            className="bg-[#161b22] border border-white/10 text-white text-sm rounded px-3 py-1.5 focus:outline-none focus:border-amber-400/50" />
        </div>
        {(dateFrom || dateTo) && (
          <button onClick={() => { setDateFrom(''); setDateTo('') }}
            className="text-xs text-gray-500 hover:text-white">Clear</button>
        )}
        <span className="text-xs text-gray-600 ml-auto">
          {daysElapsed} day{daysElapsed !== 1 ? 's' : ''} elapsed · Expected {totalExpected} XP / player
        </span>
      </div>

      {/* Pace cards */}
      {paceSummary.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {paceSummary.map((u, i) => (
            <div key={u.username} className={`bg-[#161b22] border rounded-xl p-4 ${u.onTrack ? 'border-emerald-500/30' : 'border-red-500/30'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-amber-400 uppercase">{u.username}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${u.onTrack ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                  {u.onTrack ? '▲ Ahead' : '▼ Behind'}
                </span>
              </div>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-2xl font-bold text-white">{u.xp.toLocaleString()}</span>
                <span className="text-gray-500 text-sm">/ {totalExpected} XP</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-2">
                <div className={`h-full rounded-full transition-all ${u.onTrack ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(100, u.pacePercent)}%` }} />
              </div>
              <p className="text-xs text-gray-500">
                {u.onTrack
                  ? `+${Math.abs(u.deficit)} XP ahead of pace`
                  : `${Math.abs(u.deficit)} XP behind pace`}
                {' · '}{u.pacePercent}% of expected
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Expected vs Achieved per pillar */}
      {leaderboard.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-1">
            Expected vs Achieved — by Pillar
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            Gray bars show expected XP based on {daysElapsed} days elapsed
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={expectedVsAchieved}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="pillar" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #ffffff20', borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="Expected" fill="#ffffff20" radius={[4, 4, 0, 0]} />
              {usernames.map((name, i) => (
                <Bar key={name} dataKey={name} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Per-pillar expected vs achieved table */}
      {leaderboard.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10">
            <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">Pillar Breakdown</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-4 py-2 text-left">Pillar</th>
                <th className="px-4 py-2 text-right">Expected</th>
                {leaderboard.map(u => (
                  <th key={u.username} className="px-4 py-2 text-right">{u.username}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CONTRACT_KEYS.map(key => (
                <tr key={key} className="border-t border-white/5">
                  <td className="px-4 py-2.5 text-gray-300 capitalize">{key.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-2.5 text-right text-gray-500">{expectedByPillar[key]}</td>
                  {leaderboard.map(u => {
                    const achieved = u.breakdown[key] ?? 0
                    const expected = expectedByPillar[key]
                    const isAhead = achieved >= expected
                    return (
                      <td key={u.username} className="px-4 py-2.5 text-right">
                        <span className={`font-medium ${isAhead ? 'text-emerald-400' : 'text-red-400'}`}>
                          {achieved}
                        </span>
                        <span className="text-gray-600 text-xs ml-1">
                          ({isAhead ? '+' : ''}{achieved - expected})
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Leaderboard */}
      <div className="bg-[#161b22] border border-white/10 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10">
          <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">Leaderboard</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs uppercase tracking-wider">
              <th className="px-4 py-2 text-left">#</th>
              <th className="px-4 py-2 text-left">Player</th>
              <th className="px-4 py-2 text-right">Total XP</th>
              <th className="px-4 py-2 text-right">Contract %</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((u, i) => (
              <tr key={u.username} className="border-t border-white/5">
                <td className="px-4 py-3 text-amber-400 font-bold">{i + 1}</td>
                <td className="px-4 py-3 text-white font-medium">{u.username}</td>
                <td className="px-4 py-3 text-right text-amber-300 font-bold">{u.xp.toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-gray-400">
                  {Math.round((u.xp / MAX_CONTRACT_XP) * 100)}%
                </td>
              </tr>
            ))}
            {leaderboard.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No data yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Daily trend */}
      {trendData.points.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4">Daily XP Trend</h2>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData.points}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="date" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #ffffff20', borderRadius: 8 }} />
              <Legend />
              {trendData.usernames.map((name, i) => (
                <Line key={name} type="monotone" dataKey={name} stroke={COLORS[i % COLORS.length]}
                  strokeWidth={2} dot={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Pillar XP breakdown */}
      {leaderboard.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4">XP by Pillar (Achieved)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={pillarData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="pillar" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#161b22', border: '1px solid #ffffff20', borderRadius: 8 }} />
              <Legend />
              {usernames.map((name, i) => (
                <Bar key={name} dataKey={name} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

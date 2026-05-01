'use client'

import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, ResponsiveContainer,
} from 'recharts'
import { CONTRACT_XP, ItemKey, MAX_CONTRACT_XP } from '@/lib/constants'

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

  // Pillar breakdown bar chart data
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
      <div className="flex gap-4 items-center">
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
      </div>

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

      {/* Pillar breakdown */}
      {leaderboard.length > 0 && (
        <div className="bg-[#161b22] border border-white/10 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4">XP by Pillar</h2>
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
    </div>
  )
}

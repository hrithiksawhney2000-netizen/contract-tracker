'use client'

import { useState, useTransition } from 'react'
import { createUser, deleteUser, resetUserPassword } from '@/app/actions/admin'
import { Trash2, KeyRound, Plus } from 'lucide-react'

type UserRow = { id: string; username: string; role: string; created_at: string }

export default function AdminClient({ users: initial }: { users: UserRow[] }) {
  const [users, setUsers] = useState(initial)
  const [showCreate, setShowCreate] = useState(false)
  const [resetTarget, setResetTarget] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [, startTransition] = useTransition()

  function flash(msg: string, isError = false) {
    if (isError) { setError(msg); setTimeout(() => setError(''), 3000) }
    else { setSuccess(msg); setTimeout(() => setSuccess(''), 3000) }
  }

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const res = await createUser(fd)
      if (res?.error) { flash(res.error, true) }
      else {
        flash('User created successfully')
        setShowCreate(false)
        // Refresh
        window.location.reload()
      }
    })
  }

  function handleDelete(id: string, username: string) {
    if (!confirm(`Delete user "${username}"? This cannot be undone.`)) return
    startTransition(async () => {
      const res = await deleteUser(id)
      if (res?.error) { flash(res.error, true) }
      else {
        flash('User deleted')
        setUsers(prev => prev.filter(u => u.id !== id))
      }
    })
  }

  function handleReset(e: React.FormEvent) {
    e.preventDefault()
    if (!resetTarget) return
    startTransition(async () => {
      const res = await resetUserPassword(resetTarget, newPassword)
      if (res?.error) { flash(res.error, true) }
      else {
        flash('Password reset successfully')
        setResetTarget(null)
        setNewPassword('')
      }
    })
  }

  return (
    <div className="space-y-6">
      {error && <p className="text-red-400 bg-red-400/10 border border-red-400/20 rounded px-4 py-2 text-sm">{error}</p>}
      {success && <p className="text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 rounded px-4 py-2 text-sm">{success}</p>}

      {/* Users table */}
      <div className="bg-[#161b22] border border-white/10 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <span className="text-sm font-semibold text-white">Users ({users.length})</span>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="flex items-center gap-1 text-xs bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/30 rounded px-3 py-1.5 transition-colors"
          >
            <Plus size={12} /> New User
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="px-4 py-4 border-b border-white/10 bg-white/2 grid grid-cols-3 gap-3">
            <input name="username" required placeholder="Username" className="bg-white/5 border border-white/10 text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-amber-400/50" />
            <input name="email" type="email" required placeholder="Email" className="bg-white/5 border border-white/10 text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-amber-400/50" />
            <div className="flex gap-2">
              <input name="password" type="password" required placeholder="Password" className="flex-1 bg-white/5 border border-white/10 text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-amber-400/50" />
              <button type="submit" className="bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold rounded px-3 transition-colors">Add</button>
            </div>
          </form>
        )}

        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs uppercase tracking-wider">
              <th className="px-4 py-2 text-left">Username</th>
              <th className="px-4 py-2 text-left">Role</th>
              <th className="px-4 py-2 text-left">Joined</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-t border-white/5 hover:bg-white/2">
                <td className="px-4 py-3 text-white font-medium">{u.username}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${u.role === 'admin' ? 'bg-purple-400/10 text-purple-400' : 'bg-blue-400/10 text-blue-400'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">
                  {new Date(u.created_at).toLocaleDateString('en-GB')}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => { setResetTarget(u.id); setNewPassword('') }}
                      className="text-gray-500 hover:text-amber-400 transition-colors"
                      title="Reset password"
                    >
                      <KeyRound size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(u.id, u.username)}
                      className="text-gray-500 hover:text-red-400 transition-colors"
                      title="Delete user"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reset password modal */}
      {resetTarget && (
        <div className="bg-[#161b22] border border-amber-400/30 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-amber-400 mb-3">Reset Password</h3>
          <form onSubmit={handleReset} className="flex gap-3">
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              required
              minLength={6}
              placeholder="New password"
              className="flex-1 bg-white/5 border border-white/10 text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-amber-400/50"
            />
            <button type="submit" className="bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold rounded px-4 transition-colors">
              Reset
            </button>
            <button type="button" onClick={() => setResetTarget(null)} className="text-gray-500 hover:text-white text-xs px-3">
              Cancel
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

'use client'

import { useActionState } from 'react'
import { login } from '@/app/actions/auth'

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined)

  return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">⚔</div>
          <h1 className="text-2xl font-bold text-white tracking-tight">CONTRACT TRACKER</h1>
          <p className="text-gray-500 text-sm mt-1">27 Apr – 6 Nov 2026</p>
        </div>

        <form action={action} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1 uppercase tracking-wider">
              Email
            </label>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full bg-[#161b22] border border-white/10 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-amber-400/50 focus:bg-[#1c2128] transition-colors"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1 uppercase tracking-wider">
              Password
            </label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full bg-[#161b22] border border-white/10 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-amber-400/50 focus:bg-[#1c2128] transition-colors"
              placeholder="••••••••"
            />
          </div>

          {state?.error && (
            <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-2">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-bold rounded-lg px-4 py-3 text-sm transition-colors tracking-wider uppercase"
          >
            {pending ? 'Signing in…' : 'Enter'}
          </button>
        </form>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/actions/auth'
import { cn } from '@/lib/utils'

const navLinks = [
  { href: '/tracker', label: 'Tracker' },
  { href: '/dashboard/contract', label: 'Contract Dashboard' },
  { href: '/dashboard/tracker', label: 'Tracker Dashboard' },
]

export default function NavBar({ username, isAdmin }: { username: string; isAdmin: boolean }) {
  const path = usePathname()

  return (
    <nav className="border-b border-white/10 bg-[#0d1117]/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        <div className="flex items-center gap-1">
          <span className="text-amber-400 font-bold text-lg mr-4">⚔ CONTRACT</span>
          {navLinks.map(l => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                'px-3 py-1.5 rounded text-sm font-medium transition-colors',
                path === l.href
                  ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}
            >
              {l.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                'px-3 py-1.5 rounded text-sm font-medium transition-colors',
                path === '/admin'
                  ? 'bg-purple-400/10 text-purple-400 border border-purple-400/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}
            >
              Admin
            </Link>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400">
            <span className="text-amber-400">◆</span> {username}
          </span>
          <form action={logout}>
            <button className="text-xs text-gray-500 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-red-400/10">
              Logout
            </button>
          </form>
        </div>
      </div>
    </nav>
  )
}

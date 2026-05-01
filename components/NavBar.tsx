'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/actions/auth'
import { cn } from '@/lib/utils'
import { Home, BarChart2, TrendingUp, Settings, LogOut } from 'lucide-react'

const bottomLinks = [
  { href: '/tracker',             label: 'Tracker',   icon: Home },
  { href: '/dashboard/contract',  label: 'Contract',  icon: BarChart2 },
  { href: '/dashboard/tracker',   label: 'Tracker',   icon: TrendingUp },
]

export default function NavBar({ username, isAdmin }: { username: string; isAdmin: boolean }) {
  const path = usePathname()

  const allLinks = [
    ...bottomLinks,
    ...(isAdmin ? [{ href: '/admin', label: 'Admin', icon: Settings }] : []),
  ]

  return (
    <>
      {/* Top bar */}
      <nav className="sticky top-0 z-50 bg-[#0d1117]/90 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-12">
          <span className="text-amber-400 font-bold tracking-wider text-sm">⚔ CONTRACT</span>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {allLinks.map(l => (
              <Link key={l.href} href={l.href} className={cn(
                'px-3 py-1.5 rounded text-sm font-medium transition-colors',
                path === l.href
                  ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}>
                {l.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 hidden sm:block">
              <span className="text-amber-400">◆</span> {username}
            </span>
            <form action={logout}>
              <button className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-red-400/10">
                <LogOut size={13} />
                <span className="hidden sm:block">Logout</span>
              </button>
            </form>
          </div>
        </div>
      </nav>

      {/* Bottom nav — mobile only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0d1117]/95 backdrop-blur-sm border-t border-white/10">
        <div className="flex">
          {allLinks.map(l => {
            const Icon = l.icon
            const active = path === l.href
            return (
              <Link key={l.href} href={l.href} className={cn(
                'flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-colors',
                active ? 'text-amber-400' : 'text-gray-600 active:text-gray-300'
              )}>
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                <span className="text-[10px] font-medium">{l.label}</span>
              </Link>
            )
          })}
        </div>
        {/* Safe area spacer for iPhones */}
        <div className="h-safe-bottom" style={{ height: 'env(safe-area-inset-bottom)' }} />
      </nav>
    </>
  )
}

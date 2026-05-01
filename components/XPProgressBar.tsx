import { cn } from '@/lib/utils'

interface XPProgressBarProps {
  label: string
  value: number // 0-100
  sublabel?: string
  variant?: 'contract' | 'daily' | 'section'
}

export default function XPProgressBar({ label, value, sublabel, variant = 'section' }: XPProgressBarProps) {
  const colors = {
    contract: 'from-amber-500 to-yellow-300',
    daily: 'from-emerald-500 to-green-300',
    section: 'from-blue-500 to-cyan-300',
  }

  return (
    <div className="w-full">
      <div className="flex justify-between items-baseline mb-1">
        <span className={cn(
          'text-xs font-semibold uppercase tracking-wider',
          variant === 'contract' ? 'text-amber-400' :
          variant === 'daily' ? 'text-emerald-400' : 'text-blue-400'
        )}>
          {label}
        </span>
        <div className="flex items-baseline gap-2">
          {sublabel && <span className="text-xs text-gray-500">{sublabel}</span>}
          <span className="text-sm font-bold text-white">{value}%</span>
        </div>
      </div>
      <div className="h-3 bg-white/5 rounded-full overflow-hidden border border-white/10">
        <div
          className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', colors[variant])}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

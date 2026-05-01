import { redirect } from 'next/navigation'
import { getSession } from '@/app/actions/auth'
import { getTotalContractXP, getRebootStreak } from '@/app/actions/entries'
import NavBar from '@/components/NavBar'
import TrackerClient from '@/components/TrackerClient'

export default async function TrackerPage() {
  const session = await getSession()
  if (!session) redirect('/')

  const [totalXP, rebootStreak] = await Promise.all([
    getTotalContractXP(),
    getRebootStreak(),
  ])

  return (
    <div className="min-h-screen bg-[#0d1117]">
      <NavBar
        username={session.profile?.username ?? session.user.email ?? 'Player'}
        isAdmin={session.profile?.role === 'admin'}
      />
      <TrackerClient initialTotalXP={totalXP} rebootStreak={rebootStreak} />
    </div>
  )
}

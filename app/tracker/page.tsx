import { redirect } from 'next/navigation'
import { getSession } from '@/app/actions/auth'
import { getTotalContractXP } from '@/app/actions/entries'
import NavBar from '@/components/NavBar'
import TrackerClient from '@/components/TrackerClient'

export default async function TrackerPage() {
  const session = await getSession()
  if (!session) redirect('/')

  const totalXP = await getTotalContractXP()

  return (
    <div className="min-h-screen bg-[#0d1117]">
      <NavBar
        username={session.profile?.username ?? session.user.email ?? 'Player'}
        isAdmin={session.profile?.role === 'admin'}
      />
      <TrackerClient initialTotalXP={totalXP} />
    </div>
  )
}

import { redirect } from 'next/navigation'
import { getSession } from '@/app/actions/auth'
import { getAllUsersFullData } from '@/app/actions/entries'
import NavBar from '@/components/NavBar'
import TrackerDashboardClient from '@/components/TrackerDashboardClient'

export default async function TrackerDashboardPage() {
  const session = await getSession()
  if (!session) redirect('/')

  const data = await getAllUsersFullData()

  return (
    <div className="min-h-screen bg-[#0d1117]">
      <NavBar
        username={session.profile?.username ?? ''}
        isAdmin={session.profile?.role === 'admin'}
      />
      <div className="max-w-6xl mx-auto px-4 py-8 pb-24 md:pb-8">
        <h1 className="text-xl font-bold text-white mb-6">
          <span className="text-blue-400">◆</span> Tracker Dashboard
        </h1>
        <TrackerDashboardClient data={data} />
      </div>
    </div>
  )
}

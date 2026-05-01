import { redirect } from 'next/navigation'
import { getSession } from '@/app/actions/auth'
import { getAllUsersContractData } from '@/app/actions/entries'
import NavBar from '@/components/NavBar'
import ContractDashboardClient from '@/components/ContractDashboardClient'

export default async function ContractDashboardPage() {
  const session = await getSession()
  if (!session) redirect('/')

  const data = await getAllUsersContractData()

  return (
    <div className="min-h-screen bg-[#0d1117]">
      <NavBar
        username={session.profile?.username ?? ''}
        isAdmin={session.profile?.role === 'admin'}
      />
      <div className="max-w-6xl mx-auto px-4 py-8 pb-24 md:pb-8">
        <h1 className="text-xl font-bold text-white mb-6">
          <span className="text-amber-400">◆</span> Contract Dashboard
        </h1>
        <ContractDashboardClient data={data} />
      </div>
    </div>
  )
}

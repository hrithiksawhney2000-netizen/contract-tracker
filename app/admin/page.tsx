import { redirect } from 'next/navigation'
import { getSession } from '@/app/actions/auth'
import { listUsers } from '@/app/actions/admin'
import NavBar from '@/components/NavBar'
import AdminClient from '@/components/AdminClient'

export default async function AdminPage() {
  const session = await getSession()
  if (!session || session.profile?.role !== 'admin') redirect('/tracker')

  const users = await listUsers()

  return (
    <div className="min-h-screen bg-[#0d1117]">
      <NavBar username={session.profile?.username ?? ''} isAdmin={true} />
      <div className="max-w-3xl mx-auto px-4 py-8 pb-24 md:pb-8">
        <h1 className="text-xl font-bold text-white mb-6">
          <span className="text-purple-400">◆</span> Admin Panel
        </h1>
        <AdminClient users={users} />
      </div>
    </div>
  )
}

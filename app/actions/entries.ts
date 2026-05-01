'use server'

import { createServerSupabaseClient } from '@/lib/supabase-server'
import { CONTRACT_XP, ItemKey } from '@/lib/constants'

export async function loadEntries(date: string) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('daily_entries')
    .select('item_key, is_checked, hours_value')
    .eq('user_id', user.id)
    .eq('entry_date', date)

  return data ?? []
}

export async function saveEntry(
  date: string,
  itemKey: ItemKey,
  isChecked: boolean,
  hoursValue?: number
) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('daily_entries').upsert(
    {
      user_id: user.id,
      entry_date: date,
      item_key: itemKey,
      is_checked: isChecked,
      hours_value: hoursValue ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,entry_date,item_key' }
  )

  if (error) return { error: error.message }
  return { success: true }
}

export async function getTotalContractXP() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 0

  const contractKeys = Object.keys(CONTRACT_XP)
  const { data } = await supabase
    .from('daily_entries')
    .select('item_key')
    .eq('user_id', user.id)
    .eq('is_checked', true)
    .in('item_key', contractKeys)

  if (!data) return 0
  return data.reduce((sum, row) => sum + (CONTRACT_XP[row.item_key as ItemKey] ?? 0), 0)
}

export async function getAllUsersContractData() {
  const supabase = await createServerSupabaseClient()
  const contractKeys = Object.keys(CONTRACT_XP)

  const { data } = await supabase
    .from('daily_entries')
    .select('user_id, item_key, entry_date, is_checked, hours_value, profiles(username)')
    .eq('is_checked', true)
    .in('item_key', contractKeys)

  return data ?? []
}

export async function getRebootStreak() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { current: 0, best: 0 }

  const { data } = await supabase
    .from('daily_entries')
    .select('entry_date')
    .eq('user_id', user.id)
    .eq('item_key', 'reboot')
    .eq('is_checked', true)
    .order('entry_date', { ascending: true })

  const { computeStreak } = await import('@/lib/utils')
  return computeStreak(data?.map(r => r.entry_date) ?? [])
}

export async function getAllUsersFullData() {
  const supabase = await createServerSupabaseClient()

  const { data } = await supabase
    .from('daily_entries')
    .select('user_id, item_key, entry_date, is_checked, hours_value, profiles(username)')
    .eq('is_checked', true)

  return data ?? []
}

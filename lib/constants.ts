export const CONTRACT_START = new Date('2026-04-27')
export const CONTRACT_END = new Date('2026-11-06')
export const CONTRACT_TOTAL_DAYS = 194
export const MAX_CONTRACT_XP = CONTRACT_TOTAL_DAYS * 100 // 19400

export type ItemKey =
  | 'work_study' | 'skills'
  | 'workout' | 'water' | 'vitamins'
  | 'morning_discipline' | 'dopamine_control'
  | 'journaling' | 'reading'
  | 'discipline_over_mood' | 'focus_block' | 'progress_followup'
  | 'reboot' | 'news' | 'skin_care' | 'job_application' | 'meditation'

export const CONTRACT_XP: Partial<Record<ItemKey, number>> = {
  work_study: 35,
  workout: 25,
  morning_discipline: 10,
  dopamine_control: 10,
  journaling: 10,
  reading: 10,
}

export const TOTAL_DAILY_XP = 100

export type SubItem = {
  key: ItemKey
  label: string
  isContract: boolean
  hasHours?: boolean
}

export type Section = {
  id: string
  label: string
  hasSubItems: boolean
  subItems: SubItem[]
  mainCheckBehavior: ItemKey[] | null // which keys get checked when main is clicked
}

export const SECTIONS: Section[] = [
  {
    id: 'lock_in',
    label: 'Lock-in Session',
    hasSubItems: true,
    mainCheckBehavior: ['work_study'],
    subItems: [
      { key: 'work_study', label: 'Work / Study', isContract: true, hasHours: true },
      { key: 'skills', label: 'Skills', isContract: false },
    ],
  },
  {
    id: 'daily_conditioning',
    label: 'Daily Conditioning',
    hasSubItems: true,
    mainCheckBehavior: ['workout'],
    subItems: [
      { key: 'workout', label: 'Workout', isContract: true },
      { key: 'water', label: 'Water', isContract: false },
      { key: 'vitamins', label: 'Vitamins', isContract: false },
    ],
  },
  {
    id: 'brain_rot',
    label: 'Brain-Rot',
    hasSubItems: true,
    mainCheckBehavior: ['morning_discipline', 'dopamine_control'],
    subItems: [
      { key: 'morning_discipline', label: 'Morning Discipline', isContract: true },
      { key: 'dopamine_control', label: 'Dopamine Control', isContract: true },
    ],
  },
  {
    id: 'journaling',
    label: 'Journaling',
    hasSubItems: false,
    mainCheckBehavior: ['journaling'],
    subItems: [
      { key: 'journaling', label: 'Journaling', isContract: true },
    ],
  },
  {
    id: 'reading',
    label: 'Reading',
    hasSubItems: false,
    mainCheckBehavior: ['reading'],
    subItems: [
      { key: 'reading', label: 'Reading', isContract: true },
    ],
  },
  {
    id: 'other',
    label: 'Other',
    hasSubItems: true,
    mainCheckBehavior: null,
    subItems: [
      { key: 'discipline_over_mood', label: 'Discipline over Mood', isContract: false },
      { key: 'focus_block', label: 'Focus Block', isContract: false },
      { key: 'progress_followup', label: 'Progress Follow-up', isContract: false },
      { key: 'reboot', label: 'Reboot', isContract: false },
      { key: 'news', label: 'News', isContract: false },
      { key: 'skin_care', label: 'Skin Care', isContract: false },
      { key: 'job_application', label: 'Job Application', isContract: false },
      { key: 'meditation', label: 'Meditation', isContract: false },
    ],
  },
]

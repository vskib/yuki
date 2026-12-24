import { Bus, GraduationCap, House, Shapes, Smartphone, UserRound, Utensils, type LucideIcon } from 'lucide-react'
import type { Category } from '../core/types'

export const CATEGORY_STYLE: Record<Category, { icon: LucideIcon; color: string }> = {
  Food: { icon: Utensils, color: '#d9480f' },
  Transport: { icon: Bus, color: '#1c6fc4' },
  School: { icon: GraduationCap, color: '#7440c4' },
  'Load/Data': { icon: Smartphone, color: '#0b7f79' },
  Boarding: { icon: House, color: '#94620a' },
  Personal: { icon: UserRound, color: '#c02c72' },
  Other: { icon: Shapes, color: '#59607a' },
}

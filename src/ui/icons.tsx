import {
  IconAlertTriangle, IconArchive, IconArrowDownLeft, IconArrowUp, IconArrowUpRight, IconAward, IconBackspace, IconBus, IconCalendar, IconCategory,
  IconChartBar, IconCheck, IconCircleCheck, IconDeviceMobile, IconDownload, IconFaceId, IconFlame, IconGauge, IconGridDots, IconHistory, IconHome,
  IconHourglass, IconInfoCircle, IconKey, IconLayoutDashboard, IconLock, IconMessageCircle, IconMicrophone, IconMoon, IconPalette, IconPaw,
  IconPigMoney, IconPlayerStop, IconPlus, IconReceipt, IconScale, IconSchool, IconSearch, IconSettings, IconShare, IconShieldCheck,
  IconShieldExclamation, IconSparkles, IconSun, IconTarget, IconToolsKitchen2, IconTransfer, IconTrash, IconUpload, IconUser, IconUserCircle,
  IconWallet, IconX, type Icon as TablerIcon,
} from '@tabler/icons-react'
import type { ComponentType } from 'react'

interface IconProps {
  size?: number
  className?: string
}
export type Icon = ComponentType<IconProps>

/** A little bolder than Tabler's usual 2, to stay easy to see in light mode. */
const LINE = 2.3
const icon = (Drawing: TablerIcon): Icon => ({ size = 24, className }) => <Drawing aria-hidden size={size} stroke={LINE} className={className} />

/** Tabler has coins for other currencies but not the peso, so this one is our own, in the same style. */
export const CashIcon: Icon = ({ size = 24, className }) => (
  <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="9.5" />
    <path strokeWidth={1.8} d="M10 17V7h2.6a2.7 2.7 0 0 1 0 5.4H10M7.8 9.7h8.6" />
  </svg>
)

// Named for what they mean here.
export const AddIcon = icon(IconPlus)
export const AlertIcon = icon(IconAlertTriangle)
export const AverageIcon = icon(IconChartBar)
export const BackspaceIcon = icon(IconBackspace)
export const BackupIcon = icon(IconArchive)
export const BadgeIcon = icon(IconAward)
export const BillIcon = icon(IconReceipt)
export const BusIcon = icon(IconBus)
export const CalendarIcon = icon(IconCalendar)
export const ChatIcon = icon(IconMessageCircle)
export const CheckIcon = icon(IconCheck)
export const CloseIcon = icon(IconX)
export const CompareIcon = icon(IconScale)
export const DarkIcon = icon(IconMoon)
export const DashboardIcon = icon(IconLayoutDashboard)
export const DeleteIcon = icon(IconTrash)
export const DoneIcon = icon(IconCircleCheck)
export const ExportIcon = icon(IconDownload)
export const FoodIcon = icon(IconToolsKitchen2)
export const GoalIcon = icon(IconTarget)
export const HistoryIcon = icon(IconHistory)
export const HomeIcon = icon(IconHome)
export const ImportIcon = icon(IconUpload)
export const InfoIcon = icon(IconInfoCircle)
export const KeyIcon = icon(IconKey)
export const KeypadIcon = icon(IconGridDots)
export const LightIcon = icon(IconSun)
export const LimitIcon = icon(IconGauge)
export const LockIcon = icon(IconLock)
export const MicIcon = icon(IconMicrophone)
export const MoneyInIcon = icon(IconArrowDownLeft)
export const MoneyOutIcon = icon(IconArrowUpRight)
export const MoveIcon = icon(IconTransfer)
export const NewIcon = icon(IconSparkles)
export const NicknameIcon = icon(IconUserCircle)
export const OtherIcon = icon(IconCategory)
export const PawIcon = icon(IconPaw)
export const PersonIcon = icon(IconUser)
export const PhoneIcon = icon(IconDeviceMobile)
export const SavingsIcon = icon(IconPigMoney)
export const ScanIcon = icon(IconFaceId)
export const SchoolIcon = icon(IconSchool)
export const SearchIcon = icon(IconSearch)
export const SendIcon = icon(IconArrowUp)
export const SettingsIcon = icon(IconSettings)
export const ShareIcon = icon(IconShare)
export const ShieldIcon = icon(IconShieldCheck)
export const StopIcon = icon(IconPlayerStop)
export const StreakIcon = icon(IconFlame)
export const ThemeIcon = icon(IconPalette)
export const UnprotectedIcon = icon(IconShieldExclamation)
export const WaitingIcon = icon(IconHourglass)
export const WalletIcon = icon(IconWallet)

import {
  add, archive, arrowDown, arrowUp, backspace, bus, calendar, chatbubble, checkmark, checkmarkCircle, close, colorPalette, download, flag,
  flame, home, hourglass, informationCircle, key, keypad, lockClosed, mic, moon, paw, person, personCircle, phonePortrait, pieChart, push, receipt,
  restaurant, ribbon, scale, scan, school, search, server, settings, shapes, shareSocial, shieldCheckmark, shieldHalf, sparkles, speedometer,
  statsChart, stop, sunny, swapHorizontal, time, trash, wallet, warning,
} from 'ionicons/icons'
import type { ComponentType } from 'react'

interface IconProps {
  size?: number
  className?: string
}
export type Icon = ComponentType<IconProps>

/** Ionicons come as text, for a web component this app does not need. This draws one as plain SVG, turned if asked. */
function icon(source: string, turn = 0): Icon {
  const inside = source.slice(source.indexOf('>') + 1, source.lastIndexOf('</svg>'))
  return ({ size = 24, className = '' }) => (
    <svg
      aria-hidden
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`ionicon ${className}`}
      style={turn ? { rotate: `${turn}deg` } : undefined}
      dangerouslySetInnerHTML={{ __html: inside }}
    />
  )
}

/** Ionicons has no peso, so this coin is our own: a disc with the ₱ cut out of it. */
const PESO = `<svg><path fill-rule="evenodd" d="M256 48a208 208 0 1 1 0 416 208 208 0 0 1 0-416Z
  M189 140H273a71 71 0 0 1 0 142H227V372H189Z M227 173V248H273a37.5 37.5 0 0 0 0-75Z
  M152 176H189V197H152Z M152 223H189V244H152Z M335 176H372V197H343Z M343 223H372V244H336Z"/></svg>`

// Named for what they mean here.
export const AddIcon = icon(add)
export const AlertIcon = icon(warning)
export const AverageIcon = icon(statsChart)
export const BackspaceIcon = icon(backspace)
export const BackupIcon = icon(archive)
export const BadgeIcon = icon(ribbon)
export const BillIcon = icon(receipt)
export const BusIcon = icon(bus)
export const CalendarIcon = icon(calendar)
export const CashIcon = icon(PESO)
export const ChatIcon = icon(chatbubble)
export const CheckIcon = icon(checkmark)
export const CloseIcon = icon(close)
export const CompareIcon = icon(scale)
export const DarkIcon = icon(moon)
export const DashboardIcon = icon(pieChart)
export const DeleteIcon = icon(trash)
export const DoneIcon = icon(checkmarkCircle)
export const ExportIcon = icon(download)
export const FoodIcon = icon(restaurant)
export const GoalIcon = icon(flag)
export const HistoryIcon = icon(time)
export const HomeIcon = icon(home)
export const ImportIcon = icon(push)
export const InfoIcon = icon(informationCircle)
export const KeyIcon = icon(key)
export const KeypadIcon = icon(keypad)
export const LightIcon = icon(sunny)
export const LimitIcon = icon(speedometer)
export const LockIcon = icon(lockClosed)
export const MicIcon = icon(mic)
export const MoneyInIcon = icon(arrowDown, 45)
export const MoneyOutIcon = icon(arrowUp, 45)
export const MoveIcon = icon(swapHorizontal)
export const NewIcon = icon(sparkles)
export const NicknameIcon = icon(personCircle)
export const OtherIcon = icon(shapes)
export const PawIcon = icon(paw)
export const PersonIcon = icon(person)
export const PhoneIcon = icon(phonePortrait)
/** A stack of coins, more or less. Ionicons has no piggy bank. */
export const SavingsIcon = icon(server)
export const ScanIcon = icon(scan)
export const SchoolIcon = icon(school)
export const SearchIcon = icon(search)
export const SendIcon = icon(arrowUp)
export const SettingsIcon = icon(settings)
export const ShareIcon = icon(shareSocial)
export const ShieldIcon = icon(shieldCheckmark)
export const StopIcon = icon(stop)
export const StreakIcon = icon(flame)
export const ThemeIcon = icon(colorPalette)
export const UnprotectedIcon = icon(shieldHalf)
export const WaitingIcon = icon(hourglass)
export const WalletIcon = icon(wallet)

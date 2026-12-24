import { expect, it } from 'vitest'
import { computeBudget } from './budget'
import { pressKey } from './keypad'
import { catSays } from './message'
import type { Expense, Plan } from './types'

const plan: Plan = { startDate: '2026-01-05', allowance: 70000, frequency: 'weekly', fixedCosts: [], savingsGoal: 0 }
const spend = (amount: number): Expense[] => [{ id: 'e', date: '2026-01-05', amount, category: 'Food', note: '', createdAt: 1 }]
const says = (e: Expense[], today = '2026-01-05', p: Plan | null = plan) => catSays(computeBudget(p, e, today))

it('invites a plan first', () => expect(says([], '2026-01-05', null)).toMatchObject({ mood: 'happy', text: expect.stringMatching(/allowance/i) }))
it('sleeps before the first allowance', () => {
  expect(says([], '2026-01-01')).toEqual({ mood: 'asleep', text: 'Your allowance comes in 4 days. Plan on ₱100.00 a day.' })
  expect(says([], '2026-01-04').text).toMatch(/comes tomorrow/)
})
it('is happy with money left', () => expect(says(spend(2000))).toMatchObject({ mood: 'happy', text: expect.stringContaining('₱80.00') }))
it('turns alert at a fifth of the limit', () => {
  expect(says(spend(7999)).mood).toBe('happy')
  expect(says(spend(8000)).mood).toBe('alert')
  expect(says(spend(10000))).toMatchObject({ mood: 'alert', text: expect.stringContaining('exactly') })
})
it('worries about each kind of overspending', () => {
  expect(says(spend(10100))).toMatchObject({ mood: 'worried', text: expect.stringContaining('₱1.00 over today') })
  expect(says(spend(70500))).toMatchObject({ mood: 'worried', text: "You've spent ₱5.00 more than your allowance. The next one comes in 7 days." })
  expect(says([], '2026-01-05', { ...plan, savingsGoal: 70100 })).toMatchObject({ mood: 'worried', text: expect.stringContaining('₱1.00') })
})
it('says when there is nothing to spend at all', () =>
  expect(says([], '2026-01-05', { ...plan, savingsGoal: 70000 }).text).toMatch(/nothing left/i))

it.each([
  ['', '5', '5'], ['0', '5', '5'], ['0', '0', '0'], ['5', '0', '50'], ['', '.', '0.'], ['5.', '.', '5.'], ['5.2', '.', '5.2'],
  ['5.2', '5', '5.25'], ['5.25', '1', '5.25'], ['99999999', '1', '99999999'], ['5.2', 'back', '5.'], ['', 'back', ''],
])('keypad: %j then %s gives %j', (text, key, expected) => expect(pressKey(text, key)).toBe(expected))

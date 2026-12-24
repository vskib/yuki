import { expect, it } from 'vitest'
import { computeBudget } from './budget'
import { catSays } from './message'
import { pressKey } from './keypad'
import type { Expense, Plan } from './types'

const plan: Plan = { startDate: '2026-01-05', endDate: '2026-01-14', allowance: 10000, frequency: 'daily', fixedCosts: [], savingsGoal: 0 }
const spend = (amount: number): Expense[] => [{ id: 'e', date: '2026-01-05', amount, category: 'Food', note: '', createdAt: 1 }]
const says = (e: Expense[], today = '2026-01-05', p: Plan | null = plan) => catSays(computeBudget(p, e, today))

it('invites a plan first', () => expect(says([], '2026-01-05', null)).toMatchObject({ mood: 'alert', text: expect.stringMatching(/set up/i) }))
it('sleeps before the start', () => {
  expect(says([], '2026-01-01')).toEqual({ mood: 'asleep', text: '4 days until the semester starts. Plan on ₱100.00 a day.' })
  expect(says([], '2026-01-04').text).toMatch(/^1 day until/)
})
it('is happy with money left', () => expect(says(spend(2000))).toMatchObject({ mood: 'happy', text: expect.stringContaining('₱80.00') }))
it('turns alert at a fifth of the limit', () => {
  expect(says(spend(7999)).mood).toBe('happy')
  expect(says(spend(8000)).mood).toBe('alert')
  expect(says(spend(10000))).toMatchObject({ mood: 'alert', text: expect.stringContaining('exactly') })
})
it('worries about each kind of overspending', () => {
  expect(says(spend(10100))).toMatchObject({ mood: 'worried', text: expect.stringContaining('₱1.00 over today') })
  expect(says(spend(100500))).toMatchObject({ mood: 'worried', text: expect.stringContaining('₱5.00 more than') })
  expect(says([], '2026-01-05', { ...plan, savingsGoal: 100100 })).toMatchObject({ mood: 'worried', text: expect.stringContaining('₱1.00') })
  expect(says(spend(100500), '2026-02-01').mood).toBe('worried')
})
it('says when there is nothing to spend at all', () =>
  expect(says([], '2026-01-05', { ...plan, savingsGoal: 100000 }).text).toMatch(/nothing left/i))
it('wraps up the semester', () => expect(says([], '2026-02-01')).toMatchObject({ mood: 'happy', text: expect.stringContaining('₱1,000.00') }))

it.each([
  ['', '5', '5'], ['0', '5', '5'], ['0', '0', '0'], ['5', '0', '50'], ['', '.', '0.'], ['5.', '.', '5.'], ['5.2', '.', '5.2'],
  ['5.2', '5', '5.25'], ['5.25', '1', '5.25'], ['99999999', '1', '99999999'], ['5.2', 'back', '5.'], ['', 'back', ''],
])('keypad: %j then %s gives %j', (text, key, expected) => expect(pressKey(text, key)).toBe(expected))

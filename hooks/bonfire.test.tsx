import { expect, test } from 'claude-code/testing'

import { phaseOf, statusText } from './register'

const NOW = 1_000_000_000
const base = { ttl: '5m' as const, isTtlSeen: true, tokens: 84_210, window: 200_000 }

test('phases follow the countdown', async () => {
  expect(phaseOf({ ...base, at: null }, NOW).phase).toBe('unkindled')
  expect(phaseOf({ ...base, at: NOW - 60_000 }, NOW).phase).toBe('lit')
  expect(phaseOf({ ...base, at: NOW - 250_000 }, NOW).phase).toBe('waning')
  expect(phaseOf({ ...base, at: NOW - 300_001 }, NOW).phase).toBe('faded')
  expect(phaseOf({ ...base, ttl: '1h', at: NOW - 600_000 }, NOW).phase).toBe('lit')
})

test('the plain status line reads as asked', async () => {
  expect(statusText({ ...base, at: NOW - 60_000 }, NOW)).toBe(
    '🔥 Bonfire Lit · 4:00 left · Souls held: 84,210 ▰▰▰▰▱▱▱▱▱▱ 42%',
  )
  expect(statusText({ ...base, at: NOW - 400_000 }, NOW)).toContain('The Bonfire Has Faded · Rest again')
})

const seed = (on: any, fire: object, now: number) => {
  on('state.get', (_: unknown, e: { key: string }) => ({
    value:
      e.key === 'fire'
        ? { value: { shape: 'fire-1', value: fire }, version: 1 }
        : { value: now, version: 1 },
  }))
}

const PANE = {
  plugin: 'bonfire',
  component: 'Pane',
  requestId: 'bonfire',
  props: { title: 'Bonfire', isFocused: false, bodyColumns: 36, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('the pane shows the flame and the souls', async ($, on) => {
  seed(on, { ...base, at: NOW - 270_000 }, NOW)
  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /flame wanes/ }))?.text).toBe('The flame wanes…')
    expect((await ui.find({ type: 'Text', text: /Time until/ }))?.text).toBe('Time until they die: 0:30')
    expect((await ui.find({ type: 'Text', text: /Souls held/ }))?.text).toBe('Souls held: 84,210')
    await ui.unmount()
  }
})

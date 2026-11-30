import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { CacheTtl, Fire } from '../types'

const PANE = 'bonfire'
const TICK_MS = 500
const WANING_MS = 60_000

// Change the shape tag whenever Fire's fields change.
const fire = atom({ plugin: 'bonfire', key: 'fire' } as const, {
  at: null,
  ttl: '5m',
  isTtlSeen: false,
  tokens: null,
  window: null,
} as Fire, { shape: 'fire-1' })
const nowAtom = atom({ plugin: 'bonfire', key: 'now' } as const, 0)

// ── palette ────────────────────────────────────────────────────────────────
const C = {
  bg: '#0c0a08',
  gold: '#8a7340',
  goldDim: '#5c4d2c',
  bone: '#cfc3a4',
  ash: '#6e6a63',
  ashDark: '#3a3733',
  tip: '#ffd27a',
  amber: '#ffab40',
  orange: '#f07a1e',
  ember: '#c4471a',
  dimEmber: '#7a3a18',
  blood: '#8e1b1b',
  log: '#5a3d22',
  estus: '#d9922b',
  hollow: '#2a2622',
}

// ── pure helpers ───────────────────────────────────────────────────────────
type Phase = 'unkindled' | 'lit' | 'waning' | 'faded'

const ttlMs = (ttl: CacheTtl) => (ttl === '1h' ? 3_600_000 : 300_000)

export const phaseOf = (f: Fire, now: number): { phase: Phase; leftMs: number } => {
  if (f.at === null) return { phase: 'unkindled', leftMs: 0 }
  const leftMs = f.at + ttlMs(f.ttl) - now
  if (leftMs <= 0) return { phase: 'faded', leftMs: 0 }
  return { phase: leftMs <= WANING_MS ? 'waning' : 'lit', leftMs }
}

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

const souls = (n: number) => n.toLocaleString('en-US')

const share = (f: Fire) =>
  f.tokens !== null && f.window ? Math.min(1, f.tokens / f.window) : null

const bar = (frac: number, width: number) => {
  const full = Math.round(frac * width)
  return ['▰'.repeat(full), '▱'.repeat(width - full)] as const
}

const TITLE: Record<Phase, string> = {
  unkindled: 'The Bonfire Awaits',
  lit: 'Bonfire Lit',
  waning: 'The flame wanes…',
  faded: 'The Bonfire Has Faded',
}

const HINT: Record<Phase, string> = {
  unkindled: 'No ember yet. Speak, and the first flame takes.',
  lit: 'The embers hold your words. Rest here a while.',
  waning: 'Speak soon, or the warmth is lost.',
  faded: 'Rest again to rekindle.',
}

/** The plain-text status line, for any surface. */
export const statusText = (f: Fire, now: number) => {
  const { phase, leftMs } = phaseOf(f, now)
  const icon = { unkindled: '🪵', lit: '🔥', waning: '🕯', faded: '⚱' }[phase]
  const parts = [`${icon} ${TITLE[phase]}`]
  if (phase === 'lit' || phase === 'waning') parts.push(`${clock(leftMs)} left`)
  if (phase === 'faded') parts.push(HINT.faded)
  const frac = share(f)
  if (f.tokens !== null) {
    const [a, b] = frac === null ? ['', ''] : bar(frac, 10)
    parts.push(
      `Souls held: ${souls(f.tokens)}` +
        (frac === null ? '' : ` ${a}${b} ${Math.round(frac * 100)}%`),
    )
  }
  return parts.join(' · ')
}

// ── flame art (original) ───────────────────────────────────────────────────
// Rows are 16 columns. Each fire character is coloured by its "heat": hottest
// low and in the middle, cooling to red at the edges and the tips.
type Seg = [string, string]
const W = 16
const blank = ' '.repeat(W)
const LIT_FRAMES: string[][] = [
  [
    String.raw`       '    .   `,
    String.raw`   .     )      `,
    String.raw`     (  (   ,   `,
    String.raw`  ,   ) )\ (    `,
    String.raw`    ( (/ ) )  ) `,
    String.raw`  ) )\ ( ( (/ ( `,
    String.raw` ( ( (/ ) )\ ) )`,
    String.raw`  \_)(_/(_/(_/_/`,
  ],
  [
    String.raw`    .       '   `,
    String.raw`       (        `,
    String.raw`   )    )  (  . `,
    String.raw`    ( ,( ) ))   `,
    String.raw`  (  ) )( ( ( ) `,
    String.raw` ) ( (/ ) \) ( (`,
    String.raw`( ( )\ ( (/ ) ) `,
    String.raw` \_\(_)(_)\_)_/ `,
  ],
  [
    String.raw`  '      .      `,
    String.raw`      )     (   `,
    String.raw`    (  (   ) )  `,
    String.raw`   ) ) ( ( ( ,  `,
    String.raw` ( ( (\ ) ) ) ) `,
    String.raw`  ) )( (/ (/ ( (`,
    String.raw` ( (_)\ ) )( ) )`,
    String.raw`  \_/(_\_)(_)_/ `,
  ],
  [
    String.raw`         ,      `,
    String.raw`  .   (         `,
    String.raw`     ) )   )    `,
    String.raw`    ( ( ( ( (   `,
    String.raw`  ) ),\ ) ) ) ) `,
    String.raw` ( ( (/(\(/( (  `,
    String.raw`  ) )\ ) ) )\ ) `,
    String.raw`  \_(_/(_/\_)_/ `,
  ],
]
const WANE_FRAMES: string[][] = [
  [blank, blank, blank, blank, blank, String.raw`      ,         `, String.raw`     ( ) (      `, String.raw`   \_(_)\_)_/   `],
  [blank, blank, blank, blank, blank, String.raw`        '       `, String.raw`      ) )       `, String.raw`   \_(_/(_)_/   `],
]
const ASH_ROWS: string[] = [blank, blank, blank, blank, blank, blank, String.raw`    .  ` + '`' + String.raw` .  ,   `, String.raw`   ._.:,._.:.   `]
const LOGS: string[] = [String.raw`  \==\    /==/  `, String.raw` (___)\\//(___) `]

const HOT = ['#fff1c1', C.tip, C.amber, C.orange, C.ember]
const DIM = [C.ember, C.ember, C.dimEmber, C.dimEmber, C.dimEmber]

const heatColor = (row: number, rows: number, col: number, ramp: string[]) => {
  const v = (row / (rows - 1)) * 0.55 + (1 - Math.abs(col - (W - 1) / 2) / (W / 2)) * 0.55
  const i = v > 0.9 ? 0 : v > 0.72 ? 1 : v > 0.56 ? 2 : v > 0.4 ? 3 : 4
  return ramp[i] ?? C.ember
}

/** One row as runs of a single colour. */
const segs = (text: string, colorAt: (col: number) => string): Seg[] => {
  const out: Seg[] = []
  for (let col = 0; col < text.length; col++) {
    const ch = text[col] ?? ' '
    const color = ch === ' ' ? C.bg : colorAt(col)
    const last = out[out.length - 1]
    if (last && last[1] === color) last[0] += ch
    else out.push([ch, color])
  }
  return out
}

const fireRows = (rows: string[], ramp: string[]): Seg[][] =>
  rows.map((t, row) =>
    segs(t, col => {
      const ch = t[col]
      // lone sparks drifting above the fire
      if (row < 2 && (ch === "'" || ch === '.' || ch === ',' || ch === '`')) return ramp[1] ?? C.tip
      return heatColor(row, rows.length, col, ramp)
    }),
  )

const flameRows = (phase: Phase, frame: number): Seg[][] => {
  const logColor = phase === 'faded' || phase === 'unkindled' ? C.ashDark : C.log
  const logs = LOGS.map(t => segs(t, () => logColor))
  if (phase === 'lit')
    return [...fireRows(LIT_FRAMES[frame % LIT_FRAMES.length] ?? ASH_ROWS, HOT), ...logs]
  if (phase === 'waning')
    return [...fireRows(WANE_FRAMES[frame % WANE_FRAMES.length] ?? ASH_ROWS, DIM), ...logs]
  return [...ASH_ROWS.map((t, row) => segs(t, () => (row === 7 ? C.ashDark : C.ash))), ...logs]
}

const titleColor = (phase: Phase, frame: number) =>
  phase === 'lit'
    ? frame % 2
      ? C.amber
      : C.orange
    : phase === 'waning'
      ? C.dimEmber
      : phase === 'faded'
        ? C.blood
        : C.ash

// ── hooks ──────────────────────────────────────────────────────────────────
let surface: string | null = null
let lastStatus: string | undefined

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    surface = e.surface
    await $.command.register({
      name: 'bonfire',
      description: 'Open the bonfire pane: prompt cache warmth and souls held',
    })

    const { context } = await $.session.usage()
    await update($, fire, f => ({
      ...f,
      window: context.window,
      tokens: context.tokens ?? f.tokens,
    }))

    $.clock.every(TICK_MS, async () => {
      const now = await $.clock.now()
      await update($, nowAtom, () => now)
      // The terminal draws the coloured StatusLine below; elsewhere a plain line.
      if (surface !== 'terminal') {
        const text = statusText(await read($, fire), now)
        if (text !== lastStatus) {
          lastStatus = text
          $.ui.status(text)
        }
      }
    })

    void $.ui.open({ id: PANE, title: 'Bonfire' })
    return next(e)
  })

  on('command.run', { command: 'bonfire' }, async $ => {
    const opened = await $.ui.open({ id: PANE, title: 'Bonfire' })
    return { text: opened.isPlaced ? 'You rest at the bonfire.' : 'The bonfire pane cannot be placed here.' }
  })

  // Every main-thread model request: when it was sent, and what the cache did.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId) return yield* next(e)
    const at = await $.clock.now()
    const result = yield* next(e)
    const u = result.usage
    if (u) {
      const touched = u.cache_read_input_tokens > 0 || u.cache_creation_input_tokens > 0
      const h1 = u.ephemeral_1h_input_tokens ?? 0
      const m5 = u.ephemeral_5m_input_tokens ?? 0
      const seen: CacheTtl | null = h1 + m5 > 0 ? (h1 >= m5 ? '1h' : '5m') : null
      const { context } = await $.session.usage()
      await update($, fire, f => ({
        at: touched ? at : f.at,
        ttl: seen ?? f.ttl,
        isTtlSeen: f.isTtlSeen || seen !== null,
        tokens:
          context.tokens ??
          u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens,
        window: context.window,
      }))
    }
    return result
  })

  // Terminal status line: coloured, under whatever the person's command prints.
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const f = await read($, fire)
    const now = await read($, nowAtom)
    const { phase, leftMs } = phaseOf(f, now)
    const frame = Math.floor(now / TICK_MS)
    const frac = share(f)
    const glyph =
      phase === 'lit' ? ['✶', '✷', '✹'][frame % 3] : phase === 'waning' ? '·' : phase === 'faded' ? '✝' : '○'
    const [filled, empty] = frac === null ? ['', ''] : bar(frac, 12)
    const below = await next(e)

    return (
      <Box flexDirection="column">
        {below}
        <Box flexDirection="row" gap={1}>
          <Text color={titleColor(phase, frame)} bold>
            {glyph} {TITLE[phase]}
          </Text>
          {(phase === 'lit' || phase === 'waning') && (
            <Text color={phase === 'lit' ? C.bone : C.dimEmber}>{clock(leftMs)}</Text>
          )}
          {phase === 'faded' && (
            <Text color={C.ash} italic>
              {HINT.faded}
            </Text>
          )}
          {f.tokens !== null && (
            <Text color={C.gold}>· Souls held: {souls(f.tokens)}</Text>
          )}
          {frac !== null && (
            <Text>
              <Text color={C.estus}>{filled}</Text>
              <Text color={C.hollow}>{empty}</Text>
              <Text color={C.goldDim}> {Math.round(frac * 100)}%</Text>
            </Text>
          )}
        </Box>
      </Box>
    )
  })

  // The side pane: a bigger animated flame and the same figures.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const f = await read($, fire)
    const now = await read($, nowAtom)
    const { phase, leftMs } = phaseOf(f, now)
    const frame = Math.floor(now / TICK_MS)
    const frac = share(f)
    const width = Math.max(10, Math.min(28, (e.props.bodyColumns ?? 32) - 6))
    const [filled, empty] = bar(frac ?? 0, width)
    const since = f.at === null ? null : Math.max(0, now - f.at)

    return (
      <Box
        flexDirection="column"
        backgroundColor={C.bg}
        borderStyle="double"
        borderColor={C.gold}
        paddingX={1}
        alignItems="center"
      >
        <Text color={C.goldDim}>❖ 𝔅𝔬𝔫𝔣𝔦𝔯𝔢 ❖</Text>
        <Box flexDirection="column" marginY={1}>
          {flameRows(phase, frame).map(row => (
            <Text mono>
              {row.map(([t, c]) => (
                <Text color={c}>{t}</Text>
              ))}
            </Text>
          ))}
        </Box>
        <Text color={titleColor(phase, frame)} bold size="heading">
          {TITLE[phase]}
        </Text>
        <Text color={C.ash} italic>
          {HINT[phase]}
        </Text>

        <Box flexDirection="column" marginTop={1} alignSelf="flex-start">
          <Text color={C.goldDim}>─── Embers ───</Text>
          <Text color={C.bone} tabular>
            {phase === 'lit' || phase === 'waning'
              ? `Time until they die: ${clock(leftMs)}`
              : phase === 'faded'
                ? 'Time until they die: gone cold'
                : 'Time until they die: —'}
          </Text>
          {since !== null && (
            <Text color={C.ash} tabular>
              Last kindled {clock(since)} ago
            </Text>
          )}
          <Text color={C.ash}>
            Lifetime: {f.ttl === '1h' ? '1 hour' : '5 minutes'}{' '}
            {f.isTtlSeen ? '(reported by the API)' : '(assumed)'}
          </Text>
        </Box>

        <Box flexDirection="column" marginTop={1} alignSelf="flex-start">
          <Text color={C.goldDim}>─── Souls ───</Text>
          <Text color={C.gold} bold tabular>
            Souls held: {f.tokens === null ? '—' : souls(f.tokens)}
          </Text>
          <Text mono>
            <Text color={C.estus}>{filled}</Text>
            <Text color={C.hollow}>{empty}</Text>
          </Text>
          <Text color={C.ash} tabular>
            {frac === null
              ? 'Vessel unmeasured until the first reply'
              : `${Math.round(frac * 100)}% of a ${souls(f.window ?? 0)}-token vessel`}
          </Text>
        </Box>
      </Box>
    )
  })
}

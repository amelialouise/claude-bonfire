export type CacheTtl = '5m' | '1h'

export type Fire = {
  /** When the last main-thread request that touched the cache was sent (ms). */
  at: number | null
  ttl: CacheTtl
  /** True once an API response named the cache lifetime; false = assumed 5m. */
  isTtlSeen: boolean
  /** Input tokens of the last response (uncached + cache read + cache write). */
  tokens: number | null
  /** The model's context window. */
  window: number | null
}

declare module 'claude-code' {
  interface PluginState {
    bonfire: { fire: Shaped<Fire>; now: number }
  }
}

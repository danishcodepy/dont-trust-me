import { describe, it, expect } from 'vitest'
import { seeded, metrics, endingFor } from '../src/game/logic'
describe('seeded random', () => {
  it('is deterministic for the same seed', () => { const a=seeded(481), b=seeded(481); expect([a(),a(),a()]).toEqual([b(),b(),b()]) })
  it('stays in [0,1)', () => { const r=seeded(7); for(let i=0;i<100;i++){ const v=r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1) } })
})
describe('behaviour metrics', () => {
  it('defaults to 50 with no evidence', () => { expect(metrics({fast:0,slow:0,compliant:0,defiant:0,left:0,right:0,explore:0}).compliance).toBe(50) })
  it('measures compliance', () => { expect(metrics({fast:0,slow:0,compliant:3,defiant:1,left:0,right:0,explore:0}).compliance).toBe(75) })
})
describe('endings', () => {
  it('unlocks the exit protocol with all fragments', () => { expect(endingFor(5,'leave',false)).toBe('THE EXIT PROTOCOL') })
  it('falls back to compliant', () => { expect(endingFor(0,'trust',false)).toBe('COMPLIANT') })
})

export function seeded(seed: number): () => number {
  let x = seed >>> 0 || 1
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296 }
}
export interface Behaviour { fast:number; slow:number; compliant:number; defiant:number; left:number; right:number; explore:number }
export function metrics(b: Behaviour) {
  const r = (a:number,c:number) => (a + c ? Math.round(100 * a / (a + c)) : 50)
  return { impulse: r(b.fast,b.slow), compliance: r(b.compliant,b.defiant), leftBias: r(b.left,b.right), explore: Math.min(100, b.explore * 14) }
}
export function endingFor(clues:number, finalChoice:string|null, varied:boolean): string {
  if (clues >= 5 && finalChoice === 'leave') return 'THE EXIT PROTOCOL'
  if (finalChoice === 'spare') return "NULL'S DILEMMA"
  if (varied) return 'UNPREDICTABLE'
  return 'COMPLIANT'
}

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
interface GameStore { runs:number; bestEnding:string|null; recordRun:(ending:string)=>void }
export const useGameStore = create<GameStore>()(persist((set,get)=>({
  runs:0, bestEnding:null,
  recordRun:(ending)=>set({ runs:get().runs+1, bestEnding:ending })
}), { name:'dtm-store' }))

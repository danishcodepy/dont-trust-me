import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { initGame } from './game/engine'
import { useGameStore } from './store'

export default function App() {
  const started = useRef(false)
  const runs = useGameStore(s => s.runs)
  useEffect(() => { if (!started.current) { started.current = true; initGame() } }, [])
  return (
    <motion.div className="min-h-dvh bg-ink font-grotesk" initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.5}} data-runs={runs}>
      <div id="app">
        <header className="topbar"><span className="word">DON'T TRUST ME</span><span id="topmeta">NULL / EXPERIMENT 07</span><span className="sp"></span>
        <button className="iconbtn" id="soundBtn" aria-label="Toggle sound">SOUND ON</button>
        <button className="iconbtn" id="pauseBtn" aria-label="Pause and settings">❚❚ PAUSE</button></header>
        <div className="progress" aria-hidden="true"><i id="prog"></i></div>
        <main id="main"></main>
      </div>
      <div className="overlay" id="overlay" role="dialog" aria-modal="true" aria-label="Settings"><div className="sheet" id="sheet"></div></div>
      <div className="sr" aria-live="polite" id="live"></div>
    </motion.div>
  )
}

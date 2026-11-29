import { useEffect, useRef, useState } from 'react'
import { input, useStore } from '../state/useStore'

/** Virtual joystick (left) + drag-to-look surface (right) for touch screens. */
export default function TouchControls() {
  const [touch, setTouch] = useState(false)
  const stick = useRef(null)
  const knob = useRef(null)
  const hovered = useStore((s) => s.hovered)
  const lastRef = useRef(null)

  useEffect(() => {
    const mq = matchMedia('(pointer: coarse)')
    const upd = () => setTouch(mq.matches || navigator.maxTouchPoints > 0)
    upd()
    mq.addEventListener?.('change', upd)
    return () => mq.removeEventListener?.('change', upd)
  }, [])

  if (!touch) return null

  const R = 48
  const onStick = (e) => {
    const r = stick.current.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    const d = Math.min(R, Math.hypot(dx, dy))
    const a = Math.atan2(dy, dx)
    const x = Math.cos(a) * d
    const y = Math.sin(a) * d
    knob.current.style.transform = `translate(${x}px, ${y}px)`
    input.moveX = x / R
    input.moveY = -y / R
  }
  const endStick = () => {
    knob.current.style.transform = ''
    input.moveX = input.moveY = 0
  }
  const onLook = (e) => {
    const last = lastRef.current
    if (last) {
      input.lookDX -= (e.clientX - last.x) * 1.4
      input.lookDY -= (e.clientY - last.y) * 1.4
    }
    lastRef.current = { x: e.clientX, y: e.clientY }
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[5]">
      <div
        className="pointer-events-auto absolute bottom-0 right-0 top-20 w-[55%] touch-none"
        onPointerDown={(e) => {
          useStore.getState().setAimMode('center')
          lastRef.current = { x: e.clientX, y: e.clientY }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => lastRef.current && onLook(e)}
        onPointerUp={() => (lastRef.current = null)}
        onPointerCancel={() => (lastRef.current = null)}
        aria-hidden="true"
      />
      <div
        ref={stick}
        className="pointer-events-auto absolute bottom-6 left-6 flex h-32 w-32 touch-none items-center justify-center rounded-full bg-white/25 ring-2 ring-white/60 backdrop-blur"
        onPointerDown={(e) => {
          useStore.getState().setAimMode('center')
          e.currentTarget.setPointerCapture(e.pointerId)
          onStick(e)
        }}
        onPointerMove={(e) => e.buttons && onStick(e)}
        onPointerUp={endStick}
        onPointerCancel={endStick}
        role="presentation"
      >
        <div ref={knob} className="h-14 w-14 rounded-full bg-white/90 shadow-lg" />
      </div>
      <button
        type="button"
        className={`pointer-events-auto absolute bottom-8 right-6 h-20 w-20 rounded-full text-sm font-extrabold text-white shadow-xl transition ${hovered ? 'bg-crf-red' : 'bg-slate-500/60'}`}
        onClick={() => (input.actionQueued = true)}
        aria-label={hovered?.kind === 'kiosk' ? 'Payer à cette caisse' : 'Ajouter le produit visé au caddie'}
      >
        {hovered?.kind === 'kiosk' ? 'Payer' : 'Ajouter'}
      </button>
    </div>
  )
}

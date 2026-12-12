"use client"

import { useEffect, useRef } from "react"

const dotSpacing = 40
const dotRadius = 1
const warpRadius = 145
const warpStrength = 10

export function DotPattern() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: 0, y: 0, inside: false }
    let strength = 0
    let frame = 0
    let width = 0
    let height = 0

    function warp(x: number, y: number): [number, number] {
      if (!strength) return [x, y]
      const dx = x - pointer.x
      const dy = y - pointer.y
      const distance = Math.hypot(dx, dy)
      if (distance >= warpRadius) return [x, y]
      const influence = strength * warpStrength / warpRadius * (1 - distance / warpRadius) ** 2 * 6
      return [x + dx * influence, y + dy * influence]
    }

    function draw() {
      if (!canvas || !context) return
      context.clearRect(0, 0, width, height)
      context.beginPath()

      for (let y = 0.55; y < height + warpStrength; y += dotSpacing) {
        for (let x = 1.1; x < width + warpStrength; x += dotSpacing) {
          const [dotX, dotY] = warp(x, y)
          context.moveTo(dotX + dotRadius, dotY)
          context.arc(dotX, dotY, dotRadius, 0, Math.PI * 2)
        }
      }
      context.fill()
    }

    function animate() {
      frame = 0
      const target = pointer.inside && !reducedMotion.matches ? 1 : 0
      strength += (target - strength) * 0.2
      if (Math.abs(target - strength) < 0.01) strength = target
      draw()
      if (strength !== target) schedule()
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(animate)
    }

    function resize() {
      if (!canvas || !context) return
      width = canvas.clientWidth
      height = canvas.clientHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.fillStyle = getComputedStyle(canvas).color
      draw()
    }

    function move(event: PointerEvent) {
      if (event.pointerType === "touch" || reducedMotion.matches) return
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.inside = true
      schedule()
    }

    function leave() {
      pointer.inside = false
      schedule()
    }

    resize()
    canvas.dataset.gridReady = ""
    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("blur", leave)
    document.documentElement.addEventListener("pointerleave", leave)
    reducedMotion.addEventListener("change", leave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("blur", leave)
      document.documentElement.removeEventListener("pointerleave", leave)
      reducedMotion.removeEventListener("change", leave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="site-card-background site-dot-pattern h-full w-full text-slate-500/50 md:text-slate-500/70"
      aria-hidden="true"
    />
  )
}

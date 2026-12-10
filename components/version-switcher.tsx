"use client"

import { Layers3 } from "lucide-react"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from "react"
import { Button, buttonVariants } from "@/components/ui/button"

const isCurrentPreview = !process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE

export function PreviewWidget({
  label,
  panelLabel,
  panelRole = "group",
  icon,
  className = "",
  children,
}: {
  label: string
  panelLabel: string
  panelRole?: "navigation" | "group"
  icon: ReactNode
  className?: string
  children: (open: boolean) => ReactNode
}) {
  const panelId = useId()
  const zone = useRef<HTMLDivElement>(null)
  const hoverArea = useRef<HTMLSpanElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const hoverTimeout = useRef<number | undefined>(undefined)
  const [hovered, setHovered] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = hovered || keyboard || pinned

  useEffect(() => {
    let pointerInside = false

    function leaveHoverArea() {
      if (!pointerInside) return
      pointerInside = false
      hoverTimeout.current = window.setTimeout(() => setHovered(false), 200)
    }

    function checkHover(event: PointerEvent) {
      if (event.pointerType === "touch") return
      const bounds = hoverArea.current?.getBoundingClientRect()
      const inBounds = bounds &&
        event.clientX >= bounds.left && event.clientX < bounds.right &&
        event.clientY >= bounds.top && event.clientY < bounds.bottom
      const overControls = event.target instanceof Node && zone.current?.contains(event.target)

      if (inBounds || overControls) {
        if (pointerInside) return
        pointerInside = true
        window.clearTimeout(hoverTimeout.current)
        setHovered(true)
      } else {
        leaveHoverArea()
      }
    }

    function checkWindowExit(event: PointerEvent) {
      if (event.pointerType !== "touch" && event.relatedTarget === null) {
        leaveHoverArea()
      }
    }

    document.addEventListener("pointermove", checkHover, { passive: true })
    document.addEventListener("pointerout", checkWindowExit)
    return () => {
      document.removeEventListener("pointermove", checkHover)
      document.removeEventListener("pointerout", checkWindowExit)
      window.clearTimeout(hoverTimeout.current)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    function dismissOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !zone.current?.contains(event.target)
      ) {
        setPinned(false)
        setKeyboard(false)
      }
    }
    document.addEventListener("pointerdown", dismissOutside)
    return () => document.removeEventListener("pointerdown", dismissOutside)
  }, [open])

  function openOnFocus(event: FocusEvent<HTMLDivElement>) {
    if (event.target.matches(":focus-visible")) setKeyboard(true)
  }

  return (
    <div
      ref={zone}
      className={`version-switcher ${className}`}
      title={label}
      data-open={open}
      onFocus={openOnFocus}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setKeyboard(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        trigger.current?.focus()
        setPinned(false)
        setKeyboard(false)
        window.clearTimeout(hoverTimeout.current)
        setHovered(false)
      }}
    >
      <span ref={hoverArea} className="version-hover-area" aria-hidden="true" />
      <Button
        ref={trigger}
        type="button"
        size="icon"
        variant="ghost"
        className="version-trigger"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={(event) => {
          if (event.detail === 0) {
            setKeyboard(true)
            return
          }
          if (
            (event.nativeEvent instanceof PointerEvent &&
              event.nativeEvent.pointerType === "touch") ||
            !window.matchMedia("(hover: hover)").matches
          ) {
            setPinned(!open)
            setKeyboard(false)
          }
        }}
      >
        {icon}
      </Button>
      <div
        id={panelId}
        role={panelRole}
        className="version-panel"
        aria-label={panelLabel}
        aria-hidden={!open}
      >
        <div className="version-buttons">{children(open)}</div>
      </div>
    </div>
  )
}

export function VersionSwitcher({ active }: { active: string }) {
  const [versions, setVersions] = useState(active === "draft" ? [] : [active])

  useEffect(() => {
    const request = new AbortController()
    void fetch("/_kazivic/versions.json", {
      cache: "no-cache",
      signal: request.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { versions?: unknown } | null) => {
        if (!Array.isArray(data?.versions)) return
        const labels = data.versions.filter(
          (label): label is string =>
            typeof label === "string" && /^v[1-9]\d*$/.test(label)
        )
        if (active === "draft" || labels.includes(active)) {
          setVersions([...new Set(labels)])
        }
      })
      .catch(() => {})
    return () => request.abort()
  }, [active])

  return (
    <PreviewWidget
      label="Versions"
      panelLabel="Верзии"
      panelRole="navigation"
      icon={<Layers3 aria-hidden="true" />}
    >
      {(open) => (
        <>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- A native link leaves the snapshot's Next.js basePath. */}
          <a
            href="/"
            className={buttonVariants({
              variant: isCurrentPreview ? "secondary" : "ghost",
              size: "sm",
            })}
            aria-current={isCurrentPreview ? "page" : undefined}
            aria-label="Тековна верзија"
            title="Current"
            tabIndex={open ? undefined : -1}
          >
            C
          </a>
          {versions.map((version) => (
            <a
              key={version}
              href={`/versions/${version}/`}
              className={buttonVariants({
                variant:
                  !isCurrentPreview && version === active
                    ? "secondary"
                    : "ghost",
                size: "sm",
              })}
              aria-current={
                !isCurrentPreview && version === active ? "page" : undefined
              }
              tabIndex={open ? undefined : -1}
            >
              {version}
            </a>
          ))}
        </>
      )}
    </PreviewWidget>
  )
}

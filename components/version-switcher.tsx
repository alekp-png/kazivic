"use client"

import { Layers3 } from "lucide-react"
import { useEffect, useRef, useState, type FocusEvent } from "react"
import { Button, buttonVariants } from "@/components/ui/button"

export function VersionSwitcher({ active }: { active: string }) {
  const zone = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [versions, setVersions] = useState([active])
  const [hovered, setHovered] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = hovered || keyboard || pinned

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
        if (labels.includes(active)) setVersions([...new Set(labels)])
      })
      .catch(() => {})
    return () => request.abort()
  }, [active])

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
      className="version-switcher"
      data-open={open}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setHovered(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") setHovered(false)
      }}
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
        setHovered(false)
      }}
    >
      <Button
        ref={trigger}
        type="button"
        size="icon"
        variant="ghost"
        className="version-trigger"
        aria-label="Верзии на сајтот"
        aria-expanded={open}
        aria-controls="preview-versions"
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
        <Layers3 aria-hidden="true" />
      </Button>
      <nav
        id="preview-versions"
        className="version-panel"
        aria-label="Зачувани верзии"
        aria-hidden={!open}
      >
        <div className="version-buttons">
          {versions.map((version) => (
            <a
              key={version}
              href={`/versions/${version}/`}
              className={buttonVariants({
                variant: version === active ? "secondary" : "ghost",
                size: "sm",
              })}
              aria-current={version === active ? "page" : undefined}
              tabIndex={open ? undefined : -1}
            >
              {version}
            </a>
          ))}
        </div>
      </nav>
    </div>
  )
}

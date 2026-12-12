"use client"

import type { ReactNode } from "react"
import { buttonVariants } from "@/components/ui/button"
import { PreviewWidget } from "@/components/version-switcher"

export function PreviewOptions<T extends string>({
  className,
  label,
  panelLabel,
  icon,
  name,
  options,
  value,
  onSelect,
  afterOptions,
}: {
  className: string
  label: string
  panelLabel: string
  icon: ReactNode
  name: string
  options: readonly { id: T; label: string; version?: string }[]
  value: T
  onSelect: (value: T) => void
  afterOptions?: (open: boolean) => ReactNode
}) {
  return (
    <PreviewWidget
      className={className}
      label={label}
      panelLabel={panelLabel}
      icon={icon}
    >
      {(open) => (
        <>
          <div className="preview-option-list">
          {options.map(({ id, label, version }) => (
            <label
              key={id}
              className={buttonVariants({
                size: "sm",
                variant: value === id ? "secondary" : "ghost",
                className: "preview-option",
              })}
              title={label}
              lang="en"
            >
              <input
                className="sr-only"
                type="radio"
                name={name}
                value={id}
                checked={value === id}
                tabIndex={open ? undefined : -1}
                onChange={() => onSelect(id)}
              />
              {version ?? id}
              <span className="sr-only"> {label}</span>
            </label>
          ))}
          </div>
          {afterOptions?.(open)}
        </>
      )}
    </PreviewWidget>
  )
}

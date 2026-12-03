import { Tooltip } from "antd"
import type { ReactNode } from "react"

type StageBubbleProps = {
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  variant?: "primary" | "large"
  // Phones: drop it from the toolbar when the same action is reachable another way
  hideOnNarrow?: boolean
  children: ReactNode
}

// Botón redondo de vidrio, solo con ícono. Su nombre sale en una etiqueta al pasar el mouse o al
// tocarlo en la tableta (el title del navegador no aparece al tocar), y lo leen los lectores de pantalla.
export const StageBubble = ({ label, onClick, disabled, active, variant, hideOnNarrow, children }: StageBubbleProps) => (
  <Tooltip
    title={label} placement="bottom"
    mouseEnterDelay={0.3}>
    <button
      type="button"
      className={`stage-bubble ${variant ? `is-${variant}` : ""} ${active ? "is-active" : ""} ${hideOnNarrow ? "is-wide-only" : ""}`}
      aria-label={label}
      aria-pressed={active} disabled={disabled}
      onClick={onClick}>
      {children}
    </button>
  </Tooltip>
)

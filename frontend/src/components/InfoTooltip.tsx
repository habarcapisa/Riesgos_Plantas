import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties, SyntheticEvent } from "react";

interface InfoTooltipProps {
  title?: string;
  content: string;
  position?: "top" | "right" | "bottom" | "left";
  maxWidth?: number;
}

export function InfoTooltip({ title, content, position = "top", maxWidth = 320 }: InfoTooltipProps) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coordinates, setCoordinates] = useState<{ left: number; top: number; placement: InfoTooltipProps["position"] } | null>(null);

  function stopCardClick(event: SyntheticEvent) {
    event.stopPropagation();
  }

  function updatePosition() {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel || typeof window === "undefined") return;

    const gap = 10;
    const padding = 12;
    const triggerRect = trigger.getBoundingClientRect();
    const panelWidth = Math.min(panel.offsetWidth || maxWidth, window.innerWidth - padding * 2);
    const panelHeight = panel.offsetHeight || 80;
    let placement = position;
    let left = triggerRect.left + triggerRect.width / 2 - panelWidth / 2;
    let top = triggerRect.top - panelHeight - gap;

    if (position === "right") {
      left = triggerRect.right + gap;
      top = triggerRect.top + triggerRect.height / 2 - panelHeight / 2;
      if (left + panelWidth > window.innerWidth - padding) {
        placement = "left";
        left = triggerRect.left - panelWidth - gap;
      }
    } else if (position === "left") {
      left = triggerRect.left - panelWidth - gap;
      top = triggerRect.top + triggerRect.height / 2 - panelHeight / 2;
      if (left < padding) {
        placement = "right";
        left = triggerRect.right + gap;
      }
    } else if (position === "bottom") {
      top = triggerRect.bottom + gap;
    }

    if (position === "top" && top < padding) {
      placement = "bottom";
      top = triggerRect.bottom + gap;
    }

    if (position === "bottom" && top + panelHeight > window.innerHeight - padding) {
      placement = "top";
      top = triggerRect.top - panelHeight - gap;
    }

    left = Math.max(padding, Math.min(left, window.innerWidth - panelWidth - padding));
    top = Math.max(padding, Math.min(top, window.innerHeight - panelHeight - padding));

    setCoordinates({ left, top, placement });
  }

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const frame = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(frame);
  }, [content, isOpen, maxWidth, position, title]);

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, maxWidth, position]);

  const tooltipPanel =
    isOpen && typeof document !== "undefined"
      ? createPortal(
          <span
            className={`info-tooltip-panel info-tooltip-floating position-${coordinates?.placement ?? position}`}
            id={tooltipId}
            ref={panelRef}
            role="tooltip"
            style={
              {
                left: coordinates?.left ?? -9999,
                maxWidth,
                top: coordinates?.top ?? -9999
              } as CSSProperties
            }
          >
            {title && <strong className="tooltip-title">{title}</strong>}
            <span className="tooltip-content">{content}</span>
          </span>,
          document.body
        )
      : null;

  return (
    <span
      className={`info-tooltip position-${position}`}
      onBlur={() => setIsOpen(false)}
      onClick={stopCardClick}
      onFocus={() => setIsOpen(true)}
      onMouseDown={stopCardClick}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onPointerDown={stopCardClick}
    >
      <span
        aria-describedby={isOpen ? tooltipId : undefined}
        aria-label={title ? `Informacion: ${title}` : "Informacion del indicador"}
        className="info-tooltip-trigger"
        onBlur={() => setIsOpen(false)}
        onClick={(event) => {
          stopCardClick(event);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        ref={triggerRef}
        tabIndex={0}
      >
        i
      </span>
      {tooltipPanel}
    </span>
  );
}

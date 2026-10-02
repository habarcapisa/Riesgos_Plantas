import { useEffect } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X } from "lucide-react";

type VisualFocusButtonProps = {
  label?: string;
  onClick: () => void;
};

type FullscreenVisualModalProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export function VisualFocusButton({ label = "Abrir en pantalla completa", onClick }: VisualFocusButtonProps) {
  return (
    <button aria-label={label} className="visual-focus-button" onClick={onClick} title={label} type="button">
      <Maximize2 size={16} />
    </button>
  );
}

export function FullscreenVisualModal({ title, children, onClose }: FullscreenVisualModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("visual-focus-lock");

    const resizeTimer = window.setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 80);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("visual-focus-lock");
      window.clearTimeout(resizeTimer);
      window.dispatchEvent(new Event("resize"));
    };
  }, [onClose]);

  return createPortal(
    <div className="fullscreen-visual-overlay" role="presentation">
      <section aria-label={title} aria-modal="true" className="fullscreen-visual-modal" role="dialog">
        <header className="fullscreen-visual-header">
          <div>
            <span>Vista ampliada</span>
            <h2>{title}</h2>
          </div>
          <button aria-label="Cerrar pantalla completa" className="visual-focus-close" onClick={onClose} type="button">
            <X size={18} />
            Cerrar
          </button>
        </header>
        <div className="fullscreen-visual-body">{children}</div>
      </section>
    </div>,
    document.body
  );
}

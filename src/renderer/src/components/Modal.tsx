import { useEffect, useRef, type ReactNode } from "react";
import { PixIcon } from "./PixIcon";

export interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}

export function Modal({ title, onClose, children, width = 560 }: ModalProps) {
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    if (!frame.contains(document.activeElement)) frame.focus();
  }, []);

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={frameRef}
        className="modal-frame pix-frame"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{ maxWidth: width }}
      >
        <div className="modal-in pix-frame__in">
          <header className="modal-head">
            <h2 className="modal-title">{title}</h2>
            <button type="button" className="icon-btn icon-btn--plain" onClick={onClose} aria-label="Fechar">
              <PixIcon name="close" size={22} />
            </button>
          </header>
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>
  );
}

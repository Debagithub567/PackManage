"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
export function Icon({
  name,
}: {
  name: "box" | "mail" | "focus" | "file" | "upload";
}) {
  const paths = {
    box: "M12 22 3 17V7l9-5 9 5v10l-9 5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5",
    mail: "M3 5h18v14H3zM3 7l9 6 9-6",
    focus:
      "M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
    file: "M6 2h8l5 5v15H6zM14 2v6h5M9 13h7m-7 4h7",
    upload: "M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5",
  };
  return (
    <svg
      className="ico"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Badge({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Spinner({ children }: { children: ReactNode }) {
  return (
    <span role="status">
      <span className="spinner" aria-hidden="true" /> {children}
    </span>
  );
}
export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose(): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      role="dialog"
      aria-modal="true"
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="stack">
        <div className="row between">
          <h2 id={id}>{title}</h2>
          <button className="quiet" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

import type { HTMLAttributes, ReactNode } from "react";

export interface PanelProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  children: ReactNode;
  innerClassName?: string;
}

/** Cartão com moldura escura e cantos em degraus (estilo pixel art). */
export function Panel({ children, className, innerClassName, ...rest }: PanelProps) {
  return (
    <div className={["pix-frame", className].filter(Boolean).join(" ")} {...rest}>
      <div className={["pix-frame__in", innerClassName].filter(Boolean).join(" ")}>{children}</div>
    </div>
  );
}

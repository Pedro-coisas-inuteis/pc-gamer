import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md" | "lg";
  block?: boolean;
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

export function PixelButton({
  variant = "primary",
  size = "md",
  block = false,
  loading = false,
  iconLeft,
  iconRight,
  children,
  className,
  disabled,
  type = "button",
  ...rest
}: PixelButtonProps) {
  return (
    <button
      type={type}
      className={[
        "pix-btn",
        `pix-btn--${variant}`,
        `pix-btn--${size}`,
        block ? "pix-btn--block" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      disabled={disabled || loading}
      {...rest}
    >
      <span className="pix-btn__in">
        {loading ? <span className="pix-spinner" aria-hidden="true" /> : iconLeft}
        <span className="pix-btn__label">{children}</span>
        {!loading && iconRight}
      </span>
    </button>
  );
}

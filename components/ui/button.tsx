import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";

type Variant = "royal" | "gold" | "ghost";
const variants: Record<Variant, string> = { royal: "btn-royal", gold: "btn-gold", ghost: "btn-ghost" };

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({ variant = "royal", loading, fullWidth, disabled, className, children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(variants[variant], fullWidth && "w-full", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Icon name="spinner" size={18} className="animate-spin" />}
      {children}
    </button>
  );
}

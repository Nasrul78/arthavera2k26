import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  description?: ReactNode;
  error?: string;
};

export function Checkbox({ id, label, description, error, className, ...props }: CheckboxProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 font-serif">
        <input
          id={id}
          type="checkbox"
          className="mt-1 size-5 shrink-0 cursor-pointer rounded-xs border-crimson-400 accent-gold-300"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
        <span className="flex flex-col">
          <span className="text-parchment-100">{label}</span>
          {description && <span className="text-sm text-muted-foreground">{description}</span>}
        </span>
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="pl-8 text-sm text-gold-100">{error}</p>
      )}
    </div>
  );
}

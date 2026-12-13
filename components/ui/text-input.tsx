import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icon";

export type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  icon?: IconName;
  prefix?: string;
  invalid?: boolean;
};

export function TextInput({ icon, prefix, invalid, className, ...props }: TextInputProps) {
  return (
    <div className="relative flex items-center">
      {icon && <Icon name={icon} size={18} className="pointer-events-none absolute left-3 text-parchment-700" />}
      {prefix && (
        <span className={cn("pointer-events-none absolute font-label text-parchment-800", icon ? "left-9" : "left-3")}>
          {prefix}
        </span>
      )}
      <input
        className={cn(
          "input-quill h-12 text-lg",
          icon && "pl-10",
          prefix && (icon ? "pl-[4.5rem]" : "pl-12"),
          invalid && "border-gold-300 ring-2 ring-gold-200 focus:border-gold-300 focus:ring-gold-200",
          className,
        )}
        {...props}
      />
    </div>
  );
}

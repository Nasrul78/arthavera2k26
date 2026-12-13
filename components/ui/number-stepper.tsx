"use client";

import { cn } from "@/lib/utils";
import { Icon } from "./icon";

export type NumberStepperProps = {
  id: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  unit?: string;
  invalid?: boolean;
  className?: string;
  "aria-describedby"?: string;
};

/** Full-width stepper matching TextInput height/border so forms stay proportional. */
export function NumberStepper({ id, value, min, max, onChange, unit, invalid, className, ...aria }: NumberStepperProps) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  const btn =
    "grid w-14 shrink-0 place-items-center bg-parchment-200 text-crimson-700 transition-colors hover:bg-parchment-300 disabled:opacity-40 disabled:pointer-events-none";
  return (
    <div
      className={cn(
        "flex h-12 w-full items-stretch overflow-hidden rounded-sm border-2 border-crimson-400 bg-parchment-50 focus-within:border-gold-300 focus-within:ring-2 focus-within:ring-gold-200",
        invalid && "border-gold-300 ring-2 ring-gold-200",
        className,
      )}
    >
      <button type="button" className={cn(btn, "border-r-2 border-crimson-400")} onClick={() => set(value - 1)} disabled={value <= min} aria-label="Kurangi">
        <Icon name="minus" size={20} />
      </button>
      <label htmlFor={id} className="flex flex-1 items-center justify-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(e) => set(Number(e.target.value) || min)}
          className="w-10 bg-transparent text-center font-label text-xl font-bold text-parchment-950 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          {...aria}
        />
        {unit && <span className="text-lg text-parchment-800">{unit}</span>}
      </label>
      <button type="button" className={cn(btn, "border-l-2 border-crimson-400")} onClick={() => set(value + 1)} disabled={value >= max} aria-label="Tambah">
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}

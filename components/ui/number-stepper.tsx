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

export function NumberStepper({ id, value, min, max, onChange, unit, invalid, className, ...aria }: NumberStepperProps) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  const btn =
    "grid size-12 place-items-center text-parchment-900 transition-colors hover:bg-parchment-300 disabled:opacity-40 disabled:pointer-events-none";
  return (
    <div
      className={cn(
        "flex h-12 w-fit items-stretch overflow-hidden rounded-sm border border-parchment-600 bg-parchment-50 focus-within:border-gold-500 focus-within:ring-2 focus-within:ring-gold-300",
        invalid && "border-crimson-500 ring-2 ring-crimson-400/60",
        className,
      )}
    >
      <button type="button" className={btn} onClick={() => set(value - 1)} disabled={value <= min} aria-label="Kurangi">
        <Icon name="minus" size={18} />
      </button>
      <label htmlFor={id} className="flex min-w-24 items-center justify-center gap-1.5 border-x border-parchment-500 px-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(e) => set(Number(e.target.value) || min)}
          className="w-8 bg-transparent text-center font-label text-xl font-bold text-parchment-950 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          {...aria}
        />
        {unit && <span className="text-parchment-800">{unit}</span>}
      </label>
      <button type="button" className={btn} onClick={() => set(value + 1)} disabled={value >= max} aria-label="Tambah">
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

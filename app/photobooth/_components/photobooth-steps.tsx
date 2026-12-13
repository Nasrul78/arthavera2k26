import { photoboothConfig } from "@/config/photobooth";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Shared 3-step indicator for /photobooth/order and /photobooth/payment. */
export function PhotoboothSteps({
  activeStep,
  className,
}: {
  activeStep: 0 | 1 | 2;
  className?: string;
}) {
  return (
    <ol className={cn("grid grid-cols-3 gap-2 sm:gap-3", className)}>
      {photoboothConfig.steps.map((step, i) => {
        const active = i === activeStep;
        const done = i < activeStep;
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-sm border px-2 py-3 text-center text-sm sm:flex-row sm:gap-3 sm:px-4 sm:text-left sm:text-base",
              active
                ? "border-gold-500 bg-crimson-900 text-parchment-50"
                : done
                  ? "border-gold-700/60 bg-crimson-900/50 text-parchment-200"
                  : "border-crimson-800 text-parchment-400",
            )}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full font-label font-bold",
                active
                  ? "bg-gold-400 text-crimson-950"
                  : done
                    ? "bg-crimson-700 text-gold-300 ring-1 ring-gold-600/60"
                    : "bg-crimson-800 text-parchment-300",
              )}
            >
              {done ? <Icon name="check" size={16} /> : i + 1}
            </span>
            <span className="font-label">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

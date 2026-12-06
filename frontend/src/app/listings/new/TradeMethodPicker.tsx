import type { TradeMethod } from "@/lib/api";
import { cn } from "@/lib/cn";
import { errorId } from "./listingValues";
import { Field } from "./Field";

const tradeMethods: { value: TradeMethod; label: string }[] = [
  { value: "DIRECT", label: "직거래" },
  { value: "DELIVERY", label: "택배" },
  { value: "BOTH", label: "둘 다" },
];

/** 직거래 / 택배 / 둘 다 세그먼트 */
export function TradeMethodPicker({ value, onChange, error }: {
  value: TradeMethod;
  onChange: (method: TradeMethod) => void;
  error?: string;
}) {
  return (
    <Field as="fieldset" label="거래 방법" error={error} errorId={errorId("tradeMethod")}>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-cream-soft p-1">
        {tradeMethods.map((method) => (
          <label
            key={method.value}
            className={cn(
              "grid h-11 cursor-pointer place-items-center rounded-[10px] text-[15px] text-muted transition-colors",
              "has-checked:bg-surface has-checked:font-medium has-checked:text-foreground has-checked:shadow-card",
              "has-focus-visible:outline-2 has-focus-visible:outline-accent-strong",
            )}
          >
            <input
              id={`listing-trade-${method.value}`}
              type="radio"
              name="tradeMethod"
              value={method.value}
              checked={value === method.value}
              onChange={() => onChange(method.value)}
              className="sr-only"
            />
            {method.label}
          </label>
        ))}
      </div>
    </Field>
  );
}

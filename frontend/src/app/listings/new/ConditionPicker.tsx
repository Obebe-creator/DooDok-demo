import { CONDITION_GRADES, conditionGrades, ConditionBadge, type ConditionGrade } from "@/components/ui";
import { cn } from "@/lib/cn";
import { errorId } from "./listingValues";
import { Field } from "./Field";

/** 책 상태 S·A·B·C 4칸 (모바일 2×2). 화면 이름·설명은 conditionGrades를 쓴다. */
export function ConditionPicker({ value, onChange, error }: {
  value: ConditionGrade | null;
  onChange: (grade: ConditionGrade) => void;
  error?: string;
}) {
  return (
    <Field as="fieldset" label="책 상태" error={error} errorId={errorId("conditionGrade")}>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {CONDITION_GRADES.map((grade) => (
          <label
            key={grade}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 py-3 text-sm text-muted transition-colors",
              "md:flex-col md:justify-center md:gap-1.5 md:py-3.5",
              "has-checked:border-accent-strong has-checked:bg-cream-soft has-checked:text-foreground",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-strong",
            )}
          >
            <input
              id={`listing-condition-${grade}`}
              type="radio"
              name="conditionGrade"
              value={grade}
              checked={value === grade}
              onChange={() => onChange(grade)}
              className="sr-only"
            />
            <ConditionBadge grade={grade} />
            {conditionGrades[grade].description}
          </label>
        ))}
      </div>
    </Field>
  );
}

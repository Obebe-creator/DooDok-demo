import type { ReactNode } from "react";
import { formatPrice, parsePrice } from "@/components/listing/price";
import { inputClass } from "@/components/ui";
import { cn } from "@/lib/cn";

type FieldProps = {
  label: string;
  /** "fieldset"이면 라디오 묶음처럼 라벨을 <legend>로 그린다. */
  as?: "div" | "fieldset";
  /** as="div"일 때 라벨이 가리킬 입력칸 id */
  htmlFor?: string;
  optional?: boolean;
  /** 라벨 오른쪽 글자 수 (예: 16/100) */
  counter?: string;
  error?: string;
  /** 에러 문구의 id. 입력칸의 aria-describedby와 맞춘다. */
  errorId?: string;
  children: ReactNode;
};

/** 판매글 폼 한 칸: 라벨 줄(라벨 · 선택 표시 · 글자 수), 입력, 에러 문구 */
export function Field({ label, as = "div", htmlFor, optional, counter, error, errorId, children }: FieldProps) {
  const text = (
    <>
      {label}
      {optional && <span className="ml-1 text-xs font-normal text-muted">선택</span>}
    </>
  );

  if (as === "fieldset") {
    // legend는 fieldset의 첫 자식이어야 묶음의 이름이 된다. 그래서 라벨 줄(div)에 넣지 않는다.
    // fieldset 기본 역할(group)은 aria-invalid를 지원하지 않아 radiogroup으로 둔다. (이 묶음은 라디오만 담는다)
    return (
      <fieldset
        role="radiogroup"
        className="grid gap-2"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      >
        <legend className="mb-2 text-[15px] font-medium">{text}</legend>
        {children}
        {error && <p id={errorId} className="text-[13px] text-danger">{error}</p>}
      </fieldset>
    );
  }

  const Label = htmlFor ? "label" : "span";
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={htmlFor} className="text-[15px] font-medium">{text}</Label>
        {counter && <span className="text-xs text-muted" aria-hidden="true">{counter}</span>}
      </div>
      {children}
      {error && <p id={errorId} className="text-[13px] text-danger">{error}</p>}
    </div>
  );
}

/** 접미사(원)가 붙은 숫자 입력칸. 화면에는 쉼표를 붙이고 값은 숫자 문자열로 다룬다. */
export function MoneyInput({ id, value, onChange, errorId, placeholder }: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  /** 에러가 있을 때만 넘긴다. */
  errorId?: string;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={formatPrice(value)}
        onChange={(event) => onChange(parsePrice(event.target.value))}
        placeholder={placeholder}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        className={cn(inputClass, "pr-12")}
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">원</span>
    </div>
  );
}

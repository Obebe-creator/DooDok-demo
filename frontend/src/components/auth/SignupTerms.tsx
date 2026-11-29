"use client";

import { useState } from "react";

// shortcut: 약관 본문은 아직 없다. 확정되면 body를 채우고, 동의 내역을 가입 API에 함께 보낸다.
const TERMS = [
  { key: "service", label: "서비스 이용약관 동의", required: true, body: "" },
  { key: "privacy", label: "개인정보 수집·이용 동의", required: true, body: "" },
  { key: "marketing", label: "마케팅 정보 수신 동의", required: false, body: "" },
] as const;

const checkboxClass = "size-5 shrink-0 accent-brand";

/**
 * 약관 동의. 필수 항목은 required라서 동의하지 않고 제출하면
 * 브라우저가 제출을 막고 위에서부터 첫 번째 미동의 항목으로 이동한다.
 */
export function SignupTerms({ disabled }: { disabled?: boolean }) {
  const [agreed, setAgreed] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);
  const allAgreed =TERMS.every(({ key }) => agreed[key]);

  return (
    <fieldset className="grid gap-3 rounded-xl border border-line bg-surface p-4" disabled={disabled}>
      <legend className="sr-only">약관 동의</legend>
      <label className="flex items-center gap-3 text-[15px] font-bold text-foreground">
        <input
          type="checkbox"
          className={checkboxClass}
          checked={allAgreed}
          onChange={(event) => setAgreed(Object.fromEntries(TERMS.map(({ key }) => [key, event.target.checked])))}
        />
        전체 동의
      </label>
      <hr className="border-line" />
      <ul className="grid gap-2.5">
        {TERMS.map(({ key, label, required, body }) => (
          <li key={key} className="grid gap-2">
            <div className="flex items-center gap-3">
              <label className="flex flex-1 items-center gap-3 text-sm text-foreground">
                <input
                  type="checkbox"
                  name={`terms.${key}`}
                  className={checkboxClass}
                  required={required}
                  checked={agreed[key] ?? false}
                  onChange={(event) => setAgreed((current) => ({ ...current, [key]: event.target.checked }))}
                />
                <span>
                  <span className={required ? "text-accent-strong" : "text-muted"}>{required ? "[필수]" : "[선택]"}</span> {label}
                </span>
              </label>
              <button
                type="button"
                aria-expanded={open === key}
                aria-controls={`terms-${key}`}
                onClick={() => setOpen((current) => (current === key ? null : key))}
                className="text-xs text-muted underline underline-offset-4 hover:text-accent-strong"
              >
                {open === key ? "접기" : "보기"}
              </button>
            </div>
            {open === key && (
              <div id={`terms-${key}`} className="max-h-32 overflow-y-auto rounded-lg bg-background p-3 text-xs leading-relaxed text-muted">
                {body || "약관 내용은 준비 중입니다."}
              </div>
            )}
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

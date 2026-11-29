"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

/** 인증 화면 입력칸 모양. 포커스되면 앰버 테두리가 켜진다. */
export const authInputClass = cn(
  "h-13 w-full min-w-0 rounded-xl border border-line bg-surface px-4 text-base font-normal text-foreground outline-none transition-shadow",
  "placeholder:text-muted focus-visible:border-accent-strong focus-visible:ring-4 focus-visible:ring-accent/15",
  "read-only:bg-background read-only:text-muted disabled:bg-background disabled:text-muted",
);

/** 입력칸 옆에 붙는 보조 버튼 (인증 코드 받기, 확인 등) */
export const authSideButtonClass = cn(
  "h-13 shrink-0 whitespace-nowrap rounded-xl border border-brand px-4 text-sm font-medium text-brand transition-colors",
  "hover:bg-cream-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
  "disabled:border-line disabled:text-muted disabled:hover:bg-transparent",
);

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** 입력칸 아래 안내 문구 */
  hint?: ReactNode;
  /** 입력칸 오른쪽에 붙일 버튼 */
  side?: ReactNode;
};

/** 라벨, 입력칸, 안내 문구. 기본으로 required이며 props로 끌 수 있다. */
export function AuthField({ label, hint, side, className, ...props }: AuthFieldProps) {
  return (
    <label className="grid gap-2 text-sm font-medium text-foreground">
      {label}
      <span className="flex gap-2">
        <input className={cn(authInputClass, className)} required {...props} />
        {side}
      </span>
      {hint && <span className="text-[13px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

/** 보기 버튼이 붙은 비밀번호 입력칸 */
export function PasswordField({ label, hint, className, ...props }: Omit<AuthFieldProps, "type" | "side">) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOffIcon : EyeIcon;

  return (
    <div className="grid gap-2 text-sm font-medium text-foreground">
      <label htmlFor={props.id ?? props.name}>{label}</label>
      <div className="relative">
        <input
          id={props.id ?? props.name}
          type={visible ? "text" : "password"}
          className={cn(authInputClass, "pr-13", className)}
          required
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? "비밀번호 숨기기" : "비밀번호 보기"}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          disabled={props.disabled}
          className="absolute right-1 top-1 grid size-11 place-items-center rounded-[10px] text-muted hover:bg-cream-soft focus-visible:outline-2 focus-visible:outline-accent-strong disabled:hover:bg-transparent"
        >
          <Icon className="size-5" />
        </button>
      </div>
      {hint && <span className="text-[13px] font-normal text-muted">{hint}</span>}
    </div>
  );
}

/** 폼 제출 버튼 */
export const authSubmitClass = cn(
  "mt-2 h-13.5 w-full rounded-full bg-brand text-[17px] font-medium text-on-brand shadow-[0_6px_18px_rgb(58_45_32/0.18)] transition-colors",
  "hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
  "disabled:bg-brand/50 disabled:shadow-none",
);

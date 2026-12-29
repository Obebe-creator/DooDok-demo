"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AuthField,
  AuthHeading,
  authSideButtonClass,
  authSubmitClass,
  PasswordField,
  SignupTerms,
  SocialAuthSlots,
} from "@/components/auth";
import { ErrorNotice } from "@/components/ui";
import { ApiError, authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthProvider";

const textLink = "font-bold text-accent-strong underline-offset-4 hover:text-brand hover:underline";

type SignupStep =
  | { kind: "email" }
  | { kind: "code"; expiresAt: number; resendAt: number }
  | { kind: "details"; signupToken: string; expiresAt: number };

/** 비밀번호 확인 칸에 불일치를 표시한다. 브라우저가 제출을 막고 이 칸으로 이동하게 된다. */
export function checkPasswordMatch(form: HTMLFormElement): boolean {
  const password = form.elements.namedItem("password");
  const confirm = form.elements.namedItem("passwordConfirm");
  if (!(password instanceof HTMLInputElement) || !(confirm instanceof HTMLInputElement)) return false;
  const mismatch = confirm.value !== "" && confirm.value !== password.value;
  confirm.setCustomValidity(mismatch ? "비밀번호가 일치하지 않습니다." : "");
  return mismatch;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * 가입 전 이메일 인증 → 닉네임·비밀번호 입력.
 * 한 폼 안에서 단계가 진행될수록 칸이 이어서 나타난다. Enter는 지금 단계의 동작(코드 받기, 확인, 가입)을 실행한다.
 * social이면 소셜 로그인을 잇는 중이라, 이메일만 인증하면 바로 로그인된다.
 */
function SignupForm({ social }: { social: boolean }) {
  const router = useRouter();
  const { retryRestore } = useAuth();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<SignupStep>({ kind: "email" });
  const [now, setNow] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  // 가입 응답이 늦게 와도 이미 다른 화면으로 떠났으면 /login으로 끌고 가지 않는다.
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (step.kind === "email") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const remaining = step.kind === "email" ? 0 : Math.max(0, Math.ceil((step.expiresAt - now) / 1000));
  const resendIn = step.kind === "code" ? Math.max(0, Math.ceil((step.resendAt - now) / 1000)) : 0;
  const expired = step.kind !== "email" && remaining === 0;

  async function run(action: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause);
      if (cause instanceof ApiError) {
        if (cause.code === "INVALID_SIGNUP_TOKEN") setStep({ kind: "email" });
        if (cause.code === "EMAIL_VERIFICATION_CODE_EXPIRED" || cause.code === "EMAIL_VERIFICATION_ATTEMPTS_EXCEEDED") {
          setStep((current) => current.kind === "code" ? { ...current, expiresAt: 0 } : current);
        }
      }
    } finally {
      setPending(false);
    }
  }

  async function sendCode() {
    const address = email.trim();
    const result = await (social ? authApi.sendSocialVerificationCode(address) : authApi.sendVerificationCode(address));
    const sentAt = Date.now();
    setEmail(address);
    setNow(sentAt);
    setStep({ kind: "code", expiresAt: sentAt + result.expiresIn * 1000, resendAt: sentAt + result.resendAvailableIn * 1000 });
  }

  function restart() {
    setStep({ kind: "email" });
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (expired && step.kind === "details") return;
    const data = new FormData(event.currentTarget);
    void run(async () => {
      if (step.kind === "email") {
        await sendCode();
      } else if (step.kind === "code") {
        if (expired) return;
        const code = String(data.get("code"));
        if (social) {
          await authApi.confirmSocialVerificationCode(email, code);
          // 화면을 떠났어도 서버가 발급한 Refresh 쿠키로 로그인 상태를 동기화한다.
          if (mounted.current) router.replace("/");
          await retryRestore();
          return;
        }
        const result = await authApi.confirmVerificationCode(email, code);
        const verifiedAt = Date.now();
        setNow(verifiedAt);
        setStep({ kind: "details", signupToken: result.signupToken, expiresAt: verifiedAt + result.expiresIn * 1000 });
      } else {
        const user = await authApi.signup({
          signupToken: step.signupToken,
          nickname: String(data.get("nickname")),
          password: String(data.get("password")),
        });
        if (mounted.current) router.push(`/login?signup=done&email=${encodeURIComponent(user.email)}`);
      }
    });
  }

  const emailHint = step.kind === "details"
    ? <span className="text-brand">인증 완료 · {expired ? "인증 시간이 지났습니다. 다시 인증해 주세요." : `${clock(remaining)} 안에 가입을 마쳐 주세요.`}</span>
    : step.kind === "code" && (
      <button type="button" className="underline underline-offset-4 hover:text-accent-strong" onClick={restart}>이메일 변경</button>
    );

  const emailSide = step.kind === "email"
    ? <button className={authSideButtonClass}>{pending ? "보내는 중…" : "인증 코드 받기"}</button>
    : step.kind === "code" && (
      <button type="button" className={authSideButtonClass} onClick={() => void run(sendCode)} disabled={resendIn > 0}>
        {resendIn > 0 ? `재발송 ${resendIn}초` : "재발송"}
      </button>
    );

  return (
    <form onSubmit={submit} onInput={(event) => setPasswordMismatch(checkPasswordMatch(event.currentTarget))}>
      <fieldset className="grid gap-4.5" disabled={pending}>
        <AuthField
          label="이메일"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          readOnly={step.kind !== "email"}
          maxLength={255}
          side={emailSide}
          hint={emailHint}
        />

        {step.kind === "code" && (
          <AuthField
            key={step.resendAt}
            label="인증 코드"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6자리 숫자"
            pattern="[0-9]{6}"
            maxLength={6}
            disabled={expired}
            autoFocus
            side={<button className={authSideButtonClass} disabled={expired}>확인</button>}
            hint={expired
              ? "인증 시간이 지났습니다. 새 인증 코드를 요청해 주세요."
              : <>메일로 보낸 코드를 입력해 주세요 · <span className="font-medium text-accent-strong">{clock(remaining)}</span></>}
          />
        )}

        {step.kind === "details" && (
          <>
            <AuthField label="닉네임" name="nickname" autoComplete="nickname" placeholder="닉네임" minLength={2} maxLength={12} disabled={expired} autoFocus hint="한글, 영문, 숫자, 밑줄로 2~12자" />
            <PasswordField label="비밀번호" name="password" autoComplete="new-password" placeholder="8자 이상" minLength={8} maxLength={20} disabled={expired} hint="영문, 숫자, 특수문자를 모두 포함해 8~20자" />
            <PasswordField
              label="비밀번호 확인"
              name="passwordConfirm"
              autoComplete="new-password"
              placeholder="비밀번호를 한 번 더 입력"
              maxLength={20}
              disabled={expired}
              aria-invalid={passwordMismatch}
              hint={passwordMismatch ? <span className="text-danger">비밀번호가 일치하지 않습니다.</span> : undefined}
            />
            <SignupTerms disabled={expired} />
            {expired && <button type="button" className={`w-fit text-sm ${textLink}`} onClick={restart}>이메일 다시 인증</button>}
          </>
        )}

        <ErrorNotice error={error} />
        {!social && (
          <button className={authSubmitClass} disabled={step.kind !== "details" || expired}>
            {pending && step.kind === "details" ? "가입하는 중…" : "가입하기"}
          </button>
        )}
      </fieldset>
    </form>
  );
}

/** 회원가입 화면의 오른쪽 영역. 이미 로그인했으면 가입 폼 대신 안내를 보여 준다. */
export default function SignupPanel({ social = false }: { social?: boolean }) {
  const { state, retryRestore } = useAuth();

  if (state.status === "loading") {
    return <p role="status" className="text-sm text-muted">로그인 상태를 확인하는 중입니다.</p>;
  }

  if (state.status === "restoreError") {
    return (
      <>
        <AuthHeading title="세션을 확인하지 못했습니다" />
        <ErrorNotice error={state.error} />
        <button type="button" className={authSubmitClass} onClick={() => void retryRestore()}>다시 확인</button>
      </>
    );
  }

  if (state.status === "authenticated") {
    return (
      <>
        <AuthHeading title="이미 로그인되어 있어요" description={`${state.user.nickname}님으로 로그인한 상태입니다.`} />
        <Link href="/" className={`${authSubmitClass} grid place-items-center`}>홈으로</Link>
      </>
    );
  }

  return (
    <>
      {social ? (
        <AuthHeading title="이메일 인증" description="소셜 로그인을 마치려면 이메일을 인증해 주세요. 이미 가입한 이메일이면 그 계정에 연결돼요." />
      ) : (
        <AuthHeading title="회원가입" description="이메일 인증 후 가입할 수 있어요." />
      )}
      <SignupForm social={social} />
      <SocialAuthSlots label={social ? "소셜 로그인 다시 시작" : "간편 회원가입"} action={social ? "로그인" : "회원가입"} />
      <p className="text-sm text-muted">
        이미 계정이 있나요? <Link href="/login" className={textLink}>로그인</Link>
      </p>
    </>
  );
}

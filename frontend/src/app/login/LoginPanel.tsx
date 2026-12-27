"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthField, AuthHeading, authSubmitClass, PasswordField, SocialAuthSlots } from "@/components/auth";
import { ErrorNotice } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthProvider";

const textLink = "font-bold text-accent-strong underline-offset-4 hover:text-brand hover:underline";

type LoginFormProps = { email: string; signupComplete: boolean; socialError: "social" | "social_email_in_use" | null };

const socialErrorMessages = {
  social: "소셜 로그인에 실패했습니다. 다시 시도하거나 이메일로 로그인해 주세요.",
  // 구글이 이메일 주인을 보증하지 않는 계정(Gmail·Workspace가 아님)은 같은 이메일의 기존 계정에 연결하지 않는다.
  social_email_in_use: "이 이메일로 가입한 계정이 이미 있습니다. 이메일과 비밀번호로 로그인해 주세요.",
};

function LoginForm({ email, signupComplete, socialError }: LoginFormProps) {
  const { login } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      await login(String(data.get("email")).trim(), String(data.get("password")));
      router.replace("/");
    } catch (cause) {
      setError(cause);
      setPending(false);
    }
  }

  return (
    <>
      <AuthHeading title="로그인" description="이메일과 비밀번호를 입력해 주세요." />
      {signupComplete && (
        <p role="status" className="rounded-xl bg-cream-soft px-4 py-3 text-sm text-brand">
          가입이 완료됐습니다. 새 계정으로 로그인해 주세요.
        </p>
      )}
      {socialError && (
        <p role="alert" className="rounded-xl bg-cream-soft px-4 py-3 text-sm text-brand">
          {socialErrorMessages[socialError]}
        </p>
      )}
      <form onSubmit={submit}>
        <fieldset className="grid gap-4.5" disabled={pending}>
          <AuthField label="이메일" name="email" type="email" autoComplete="username" placeholder="you@example.com" defaultValue={email} maxLength={255} />
          <PasswordField label="비밀번호" name="password" autoComplete="current-password" placeholder="비밀번호" />
          <ErrorNotice error={error} />
          <button className={authSubmitClass}>{pending ? "로그인 중…" : "로그인"}</button>
        </fieldset>
      </form>
      <SocialAuthSlots label="간편 로그인" action="로그인" />
      <p className="text-sm text-muted">
        아직 계정이 없나요? <Link href="/signup" className={textLink}>회원가입</Link>
      </p>
    </>
  );
}

/** 로그인 화면의 오른쪽 영역. 세션 상태에 따라 확인 중, 오류, 내 계정, 로그인 폼을 보여 준다. */
export default function LoginPanel({ email, signupComplete, socialError }: LoginFormProps) {
  const { state, logout, reloadUser, retryRestore } = useAuth();
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState<unknown>(null);

  async function signOut() {
    setLogoutPending(true);
    setLogoutError(null);
    try {
      await logout();
    } catch (cause) {
      setLogoutError(cause);
    } finally {
      setLogoutPending(false);
    }
  }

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
        <AuthHeading title={`${state.user.nickname}님, 반갑습니다`} />
        {state.profile.status === "loading" && <p role="status" className="text-sm text-muted">프로필을 불러오는 중입니다.</p>}
        {state.profile.status === "ready" && <p className="break-all text-sm text-muted">{state.profile.user.email}</p>}
        {state.profile.status === "error" && (
          <p className="text-sm text-muted">
            프로필을 불러오지 못했습니다.{" "}
            <button type="button" className={textLink} onClick={() => void reloadUser().catch(() => {})}>다시 불러오기</button>
          </p>
        )}
        <ErrorNotice error={logoutError} />
        <button type="button" className={authSubmitClass} disabled={logoutPending} onClick={() => void signOut()}>
          {logoutPending ? "로그아웃 중…" : "로그아웃"}
        </button>
      </>
    );
  }

  return <LoginForm email={email} signupComplete={signupComplete} socialError={socialError} />;
}

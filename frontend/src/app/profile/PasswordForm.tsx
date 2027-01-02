"use client";

import { useState, type FormEvent } from "react";
import { AuthField, authSideButtonClass, checkPasswordMatch, PasswordField } from "@/components/auth";
import { Button, ErrorNotice } from "@/components/ui";
import { authApi, type CurrentUser } from "@/lib/api";

/** 비밀번호 변경. 소셜로만 가입해 비밀번호가 없으면 현재 비밀번호 대신 이메일 코드로 확인하고 처음 설정한다. */
export function PasswordForm({ user, onSubmit, onChanged }: { user: CurrentUser; onSubmit(): void; onChanged(): void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [mismatch, setMismatch] = useState(false);

  async function run(action: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause);
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
    const form = event.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get("password"));
    void run(async () => {
      await authApi.changePassword(user.hasPassword
        ? { currentPassword: String(data.get("currentPassword")), newPassword }
        : { code: String(data.get("code")), newPassword });
      form.reset();
      onChanged();
    });
  }

  const sendCode = () => void run(async () => {
    await authApi.sendPasswordCode();
    setCodeSent(true);
  });

  return (
    <form onSubmit={submit} onInput={(event) => setMismatch(checkPasswordMatch(event.currentTarget))}>
      <fieldset disabled={pending} className="grid gap-3.5">
        {user.hasPassword ? (
          <PasswordField label="현재 비밀번호" name="currentPassword" autoComplete="current-password" maxLength={72} />
        ) : (
          <AuthField
            label="인증 코드"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6자리 숫자"
            pattern="[0-9]{6}"
            maxLength={6}
            side={
              <button type="button" className={authSideButtonClass} onClick={sendCode}>
                {codeSent ? "코드 다시 받기" : "인증 코드 받기"}
              </button>
            }
            hint={<span role="status">{codeSent ? `${user.email}로 코드를 보냈어요. 5분 안에 입력해 주세요.` : `${user.email}로 코드를 보내 드려요.`}</span>}
          />
        )}
        <PasswordField label="새 비밀번호" name="password" autoComplete="new-password" minLength={8} maxLength={20} hint="영문, 숫자, 특수문자를 모두 포함해 8~20자" />
        <PasswordField
          label="새 비밀번호 확인"
          name="passwordConfirm"
          autoComplete="new-password"
          maxLength={20}
          aria-invalid={mismatch}
          hint={mismatch ? <span className="text-danger">비밀번호가 일치하지 않습니다.</span> : undefined}
        />
        <ErrorNotice error={error} />
        <Button type="submit" variant="outline" className="w-fit">
          {pending ? "처리 중…" : user.hasPassword ? "비밀번호 변경" : "비밀번호 설정"}
        </Button>
      </fieldset>
    </form>
  );
}

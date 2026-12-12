"use client";

import { useState, type FormEvent } from "react";
import { Badge, Button, Container, ErrorNotice, inputClass } from "@/components/ui";
import { authApi, type CurrentUser } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/cn";

const cardClass = "grid gap-6 rounded-2xl border border-line bg-surface p-6 md:p-7";

export function Profile() {
  const { state, reloadUser } = useAuth();
  if (state.status !== "authenticated") return null;
  const { profile } = state;

  return (
    <Container className="grid max-w-[720px] gap-6 py-10 md:py-12">
      <h1 className="text-[28px] font-bold md:text-[32px]">프로필</h1>
      {profile.status === "ready" ? (
        <ProfileCard user={profile.user} onSaved={reloadUser} />
      ) : profile.status === "error" ? (
        <div className="grid gap-3">
          <ErrorNotice error={profile.error} />
          <Button variant="outline" className="w-fit" onClick={() => void reloadUser().catch(() => {})}>다시 불러오기</Button>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted">프로필을 불러오는 중입니다.</p>
      )}
      <AccountSettings />
    </Container>
  );
}

function ProfileCard({ user, onSaved }: { user: CurrentUser; onSaved(): Promise<void> }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nickname = String(new FormData(event.currentTarget).get("nickname")).trim();
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      await authApi.updateMe({ nickname });
      setSaved(true);
      // 헤더의 프로필 원과 계정 메뉴도 새 닉네임을 쓰도록 다시 읽는다.
      await onSaved().catch(() => {});
    } catch (cause) {
      setError(cause);
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label="내 프로필" className={cardClass}>
      <div className="flex flex-wrap items-center gap-5">
        <span aria-hidden="true" className="grid size-18 shrink-0 place-items-center rounded-full bg-cream text-[28px] font-bold text-brand">
          {user.nickname.slice(0, 1)}
        </span>
        <div className="grid min-w-0 flex-[1_1_220px] gap-1">
          <p className="truncate text-[22px] font-bold">{user.nickname}</p>
          <p className="truncate text-sm text-muted">{user.email} · {formatDate(user.createdAt)} 가입</p>
        </div>
        <Button variant="outline" size="sm" disabled>
          사진 변경 <span className="text-[11px] font-normal">준비 중</span>
        </Button>
      </div>

      <form onSubmit={(event) => void save(event)} className="grid gap-1.5">
        <label htmlFor="nickname" className="text-[13px] font-bold">닉네임</label>
        <div className="flex gap-2">
          <input
            id="nickname"
            name="nickname"
            defaultValue={user.nickname}
            key={user.nickname}
            required
            minLength={2}
            maxLength={12}
            autoComplete="nickname"
            aria-describedby="nickname-help"
            onChange={() => setSaved(false)}
            className={cn(inputClass, "min-w-0 flex-1")}
          />
          <Button type="submit" disabled={pending}>{pending ? "저장 중…" : "저장"}</Button>
        </div>
        <p id="nickname-help" className="text-xs text-muted">2~12자의 한글, 영문, 숫자, 밑줄(_)</p>
        <p role="status" className="text-xs text-accent-strong">{saved ? "닉네임을 바꿨어요." : ""}</p>
        <ErrorNotice error={error} />
      </form>
    </section>
  );
}

/** 비밀번호 변경·회원 탈퇴는 틀만 둔다. */
function AccountSettings() {
  return (
    <section aria-labelledby="account-settings" className={cn(cardClass, "gap-5")}>
      <h2 id="account-settings" className="text-lg font-bold">계정 설정</h2>

      <fieldset disabled aria-labelledby="password-change" className="grid gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="grid gap-0.5">
            <h3 id="password-change" className="text-[15px] font-bold">비밀번호 변경</h3>
            <p className="text-[13px] text-muted">바꾸면 다른 기기에서는 다시 로그인해야 해요.</p>
          </div>
          <Badge className="shrink-0">준비 중</Badge>
        </div>
        {["현재 비밀번호", "새 비밀번호", "새 비밀번호 확인"].map((label) => (
          <label key={label} className="grid gap-1.5 text-[13px] font-bold">
            {label}
            <input type="password" className={inputClass} />
          </label>
        ))}
        <Button variant="outline" className="w-fit">비밀번호 변경</Button>
      </fieldset>

      <hr className="border-line" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <h3 className="text-[15px] font-bold">회원 탈퇴</h3>
          <p className="text-[13px] text-muted">탈퇴하면 같은 이메일로 다시 가입할 수 있어요.</p>
        </div>
        <Button variant="ghost" disabled className="text-danger">회원 탈퇴 · 준비 중</Button>
      </div>
    </section>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

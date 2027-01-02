"use client";

import { useState, type FormEvent } from "react";
import { Button, Container, ErrorNotice, inputClass } from "@/components/ui";
import { authApi, type CurrentUser } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { PasswordForm } from "./PasswordForm";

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
      <AccountSettings user={profile.status === "ready" ? profile.user : null} onPasswordSet={reloadUser} />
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

/** 회원 탈퇴는 틀만 둔다. */
function AccountSettings({ user, onPasswordSet }: { user: CurrentUser | null; onPasswordSet(): Promise<void> }) {
  const [message, setMessage] = useState("");

  function passwordChanged(first: boolean) {
    setMessage(first ? "비밀번호를 설정했어요. 이제 이메일로도 로그인할 수 있어요." : "비밀번호를 바꿨어요.");
    if (first) void onPasswordSet().catch(() => {}); // hasPassword를 다시 읽는다.
  }

  return (
    <section aria-labelledby="account-settings" className={cn(cardClass, "gap-5")}>
      <h2 id="account-settings" className="text-lg font-bold">계정 설정</h2>

      <div className="grid gap-3.5">
        <div className="grid gap-0.5">
          <h3 className="text-[15px] font-bold">{user?.hasPassword === false ? "비밀번호 설정" : "비밀번호 변경"}</h3>
          <p className="text-[13px] text-muted">
            {user?.hasPassword === false
              ? "비밀번호를 만들면 소셜 로그인 없이 이메일로도 로그인할 수 있어요. 다른 기기에서는 다시 로그인해야 해요."
              : "바꾸면 다른 기기에서는 다시 로그인해야 해요."}
          </p>
        </div>
        {user && (
          <PasswordForm
            key={String(user.hasPassword)}
            user={user}
            onSubmit={() => setMessage("")}
            onChanged={() => passwordChanged(!user.hasPassword)}
          />
        )}
        <p role="status" className="text-xs text-accent-strong">{message}</p>
      </div>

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

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ErrorNotice } from "@/components/ui";
import { useAuth, type AuthState } from "@/lib/auth/AuthProvider";

type Authenticated = Extract<AuthState, { status: "authenticated" }>;

const itemClass = "block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-cream-soft focus-visible:outline-2 focus-visible:outline-accent-strong disabled:text-muted disabled:hover:bg-transparent";

/** 헤더의 프로필 원. 누르면 계정 정보, 프로필, 내 독후감, 내 판매글, 로그아웃 메뉴가 열린다. 내 서재는 상단 메뉴에 있다. */
export function AccountMenu({ state }: { state: Authenticated }) {
  const { logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // 다른 화면으로 가면 닫는다.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      await logout();
      router.replace("/");
    } catch (cause) {
      setError(cause);
    } finally {
      setPending(false);
    }
  }

  const { user, profile } = state;

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`${user.nickname}님의 계정 메뉴`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="grid size-9 place-items-center rounded-full bg-cream text-sm font-bold text-brand hover:bg-cream-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
      >
        {user.nickname.slice(0, 1)}
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 grid w-60 gap-1 rounded-xl border border-line bg-surface p-2 text-foreground shadow-card"
        >
          <div className="grid gap-0.5 px-3 py-2">
            <p className="truncate font-bold">{user.nickname}</p>
            {profile.status === "ready" && <p className="truncate text-xs text-muted">{profile.user.email}</p>}
          </div>
          <hr className="border-line" />
          <Link href="/profile" className={itemClass}>프로필</Link>
          <Link href="/reviews/mine" className={itemClass}>내 독후감</Link>
          {/* shortcut: 내 판매글 화면이 아직 없어 막아 둔다. 화면을 만들면 링크로 바꾼다. */}
          <button type="button" className={itemClass} disabled>
            내 판매글 <span className="text-xs">준비 중</span>
          </button>
          <hr className="border-line" />
          <button type="button" className={itemClass} disabled={pending} onClick={() => void signOut()}>
            {pending ? "로그아웃 중…" : "로그아웃"}
          </button>
          <ErrorNotice error={error} />
        </div>
      )}
    </div>
  );
}

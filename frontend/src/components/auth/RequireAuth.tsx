"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button, Container, ErrorNotice } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthProvider";

/**
 * 로그인한 회원에게만 children을 보여 준다. 로그인하지 않았으면 /login으로 보낸다.
 * 세션 복원이 실패하면 다시 확인 버튼을, 확인 중이면 안내 문구를 보여 준다. top은 그동안 위에 둘 머리글이다.
 */
export function RequireAuth({ children, top }: { children: ReactNode; top?: ReactNode }) {
  const { state, retryRestore } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "unauthenticated") router.replace("/login");
  }, [state.status, router]);

  if (state.status === "authenticated") return children;

  return (
    <>
      {top}
      <Container className="grid max-w-md gap-4 py-16">
        {state.status === "restoreError" ? (
          <>
            <ErrorNotice error={state.error} />
            <Button size="lg" onClick={() => void retryRestore()}>다시 확인</Button>
          </>
        ) : (
          <p role="status" className="text-sm text-muted">로그인 상태를 확인하는 중입니다.</p>
        )}
      </Container>
    </>
  );
}

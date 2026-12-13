"use client";

import { useEffect, useState } from "react";
import { reviewApi, type Review } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthProvider";

export type ReviewLoad = { status: "loading" } | { status: "ready"; review: Review } | { status: "error"; error: unknown };

/** 로그인 확인이 끝난 뒤 불러와야 isMine과 내 비공개 글이 맞게 온다. */
export function useReview(id: number) {
  const { state: auth } = useAuth();
  const [load, setLoad] = useState<ReviewLoad>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const signedIn = auth.status === "authenticated";

  useEffect(() => {
    // 복원 실패를 비로그인으로 보고 조회하면 내 비공개 글이 404로 보인다.
    if (auth.status === "loading" || auth.status === "restoreError") return;
    let current = true;
    setLoad({ status: "loading" });
    reviewApi.get(id, signedIn).then(
      (review) => current && setLoad({ status: "ready", review }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [id, auth.status, signedIn, attempt]);

  return { load, retry: () => setAttempt((n) => n + 1) };
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { Button, Container, ErrorNotice } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthProvider";
import { ListingForm } from "./ListingForm";

/** 로그인한 회원에게만 등록 폼을 보여 준다. 로그인하지 않았으면 /login으로 보낸다. */
export function NewListing() {
  const { state, retryRestore } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "unauthenticated") router.replace("/login");
  }, [state.status, router]);

  if (state.status === "authenticated") return <ListingForm />;

  return (
    <>
      <PageTopBar title="책 판매하기" onBack={() => router.back()} />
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { RequireAuth } from "@/components/auth";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { Button, buttonClass, Container, ErrorNotice } from "@/components/ui";
import { ApiError, listingApi, type ListingDetailResponse } from "@/lib/api";
import { ListingForm } from "../../new/ListingForm";

type Load = { status: "loading" } | { status: "ready"; listing: ListingDetailResponse } | { status: "error"; error: unknown };

/** 판매글 수정. 판매자의 판매 중인 글만 고칠 수 있다. (서버도 403·409) */
export function EditListing({ id }: { id: number }) {
  return (
    <RequireAuth top={<TopBar />}>
      <EditLoaded id={id} />
    </RequireAuth>
  );
}

function EditLoaded({ id }: { id: number }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    listingApi.get(id, true).then(
      (listing) => current && setLoad({ status: "ready", listing }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [id, attempt]);

  if (load.status === "loading") {
    return (
      <>
        <TopBar />
        <Container className="py-16"><p role="status" className="text-sm text-muted">판매글을 불러오는 중입니다.</p></Container>
      </>
    );
  }

  if (load.status === "error") {
    const missing = load.error instanceof ApiError && load.error.status === 404;
    return (
      <Notice title={missing ? "판매글을 찾을 수 없어요" : undefined} back="/listings/mine">
        {!missing && (
          <>
            <ErrorNotice error={load.error} />
            <Button size="lg" onClick={() => setAttempt((n) => n + 1)}>다시 불러오기</Button>
          </>
        )}
      </Notice>
    );
  }

  const { listing } = load;
  // 남의 글은 없는 것처럼 보인다. (상세 화면과 같다)
  if (!listing.isMine) return <Notice title="판매글을 찾을 수 없어요" back="/listings/mine" />;
  if (listing.status !== "ON_SALE") {
    return (
      <Notice title="판매 중인 글만 고칠 수 있어요" back={`/listings/${listing.id}`}>
        <p className="text-muted">
          {listing.status === "HIDDEN" ? "숨긴 글은 다시 보이게 한 뒤 고쳐 주세요." : "예약 중이거나 판매가 끝난 글은 고칠 수 없어요."}
        </p>
      </Notice>
    );
  }
  return <ListingForm listing={listing} />;
}

/** 모바일에서는 사이트 헤더가 숨으므로(nav.ts isFocusedPath) 폼이 아닌 화면도 상단 바를 단다. */
function TopBar() {
  const router = useRouter();
  return <PageTopBar title="판매글 수정" onBack={() => router.back()} />;
}

function Notice({ title, back, children }: { title?: string; back: string; children?: ReactNode }) {
  return (
    <>
      <TopBar />
      <Container className="grid max-w-md gap-4 py-16">
        {title && <h1 className="text-2xl font-bold">{title}</h1>}
        {children}
        <Link href={back} className={buttonClass({ variant: "outline", size: "lg" })}>돌아가기</Link>
      </Container>
    </>
  );
}

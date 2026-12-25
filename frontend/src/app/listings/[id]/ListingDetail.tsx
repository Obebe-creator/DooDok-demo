"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Cover } from "@/components/listing/Cover";
import { discountRate, won } from "@/components/listing/price";
import { Badge, Button, buttonClass, ConditionBadge, ConfirmDialog, Container, ErrorNotice } from "@/components/ui";
import { ApiError, listingApi } from "@/lib/api";
import type { ListingDetailResponse } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { listingStatusLabels } from "@/components/listing/status";
import { tradeLines } from "./tradeInfo";

type Load = { status: "loading" } | { status: "ready"; listing: ListingDetailResponse } | { status: "error"; error: unknown };

/** 판매글 상세. 로그인 확인이 끝난 뒤 불러와야 isMine이 맞게 온다. */
export function ListingDetail({ id }: { id: number }) {
  const { state: auth, retryRestore } = useAuth();
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const signedIn = auth.status === "authenticated";

  useEffect(() => {
    // 복원 실패를 비로그인으로 보고 조회하면 내 숨긴 글이 404로 보인다.
    if (auth.status === "loading" || auth.status === "restoreError") return;
    let current = true;
    setLoad({ status: "loading" });
    listingApi.get(id, signedIn).then(
      (listing) => current && setLoad({ status: "ready", listing }),
      (error) => current && setLoad({ status: "error", error }),
    );
    return () => {
      current = false;
    };
  }, [id, auth.status, signedIn, attempt]);

  if (auth.status === "restoreError") {
    return (
      <Container className="grid max-w-md gap-4 py-16">
        <ErrorNotice error={auth.error} />
        <Button size="lg" onClick={() => void retryRestore()}>다시 확인</Button>
      </Container>
    );
  }

  if (load.status === "loading") {
    return <Container className="py-16"><p role="status" className="text-sm text-muted">판매글을 불러오는 중입니다.</p></Container>;
  }

  if (load.status === "error") {
    const missing = load.error instanceof ApiError && load.error.status === 404;
    return (
      <Container className="grid max-w-md gap-4 py-16">
        {missing ? (
          <>
            <h1 className="text-2xl font-bold">판매글을 찾을 수 없어요</h1>
            <p className="text-muted">삭제되었거나 판매자가 숨긴 판매글이에요.</p>
          </>
        ) : (
          <>
            <ErrorNotice error={load.error} />
            <Button size="lg" onClick={() => setAttempt((n) => n + 1)}>다시 불러오기</Button>
          </>
        )}
        <Link href="/" className={buttonClass({ variant: "outline", size: "lg" })}>홈으로</Link>
      </Container>
    );
  }

  const { listing } = load;
  const { book } = listing;
  const discount = discountRate(listing.price, book.listPrice);
  const canToggle = listing.status === "ON_SALE" || listing.status === "HIDDEN";

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (error) {
      setActionError(error);
    } finally {
      setBusy(false);
    }
  }

  const toggleVisibility = () =>
    run(async () => {
      const next = await listingApi.changeVisibility(listing.id, listing.status === "ON_SALE");
      setLoad({ status: "ready", listing: next });
    });

  const remove = () => {
    setConfirmDelete(false);
    void run(async () => {
      await listingApi.remove(listing.id);
      router.replace("/listings/mine");
    });
  };

  return (
    <Container className="grid gap-10 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-14 md:py-14">
      {/* shortcut: 사진 올리기(S3)가 아직 없어 첫 사진만 보여 준다. 업로드가 생기면 여러 장 넘겨 보기를 만든다. */}
      <div className="grid aspect-square place-items-center self-start bg-cream-soft">
        {listing.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.images[0].url} alt={`${listing.title} 사진`} className="size-full object-cover" />
        ) : (
          <Cover title={book.title} author={book.author} imageUrl={book.coverImageUrl} className="aspect-[2/3] w-[55%]" />
        )}
      </div>

      <div className="grid content-start gap-6">
        <div className="grid gap-3">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {listing.status !== "ON_SALE" && <Badge tone="brand">{listingStatusLabels[listing.status]}</Badge>}
            <ConditionBadge grade={listing.conditionGrade} />
            {new Date(listing.createdAt).toLocaleDateString("ko-KR")}
          </p>
          <h1 className="break-words text-3xl font-bold">{listing.title}</h1>
          <p className="text-muted">
            {book.title}
            {book.author && ` · ${book.author}`}
          </p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            {discount !== null && <span className="text-xl font-bold text-accent-strong">{discount}%</span>}
            <span className="text-2xl font-bold">{won(listing.price)}</span>
            {discount !== null && book.listPrice !== null && <s className="text-sm text-muted">정가 {won(book.listPrice)}</s>}
          </p>
        </div>

        <dl className="grid grid-cols-[5rem_1fr] gap-x-4 gap-y-2 border-y border-line py-4 text-[15px]">
          {tradeLines(listing).map(({ label, value }) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
          <dt className="text-muted">판매자</dt>
          <dd>{listing.seller.nickname}</dd>
        </dl>

        {listing.description && <p className="whitespace-pre-wrap break-words leading-relaxed">{listing.description}</p>}

        <ErrorNotice error={actionError} />

        {listing.isMine ? (
          <div className="flex flex-wrap gap-3">
            {listing.status === "ON_SALE" && (
              <Link href={`/listings/${listing.id}/edit`} className={buttonClass({ size: "lg" })}>수정</Link>
            )}
            {canToggle && (
              <Button variant="outline" size="lg" disabled={busy} onClick={() => void toggleVisibility()}>
                {listing.status === "HIDDEN" ? "다시 보이기" : "숨기기"}
              </Button>
            )}
            {listing.status !== "RESERVED" && (
              <Button variant="ghost" size="lg" disabled={busy} onClick={() => setConfirmDelete(true)}>삭제</Button>
            )}
          </div>
        ) : (
          <div className="grid gap-2">
            <Button size="lg" disabled>채팅으로 문의하기</Button>
            <p className="text-[13px] text-muted">채팅은 준비 중이에요.</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="판매글을 삭제할까요?"
        description="삭제한 판매글은 되돌릴 수 없어요."
        cancelLabel="취소"
        confirmLabel="삭제"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </Container>
  );
}

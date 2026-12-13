"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Cover } from "@/components/listing/Cover";
import { Badge, Button, buttonClass, ConfirmDialog, Container, ErrorNotice } from "@/components/ui";
import { reviewApi } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthProvider";
import { ReviewLoadState } from "./ReviewLoadState";
import { useReview } from "./useReview";
import { today } from "../reviewValues";

const dateLabel = (date: string) => date.replaceAll("-", ".");

/** 독후감 상세. 남의 스포일러 글은 누르기 전까지 본문을 가린다. */
export function ReviewDetail({ id }: { id: number }) {
  const { state: auth, retryRestore } = useAuth();
  const router = useRouter();
  const { load, retry } = useReview(id);
  const [revealed, setRevealed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  if (auth.status === "restoreError") {
    return (
      <Container className="grid max-w-md gap-4 py-16">
        <ErrorNotice error={auth.error} />
        <Button size="lg" onClick={() => void retryRestore()}>다시 확인</Button>
      </Container>
    );
  }
  if (load.status !== "ready") return <ReviewLoadState load={load} retry={retry} />;

  const { review } = load;
  const { book } = review;
  const hidden = review.hasSpoiler && !review.isMine && !revealed;

  async function remove() {
    setConfirmDelete(false);
    setBusy(true);
    setActionError(null);
    try {
      await reviewApi.remove(review.id);
      router.replace("/library");
    } catch (error) {
      setActionError(error);
      setBusy(false);
    }
  }

  return (
    <Container className="grid max-w-3xl gap-6 py-8 md:py-12">
      <article className="grid gap-6 rounded-2xl border border-line bg-surface p-5 md:p-7">
        <div className="flex gap-5">
          <Cover title={book.title} author={book.author} imageUrl={book.coverImageUrl} className="aspect-[2/3] w-22 shrink-0 p-2 text-[11px]" />
          <div className="grid min-w-0 content-start gap-1.5">
            <h1 className="break-words text-2xl font-bold">{book.title}</h1>
            {book.author && <p className="text-sm text-muted">{book.author}</p>}
            <p className="text-lg tracking-widest">
              <span aria-hidden="true">
                <span className="text-accent">{"★".repeat(review.rating)}</span>
                <span className="text-line">{"★".repeat(5 - review.rating)}</span>
              </span>
              <span className="sr-only">별점 {review.rating}점</span>
            </p>
            {/* shortcut: 책 상세(/books/{id})가 아직 없어 제목 검색으로 매물을 보여 준다. 책 상세를 만들면 그리로 바꾼다. */}
            <Link href={`/listings?query=${encodeURIComponent(book.title)}`} className="text-sm font-medium text-accent-strong underline underline-offset-4">
              이 책 매물 보기
            </Link>
          </div>
        </div>

        <p className="flex flex-wrap items-center gap-2 border-t border-line pt-5 text-sm text-muted">
          <b className="font-medium text-foreground">{review.writer.nickname}</b>
          <span>· {review.readDate ? `${dateLabel(review.readDate)} 읽음` : dateLabel(today(new Date(review.createdAt)))}</span>
          {review.visibility === "PRIVATE" && <Badge tone="brand">비공개</Badge>}
          {review.hasSpoiler && <Badge>스포일러</Badge>}
        </p>

        {hidden ? (
          <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-line px-4 py-9 text-center">
            <p className="font-medium">결말이나 줄거리가 담긴 글이에요</p>
            <Button variant="outline" onClick={() => setRevealed(true)}>본문 보기</Button>
          </div>
        ) : (
          <p className="whitespace-pre-wrap break-words text-base leading-[1.9]">{review.content}</p>
        )}

        <ErrorNotice error={actionError} />

        {review.isMine && (
          <div className="flex justify-end gap-1 border-t border-line pt-4">
            <Link href={`/reviews/${review.id}/edit`} className={buttonClass({ variant: "ghost" })}>수정</Link>
            <Button variant="ghost" className="text-danger" disabled={busy} onClick={() => setConfirmDelete(true)}>삭제</Button>
          </div>
        )}
      </article>

      <ConfirmDialog
        open={confirmDelete}
        title="독후감을 삭제할까요?"
        description="삭제한 독후감은 되돌릴 수 없어요. 내 서재의 읽은 책은 그대로 남아요."
        cancelLabel="취소"
        confirmLabel="삭제"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void remove()}
      />
    </Container>
  );
}

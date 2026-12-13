import Link from "next/link";
import { Button, buttonClass, Container, ErrorNotice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import type { ReviewLoad } from "./useReview";

/** 불러오는 중·없음·실패 화면 */
export function ReviewLoadState({ load, retry }: { load: Exclude<ReviewLoad, { status: "ready" }>; retry: () => void }) {
  if (load.status === "loading") {
    return <Container className="py-16"><p role="status" className="text-sm text-muted">독후감을 불러오는 중입니다.</p></Container>;
  }
  const missing = load.error instanceof ApiError && load.error.status === 404;
  return (
    <Container className="grid max-w-md gap-4 py-16">
      {missing ? (
        <>
          <h1 className="text-2xl font-bold">독후감을 찾을 수 없어요</h1>
          <p className="text-muted">삭제되었거나 비공개로 바뀐 글이에요.</p>
        </>
      ) : (
        <>
          <ErrorNotice error={load.error} />
          <Button size="lg" onClick={retry}>다시 불러오기</Button>
        </>
      )}
      <Link href="/" className={buttonClass({ variant: "outline", size: "lg" })}>홈으로</Link>
    </Container>
  );
}

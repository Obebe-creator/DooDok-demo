"use client";

import { RequireAuth } from "@/components/auth";
import { Container } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { ReviewForm } from "../../ReviewForm";
import { ReviewLoadState } from "../ReviewLoadState";
import { useReview } from "../useReview";

export function EditReview({ id }: { id: number }) {
  return (
    <RequireAuth>
      <EditLoaded id={id} />
    </RequireAuth>
  );
}

function EditLoaded({ id }: { id: number }) {
  const { load, retry } = useReview(id);
  if (load.status !== "ready") return <ReviewLoadState load={load} retry={retry} />;
  // 남의 글은 수정 화면을 열지 않는다. (서버도 403)
  if (!load.review.isMine) return <ReviewLoadState load={{ status: "error", error: new ApiError(404, "REVIEW_NOT_FOUND", "") }} retry={retry} />;
  return (
    <Container className="grid max-w-3xl gap-6 py-8 md:py-12">
      <h1 className="text-3xl font-bold">독후감 수정</h1>
      <ReviewForm review={load.review} />
    </Container>
  );
}

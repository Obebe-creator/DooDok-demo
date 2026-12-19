import type { Metadata } from "next";
import { Suspense } from "react";
import { ReviewHome } from "./ReviewHome";

export const metadata: Metadata = { title: "독후감 · DooDok" };

export default function ReviewsPage() {
  // ReviewHome은 주소창 쿼리(useSearchParams)를 읽어서 Suspense 안에 둔다.
  return (
    <Suspense>
      <ReviewHome />
    </Suspense>
  );
}

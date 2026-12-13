import type { Metadata } from "next";
import { Suspense } from "react";
import { Browse } from "./Browse";

export const metadata: Metadata = { title: "중고거래 · DooDok" };

export default function ListingsPage() {
  // Browse는 주소창 쿼리(useSearchParams)를 읽어서 Suspense 안에 둔다.
  return (
    <Suspense>
      <Browse />
    </Suspense>
  );
}

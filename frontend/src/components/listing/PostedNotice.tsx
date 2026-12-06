"use client";

import { useSearchParams } from "next/navigation";
import { Container } from "@/components/ui";

/**
 * 판매글 등록 후 홈(/?posted=1)에서 보여 주는 안내.
 * shortcut: 판매글 상세 화면이 없어 홈으로 보낼 때만 쓴다. 상세 화면을 만들면 이 컴포넌트와 쿼리를 지운다.
 */
export function PostedNotice() {
  if (useSearchParams().get("posted") !== "1") return null;
  return (
    <div role="status" className="bg-cream-soft text-brand">
      <Container className="py-3 text-sm font-medium">판매글을 올렸어요. 판매글 상세 화면은 준비 중이에요.</Container>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { RequireAuth } from "@/components/auth";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { ListingForm } from "./ListingForm";

/** 로그인한 회원에게만 등록 폼을 보여 준다. */
export function NewListing() {
  const router = useRouter();
  return (
    <RequireAuth top={<PageTopBar title="책 판매하기" onBack={() => router.back()} />}>
      <ListingForm />
    </RequireAuth>
  );
}

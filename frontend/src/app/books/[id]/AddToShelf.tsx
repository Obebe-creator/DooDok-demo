"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass, ErrorNotice } from "@/components/ui";
import { ApiError, bookshelfApi } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthProvider";

type State = { status: "idle" | "pending" | "added" | "exists" } | { status: "error"; error: unknown };

/** 책 상세의 "서재에 담기". 읽고 싶은 책으로 담는다. 로그인 전이면 로그인 화면으로 보낸다. */
export function AddToShelf({ bookId }: { bookId: number }) {
  const { state: auth } = useAuth();
  const [state, setState] = useState<State>({ status: "idle" });

  if (auth.status !== "authenticated") {
    return <Link href="/login" className={buttonClass({ variant: "outline", size: "lg" })}>+ 서재에 담기</Link>;
  }
  if (state.status === "added" || state.status === "exists") {
    return (
      <p role="status" className="flex h-11 items-center gap-2 text-sm">
        {state.status === "added" ? "읽고 싶은 책에 담았어요." : "이미 서재에 있는 책이에요."}
        <Link href="/library" className="font-bold text-accent-strong underline-offset-4 hover:underline">내 서재</Link>
      </p>
    );
  }

  async function add() {
    setState({ status: "pending" });
    try {
      await bookshelfApi.add({ bookId, status: "WANT_TO_READ" });
      setState({ status: "added" });
    } catch (error) {
      setState(error instanceof ApiError && error.code === "BOOKSHELF_ITEM_EXISTS" ? { status: "exists" } : { status: "error", error });
    }
  }

  return (
    <>
      <Button variant="outline" size="lg" disabled={state.status === "pending"} onClick={() => void add()}>
        {state.status === "pending" ? "담는 중…" : "+ 서재에 담기"}
      </Button>
      {state.status === "error" && <div className="basis-full"><ErrorNotice error={state.error} /></div>}
    </>
  );
}

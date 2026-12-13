"use client";

import { RequireAuth } from "@/components/auth";
import { Container } from "@/components/ui";
import { ReviewForm } from "../ReviewForm";

export function NewReview() {
  return (
    <RequireAuth>
      <Container className="grid max-w-3xl gap-6 py-8 md:py-12">
        <h1 className="text-3xl font-bold">독후감 쓰기</h1>
        <ReviewForm />
      </Container>
    </RequireAuth>
  );
}

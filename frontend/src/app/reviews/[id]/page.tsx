import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewDetail } from "./ReviewDetail";

export const metadata: Metadata = { title: "독후감 · DooDok" };

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  return <ReviewDetail id={Number(id)} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditReview } from "./EditReview";

export const metadata: Metadata = { title: "독후감 수정 · DooDok" };

export default async function EditReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  return <EditReview id={Number(id)} />;
}

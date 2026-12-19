import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookDetail } from "./BookDetail";

export const metadata: Metadata = { title: "책 · DooDok" };

export default async function BookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  return <BookDetail id={Number(id)} />;
}

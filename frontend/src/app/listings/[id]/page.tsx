import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingDetail } from "./ListingDetail";

export const metadata: Metadata = { title: "판매글 · DooDok" };

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  return <ListingDetail id={Number(id)} />;
}

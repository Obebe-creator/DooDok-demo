import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditListing } from "./EditListing";

export const metadata: Metadata = { title: "판매글 수정 · DooDok" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  return <EditListing id={Number(id)} />;
}

import type { Metadata } from "next";
import { NewListing } from "./NewListing";

export const metadata: Metadata = { title: "책 판매하기 · DooDok" };

export default function NewListingPage() {
  return <NewListing />;
}

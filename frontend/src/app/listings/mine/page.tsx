import type { Metadata } from "next";
import { MyListings } from "./MyListings";

export const metadata: Metadata = { title: "내 판매글 · DooDok" };

export default function MyListingsPage() {
  return <MyListings />;
}

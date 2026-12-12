import type { Metadata } from "next";
import { LibraryGate } from "./LibraryGate";

export const metadata: Metadata = { title: "내 서재 · DooDok" };

export default function LibraryPage() {
  return <LibraryGate />;
}

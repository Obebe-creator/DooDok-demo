import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth";
import { Library } from "./Library";

export const metadata: Metadata = { title: "내 서재 · DooDok" };

export default function LibraryPage() {
  return (
    <RequireAuth>
      <Library />
    </RequireAuth>
  );
}

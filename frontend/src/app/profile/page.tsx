import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth";
import { Profile } from "./Profile";

export const metadata: Metadata = { title: "프로필 · DooDok" };

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Profile />
    </RequireAuth>
  );
}

import type { Metadata } from "next";
import { ProfileGate } from "./ProfileGate";

export const metadata: Metadata = { title: "프로필 · DooDok" };

export default function ProfilePage() {
  return <ProfileGate />;
}

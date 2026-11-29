import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth";
import SignupPanel from "./SignupPanel";

export const metadata: Metadata = { title: "회원가입 · DooDok" };

const duck = { src: "/images/ducks/duck-cheer.png", width: 640, height: 463 };

export default function SignupPage() {
  return (
    <AuthLayout duck={duck}>
      <SignupPanel />
    </AuthLayout>
  );
}

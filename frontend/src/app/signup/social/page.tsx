import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth";
import SignupPanel from "../SignupPanel";

export const metadata: Metadata = { title: "이메일 인증 · DooDok" };

const duck = { src: "/images/ducks/duck-cheer.png", width: 640, height: 463 };

/** 소셜 계정에서 쓸 이메일을 받지 못하면 백엔드 콜백이 이 화면으로 보낸다. 이메일을 인증하면 로그인된다. */
export default function SocialSignupPage() {
  return (
    <AuthLayout duck={duck}>
      <SignupPanel social />
    </AuthLayout>
  );
}

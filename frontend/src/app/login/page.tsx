import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth";
import LoginPanel from "./LoginPanel";

export const metadata: Metadata = { title: "로그인 · DooDok" };

const duck = { src: "/images/ducks/duck-wave.png", width: 640, height: 476 };

type SearchParams = Promise<{ email?: string | string[]; signup?: string | string[]; error?: string | string[] }>;

/** 회원가입을 마치면 /login?signup=done&email=..., 소셜 로그인에 실패하면 /login?error=social(또는 social_email_in_use) 로 이동한다. */
export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { email, signup, error } = await searchParams;
  return (
    <AuthLayout duck={duck}>
      <LoginPanel email={typeof email === "string" ? email : ""} signupComplete={signup === "done"} socialError={error === "social" || error === "social_email_in_use" ? error : null} />
    </AuthLayout>
  );
}

import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth";
import LoginPanel from "./LoginPanel";

export const metadata: Metadata = { title: "로그인 · DooDok" };

const duck = { src: "/images/ducks/duck-wave.png", width: 720, height: 535 };

type SearchParams = Promise<{ email?: string | string[]; signup?: string | string[] }>;

/** 회원가입을 마치면 /login?signup=done&email=... 로 이동한다. */
export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { email, signup } = await searchParams;
  return (
    <AuthLayout duck={duck}>
      <LoginPanel email={typeof email === "string" ? email : ""} signupComplete={signup === "done"} />
    </AuthLayout>
  );
}

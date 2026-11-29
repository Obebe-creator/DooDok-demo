import type { Metadata } from "next";
import { Container } from "@/components/ui";
import AuthPanel from "./AuthPanel";

export const metadata: Metadata = { title: "로그인 · DooDok" };

export default function LoginPage() {
  return (
    <main>
      <Container className="grid justify-items-center py-14 md:py-24">
        <div className="w-full max-w-[25rem]">
          <AuthPanel />
        </div>
      </Container>
    </main>
  );
}

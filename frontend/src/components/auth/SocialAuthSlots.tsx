"use client";

import Image from "next/image";
import { apiBaseUrl } from "@/lib/api/config";

type Action = "로그인" | "회원가입";

/**
 * 로고 모양·색과 버튼 색은 각 브랜드 가이드라인을 따른다. 임의로 바꾸지 않는다.
 * - https://developers.google.com/identity/branding-guidelines (Light)
 * - https://developers.kakao.com/docs/ko/kakaologin/design-guide (문구는 "카카오 로그인"과 "로그인"만 쓸 수 있다)
 * 애플은 iOS 앱을 낼 때 붙인다.
 */
const providers = [
  {
    path: "/api/auth/oauth/google",
    logo: "/images/social/google-logo.svg",
    logoSize: 20,
    label: (action: Action) => `Google 계정으로 ${action === "로그인" ? "로그인" : "가입"}`,
    className: "border border-[#747775] bg-white text-[#1f1f1f]",
  },
  {
    path: "/api/auth/oauth/kakao",
    logo: "/images/social/kakao-symbol.svg",
    logoSize: 16,
    label: () => "카카오 로그인",
    className: "bg-[#fee500] text-black/85",
  },
];

/**
 * 소셜 로그인·회원가입 버튼.
 * API 서버로 바로 이동해(전체 페이지 이동) 제공자 로그인 화면을 거쳐 홈으로 돌아온다.
 */
export function SocialAuthSlots({ label, action }: { label: string; action: Action }) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3 text-[13px] text-muted">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        {label}
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>
      <ul className="grid gap-2.5">
        {providers.map((provider) => (
          <li key={provider.path}>
            <button
              type="button"
              // 주소는 누를 때 읽는다. 빌드 때 미리 그리는 화면에는 NEXT_PUBLIC_API_BASE_URL이 없을 수 있다.
              onClick={() => window.location.assign(`${apiBaseUrl()}${provider.path}`)}
              // 카카오 가이드: 모서리 12px, OS 기본 서체, 글자 높이는 버튼 높이의 1/3 이하
              className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-xl font-[system-ui] text-[15px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${provider.className}`}
            >
              <Image src={provider.logo} alt="" width={provider.logoSize} height={provider.logoSize} />
              {provider.label(action)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

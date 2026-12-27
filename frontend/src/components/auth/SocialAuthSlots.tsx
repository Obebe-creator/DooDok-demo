"use client";

import Image from "next/image";
import { apiBaseUrl } from "@/lib/api/config";

/** path가 있는 제공자만 연결돼 있다. 애플은 iOS 앱을 낼 때 붙인다. */
const providers = [
  // 구글 공식 버튼(Light, 글자 없음, 원형). 브랜드 가이드라인상 파일을 고치거나 크기 비율을 바꾸지 않는다.
  // https://developers.google.com/identity/branding-guidelines
  { name: "Google", path: "/api/auth/oauth/google", image: "/images/social/google-signin-light.svg", width: 40, height: 40 },
  // 카카오 공식 버튼(축약형). 심볼·색상·글자를 고치거나 비율을 바꾸지 않는다.
  // https://developers.kakao.com/docs/ko/kakaologin/design-guide
  { name: "카카오", path: "/api/auth/oauth/kakao", image: "/images/social/kakao-login-short-ko.svg", width: 97, height: 40 },
  { name: "Apple" },
] as const satisfies readonly { name: string; path?: string; image?: string; width?: number; height?: number }[];

/**
 * 소셜 로그인·회원가입 버튼.
 * 공식 버튼 이미지는 높이 40px이고, 누르는 영역은 그보다 넓은 52px 이상으로 둔다. 아직 연결하지 않은 제공자는 점선 원으로 비활성화한다.
 * 연결된 제공자는 API 서버로 바로 이동해(전체 페이지 이동) 제공자 로그인 화면을 거쳐 홈으로 돌아온다.
 */
export function SocialAuthSlots({ label, action }: { label: string; action: "로그인" | "회원가입" }) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3 text-[13px] text-muted">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        {label}
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>
      <ul className="flex justify-center gap-2">
        {providers.map((provider) => (
          <li key={provider.name}>
            {"path" in provider ? (
              <button
                type="button"
                // 주소는 누를 때 읽는다. 빌드 때 미리 그리는 화면에는 NEXT_PUBLIC_API_BASE_URL이 없을 수 있다.
                onClick={() => window.location.assign(`${apiBaseUrl()}${provider.path}`)}
                aria-label={`${provider.name}로 ${action}`}
                title={`${provider.name}로 ${action}`}
                className="grid h-13 min-w-13 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-brand"
              >
                <Image src={provider.image} alt="" width={provider.width} height={provider.height} />
              </button>
            ) : (
              <span className="grid size-13 place-items-center">
                <button
                  type="button"
                  disabled
                  aria-label={`${provider.name}로 ${action} (준비 중)`}
                  title={`${provider.name} (준비 중)`}
                  className="size-10 rounded-full border-[1.5px] border-dashed border-[#b9a284] bg-surface"
                />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

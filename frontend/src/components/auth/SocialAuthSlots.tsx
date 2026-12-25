"use client";

import { apiBaseUrl } from "@/lib/api/config";

/** href가 있는 제공자만 연결돼 있다. 카카오는 다음 단계, 애플은 iOS 앱을 낼 때 붙인다. */
const providers = [
  { name: "Google", path: "/api/auth/oauth/google", mark: "G" },
  { name: "카카오" },
  { name: "Apple" },
] as const satisfies readonly { name: string; path?: string; mark?: string }[];

const slotClass = "grid size-13 place-items-center rounded-full border-[1.5px] bg-surface";

/**
 * 소셜 로그인·회원가입 버튼.
 * 각 회사의 공식 로고 이미지를 받기 전까지 원 안의 글자로 대신한다. 아직 연결하지 않은 제공자는 점선 원으로 비활성화한다.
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
      <ul className="flex justify-center gap-4">
        {providers.map((provider) => (
          <li key={provider.name}>
            {"path" in provider ? (
              <button
                type="button"
                // 주소는 누를 때 읽는다. 빌드 때 미리 그리는 화면에는 NEXT_PUBLIC_API_BASE_URL이 없을 수 있다.
                onClick={() => window.location.assign(`${apiBaseUrl()}${provider.path}`)}
                aria-label={`${provider.name}로 ${action}`}
                title={provider.name}
                className={`${slotClass} border-line font-bold text-brand hover:border-brand`}
              >
                <span aria-hidden="true">{provider.mark}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                aria-label={`${provider.name}로 ${action} (준비 중)`}
                title={`${provider.name} (준비 중)`}
                className={`${slotClass} border-dashed border-[#b9a284]`}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const providers = ["Google", "카카오", "Apple"] as const;

/**
 * 소셜 로그인·회원가입 버튼 자리.
 * 각 회사의 공식 로고 이미지를 받기 전까지 점선 원으로 자리만 잡아 두고, 버튼은 비활성화한다.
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
          <li key={provider}>
            <button
              type="button"
              disabled
              aria-label={`${provider}로 ${action} (준비 중)`}
              title={`${provider} (준비 중)`}
              className="size-13 rounded-full border-[1.5px] border-dashed border-[#b9a284] bg-surface"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

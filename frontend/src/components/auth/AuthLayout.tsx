import Image from "next/image";
import type { ReactNode } from "react";

export interface AuthDuck {
  src: string;
  width: number;
  height: number;
}

// 모바일·데스크톱 이미지가 같은 sizes를 써야 preload 주소가 같아져 한 번만 받는다.
const duckSizes = "(min-width: 768px) 260px, 128px";

const slogan = (
  <>
    읽은 책은 다음 독자에게,
    <br />
    감상은 책과 함께.
  </>
);

/**
 * 로그인·회원가입 화면의 틀.
 * 데스크톱은 왼쪽 브라운 패널 + 오른쪽 폼, 모바일은 위쪽 브라운 띠 + 아래 폼이다.
 * 마스코트는 꾸밈이라 대체 텍스트를 비운다.
 */
export function AuthLayout({ duck, children }: { duck: AuthDuck; children: ReactNode }) {
  return (
    <main className="flex min-h-[calc(100svh-5rem)] flex-col bg-background md:flex-row">
      {/* 모바일: 위쪽 띠 */}
      <section className="flex flex-col gap-5 bg-brand px-7 pb-7 pt-9 md:hidden">
        <p className="text-[11px] font-medium tracking-eyebrow text-cream-soft">DOODOK</p>
        <div className="flex items-end justify-between gap-3">
          <div className="grid gap-3">
            <p className="text-5xl font-bold leading-none text-cream">두독</p>
            <p className="text-sm font-light leading-relaxed text-cream-soft">{slogan}</p>
          </div>
          <Image src={duck.src} width={duck.width} height={duck.height} alt="" priority sizes={duckSizes} className="w-32 shrink-0" />
        </div>
      </section>

      {/* 데스크톱: 왼쪽 패널 */}
      <section className="hidden min-w-[27.5rem] basis-[44%] flex-col justify-between gap-10 bg-brand p-16 md:flex">
        <p className="text-[13px] font-medium tracking-eyebrow text-cream-soft">DOODOK</p>
        <div className="grid gap-5">
          <p className="text-7xl font-bold leading-none text-cream">두독</p>
          <p className="text-[17px] font-light leading-relaxed text-cream-soft">{slogan}</p>
        </div>
        <div className="flex flex-col items-center">
          <Image src={duck.src} width={duck.width} height={duck.height} alt="" priority sizes={duckSizes} className="w-[260px]" />
          <div aria-hidden="true" className="-mt-1.5 h-3.5 w-[220px] rounded-[50%] bg-brand-deep/45" />
        </div>
      </section>

      <section className="flex flex-1 justify-center px-6 py-9 md:items-center md:py-16">
        <div className="flex w-full max-w-[25rem] flex-col gap-7">{children}</div>
      </section>
    </main>
  );
}

/** 화면 제목과 한 줄 설명 */
export function AuthHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="grid gap-2">
      <h1 className="text-[26px] font-bold text-foreground md:text-3xl">{title}</h1>
      {description && <p className="text-sm text-muted md:text-[15px]">{description}</p>}
    </div>
  );
}

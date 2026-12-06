import { ChevronLeftIcon } from "@/components/icons";

/** 모바일 작성 화면의 상단 바 (뒤로 가기 + 제목). 이런 화면에서는 SiteHeader가 모바일에서 숨는다. (nav.ts isFocusedPath) */
export function PageTopBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="sticky top-0 z-30 grid h-14 grid-cols-[3rem_1fr_3rem] items-center bg-brand text-cream md:hidden">
      <button
        type="button"
        aria-label="뒤로 가기"
        onClick={onBack}
        className="grid size-12 place-items-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-cream"
      >
        <ChevronLeftIcon className="size-6" />
      </button>
      <h1 className="text-center text-lg font-bold">{title}</h1>
    </header>
  );
}

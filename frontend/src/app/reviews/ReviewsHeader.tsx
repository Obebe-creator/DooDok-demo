import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { cn } from "@/lib/cn";

const tabs = [
  { key: "browse", href: "/reviews", label: "둘러보기", help: "다른 사람들은 이 책을 어떻게 읽었을까요?" },
  { key: "mine", href: "/reviews/mine", label: "내 독후감", help: "내가 쓴 독후감을 모아 봐요. 비공개 글은 나만 보여요." },
] as const;

/**
 * 독후감 머리글과 탭(둘러보기 | 내 독후감). 탭마다 주소가 달라 뒤로 가기가 탭으로 돌아온다.
 * 쓰기·상세 화면에는 붙지 않게 layout이 아니라 두 페이지에서 직접 쓴다.
 */
export function ReviewsHeader({ current }: { current: (typeof tabs)[number]["key"] }) {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <h1 className="text-[28px] font-bold md:text-[32px]">독후감</h1>
          <p className="text-[15px] text-muted">{tabs.find((tab) => tab.key === current)!.help}</p>
        </div>
        <Link href="/reviews/new" className={buttonClass({ size: "lg" })}>+ 독후감 쓰기</Link>
      </div>
      <nav aria-label="독후감 메뉴" className="flex gap-7 border-b border-line">
        {tabs.map(({ key, href, label }) => (
          <Link
            key={key}
            href={href}
            aria-current={key === current ? "page" : undefined}
            className={cn(
              "-mb-px grid h-12 items-center border-b-2 px-0.5 text-base font-bold focus-visible:outline-2 focus-visible:outline-accent-strong",
              key === current ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

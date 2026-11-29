import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { buttonClass, ConditionBadge, Container, Eyebrow, type ConditionGrade } from "@/components/ui";
import { cn } from "@/lib/cn";

// shortcut: 시안 C의 예시 데이터를 그대로 보여 준다. 매물·독후감·추천 API가 생기면 실제 데이터로 바꾼다.
const shelf = [
  { title: "긴긴밤", author: "루리", color: "bg-[#7a5a3c]", size: "h-48 w-36" },
  { title: "아몬드", author: "손원평", color: "bg-[#c8792c]", size: "h-60 w-44" },
  { title: "데미안", author: "헤르만 헤세", color: "bg-[#3f4a3c]", size: "h-48 w-36" },
];

const listings: { title: string; author: string; color: string; grade: ConditionGrade; place: string; discount: number; price: number; listPrice: number }[] = [
  { title: "클린 코드", author: "로버트 C. 마틴", color: "bg-[#2e3b4e]", grade: "S", place: "역삼동 · 3분 전", discount: 45, price: 18000, listPrice: 33000 },
  { title: "불편한 편의점", author: "김호연", color: "bg-[#4a5a46]", grade: "A", place: "성수동 · 8분 전", discount: 63, price: 5500, listPrice: 15000 },
  { title: "아몬드", author: "손원평", color: "bg-[#a0502c]", grade: "S", place: "연남동 · 21분 전", discount: 62, price: 4500, listPrice: 12000 },
  { title: "코스모스", author: "칼 세이건", color: "bg-[#7a5a3c]", grade: "B", place: "대치동 · 1시간 전", discount: 70, price: 6000, listPrice: 20000 },
];

const picks = [
  { title: "긴긴밤", author: "루리", color: "bg-[#7a5a3c]", meta: "매물 6 · 7,000원~" },
  { title: "페인트", author: "이희영", color: "bg-[#b5654a]", meta: "매물 9 · 5,000원~" },
  { title: "소년이 온다", author: "한강", color: "bg-[#2e3b4e]", meta: "매물 15 · 6,000원~" },
];

const stats = [
  ["4권", "이번 달 읽은 책"],
  ["3편", "남긴 독후감"],
  ["46%", "소설 비중"],
];

const notes = [
  { body: "감정을 모르는 아이가 감정을 배워 가는 과정이, 오히려 나에게 지금 무엇을 느끼고 있냐고 묻는 것 같았다.", meta: "책먹는하마 · 아몬드 · ♡ 32" },
  { body: "이름 하나 짓는 데 이렇게 오래 고민해 본 적이 있었나. 다음 PR부터는 함수 길이부터 줄여 보기로.", meta: "주니어개발자 · 클린 코드 · ♡ 21" },
];

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

/** 색 블록으로 그린 책 표지. 실제 표지 이미지가 들어오기 전까지 쓴다. */
function Cover({ title, author, color, className }: { title: string; author: string; color: string; className?: string }) {
  return (
    <div className={cn("flex flex-col justify-between rounded-xs p-4 text-[#fff6e3] shadow-cover", color, className)} aria-hidden="true">
      <span className="font-bold leading-snug">{title}</span>
      <span className="grid gap-2 text-[10px] text-[#fff6e3]/85">
        <span className="h-px w-6 bg-[#fff6e3]/70" />
        {author}
      </span>
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex w-fit items-center gap-1.5 text-sm font-bold underline underline-offset-4 hover:text-accent-strong">
      {children}
      <ArrowRightIcon className="size-4" />
    </Link>
  );
}

const sunlight = "bg-brand bg-[linear-gradient(115deg,transparent_55%,rgb(244_217_160/0.12)_70%,transparent_85%)]";

export default function Home() {
  return (
    <main>
      <section className={cn(sunlight, "text-cream")}>
        <Container className="grid items-center gap-12 py-14 md:grid-cols-[1fr_auto] md:py-24">
          <div className="grid gap-6">
            <Eyebrow tone="cream">A Quieter Shelf · 중고책과 독후감</Eyebrow>
            <h1 className="text-4xl font-light leading-tight sm:text-5xl">
              오늘 덮은 책이,
              <br />
              누군가의 첫 페이지로.
            </h1>
            <p className="leading-relaxed text-cream/80">
              동네 이웃과 중고책을 나누고, 읽은 자리에 짧은 독후감을 남겨 두세요.
              <br className="hidden sm:block" />
              다음 독자에게 가장 좋은 서평이 됩니다.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/listings/new" className={buttonClass({ variant: "accent" })}>
                책 판매 시작하기 <ArrowRightIcon className="size-4" />
              </Link>
              <Link href="/listings" className={buttonClass({ variant: "outline", className: "border-cream/70 text-cream hover:bg-cream/10" })}>
                매물 둘러보기
              </Link>
            </div>
            <form action="/search" role="search" className="flex h-12 max-w-md items-center gap-3 rounded-full border border-cream/40 bg-cream/10 px-5">
              <SearchIcon className="size-4 shrink-0 text-cream/80" />
              <input
                name="q"
                aria-label="책 검색"
                placeholder="읽고 싶은 책을 찾아보세요 — 제목, 저자, ISBN"
                className="w-full bg-transparent text-sm text-cream placeholder:text-cream/60 focus:outline-none"
              />
            </form>
          </div>
          <figure className="hidden gap-4 md:grid">
            <div className="flex items-end gap-3 border-b-4 border-cream/60 px-2">
              {shelf.map((book) => <Cover key={book.title} {...book} className={book.size} />)}
            </div>
            <figcaption className="text-center text-sm text-cream/70">지금 역삼동 책장에 꽂힌 책 1,284권</figcaption>
          </figure>
        </Container>
      </section>

      <section>
        <Container className="grid gap-8 py-16 md:py-24">
          <div className="grid gap-3">
            <Eyebrow>Nearby Shelves</Eyebrow>
            <h2 className="text-3xl font-light">지금, 이웃의 책장에서</h2>
            <p className="text-sm text-muted">역삼동 주변 3km · 오늘 올라온 매물 42권</p>
          </div>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
            {listings.map((item) => (
              <li key={item.title} className="grid gap-3">
                <div className="grid aspect-square place-items-center bg-cream-soft">
                  <Cover {...item} className="aspect-[2/3] w-[55%]" />
                </div>
                <div className="grid gap-1">
                  <p className="flex items-center gap-2 text-xs text-muted">
                    <ConditionBadge grade={item.grade} />
                    {item.place}
                  </p>
                  <h3 className="text-lg font-bold">{item.title}</h3>
                  <p className="text-sm text-muted">{item.author}</p>
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold text-accent-strong">{item.discount}%</span>
                    <span className="text-lg font-bold">{won(item.price)}</span>
                    <s className="text-xs text-muted">정가 {won(item.listPrice)}</s>
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <MoreLink href="/listings">매물 전체 보기</MoreLink>
        </Container>
      </section>

      <section>
        <Container className="pb-16 md:pb-24">
          <div className="grid items-center gap-10 rounded-xs bg-cream px-6 py-10 md:grid-cols-[1fr_auto] md:px-16 md:py-14">
            <div className="grid gap-4">
              <p className="text-xs font-medium uppercase tracking-eyebrow text-brand/75">AI Reading Note</p>
              <h2 className="text-3xl font-light leading-snug">
                당신이 밑줄 그은 문장들로
                <br />
                다음 책을 골랐어요
              </h2>
              <p className="leading-relaxed text-brand">11월 독후감 3편에서 &lsquo;성장&rsquo;, &lsquo;관계&rsquo;, &lsquo;담담한 문체&rsquo;라는 결을 찾았어요.</p>
              <dl className="flex gap-10 pt-2">
                {stats.map(([value, label]) => (
                  <div key={label} className="grid">
                    <dt className="order-last text-xs text-brand">{label}</dt>
                    <dd className="text-3xl font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
              <MoreLink href="/recommendations">독서 리포트 전체 보기</MoreLink>
            </div>
            <ul className="grid grid-cols-3 gap-4 md:gap-7">
              {picks.map((book) => (
                <li key={book.title} className="grid gap-2 md:w-40">
                  <Cover {...book} className="aspect-[160/234]" />
                  <span className="font-bold">{book.title}</span>
                  <span className="text-xs text-brand">{book.meta}</span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section className={cn(sunlight, "text-cream")}>
        <Container className="grid gap-10 py-16 md:py-24">
          <div className="grid gap-3">
            <Eyebrow tone="cream">Margin Notes</Eyebrow>
            <h2 className="text-3xl font-light">책장 너머의 한 문장</h2>
          </div>
          <div className="grid items-start gap-10 md:grid-cols-[1fr_22rem]">
            <figure className="grid gap-6">
              <blockquote className="text-2xl font-light leading-relaxed md:text-3xl">
                &ldquo;알을 깨고 나오는 일은 한 번의 사건이 아니라,
                <br className="hidden md:block" />
                매일 조금씩 해내는 일이었다.&rdquo;
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <span className="h-8 w-6 rounded-xs bg-[#a0502c]" aria-hidden="true" />
                <span className="grid text-sm">
                  <span className="font-bold">새벽독서</span>
                  <span className="text-xs text-cream/70">데미안 · 헤르만 헤세 · ♡ 57</span>
                </span>
              </figcaption>
            </figure>
            <ul className="grid gap-4">
              {notes.map((note) => (
                <li key={note.meta} className="grid gap-2 rounded-xs border border-cream/25 bg-cream/5 p-5">
                  <p className="text-sm leading-relaxed text-cream/90">{note.body}</p>
                  <p className="text-xs text-cream/60">{note.meta}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>
    </main>
  );
}

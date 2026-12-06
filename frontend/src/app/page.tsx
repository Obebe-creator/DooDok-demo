import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { Cover } from "@/components/listing/Cover";
import { ListingCard } from "@/components/listing/ListingCard";
import { PostedNotice } from "@/components/listing/PostedNotice";
import { buttonClass, Container, Eyebrow } from "@/components/ui";
import { cn } from "@/lib/cn";
import { marginNotes, nearby, readingNote, shelf } from "./landingSamples";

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
      {/* useSearchParams는 Suspense 안에 둬야 홈이 정적 페이지로 남는다. */}
      <Suspense>
        <PostedNotice />
      </Suspense>
      <section className={cn(sunlight, "text-cream")}>
        <Container className="grid items-center gap-12 py-14 lg:grid-cols-[1fr_auto] md:py-24">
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
          <figure className="hidden gap-4 lg:grid">
            <div className="flex items-end gap-3 border-b-4 border-cream/60 px-2">
              {shelf.books.map((book) => <Cover key={book.title} {...book} className={book.size} />)}
            </div>
            <figcaption className="text-center text-sm text-cream/70">{shelf.caption}</figcaption>
          </figure>
        </Container>
      </section>

      <section>
        <Container className="grid gap-8 py-16 md:py-24">
          <div className="grid gap-3">
            <Eyebrow>Nearby Shelves</Eyebrow>
            <h2 className="text-3xl font-light">지금, 이웃의 책장에서</h2>
            <p className="text-sm text-muted">{nearby.summary}</p>
          </div>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
            {nearby.listings.map((item) => (
              <li key={item.title}>
                <ListingCard
                  title={item.title}
                  book={{ title: item.title, author: item.author, color: item.color, listPrice: item.listPrice }}
                  grade={item.grade}
                  meta={item.place}
                  price={item.price}
                />
              </li>
            ))}
          </ul>
          <MoreLink href="/listings">매물 전체 보기</MoreLink>
        </Container>
      </section>

      <section>
        <Container className="pb-16 md:pb-24">
          <div className="grid items-center gap-10 rounded-xs bg-cream px-6 py-10 lg:grid-cols-[1fr_auto] md:px-16 md:py-14">
            <div className="grid gap-4">
              <p className="text-xs font-medium uppercase tracking-eyebrow text-brand/75">AI Reading Note</p>
              <h2 className="text-3xl font-light leading-snug">
                당신이 밑줄 그은 문장들로
                <br />
                다음 책을 골랐어요
              </h2>
              <p className="leading-relaxed text-brand">{readingNote.summary}</p>
              <dl className="flex gap-10 pt-2">
                {readingNote.stats.map(({ value, label }) => (
                  <div key={label} className="grid">
                    <dt className="order-last text-xs text-brand">{label}</dt>
                    <dd className="text-3xl font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
              <MoreLink href="/recommendations">독서 리포트 전체 보기</MoreLink>
            </div>
            <ul className="grid grid-cols-3 gap-4 md:gap-7">
              {readingNote.picks.map((book) => (
                <li key={book.title} className="grid gap-2 lg:w-40">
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
                &ldquo;{marginNotes.featured.quote[0]}
                <br className="hidden md:block" />
                {marginNotes.featured.quote[1]}&rdquo;
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <span className={cn("h-8 w-6 rounded-xs", marginNotes.featured.color)} aria-hidden="true" />
                <span className="grid text-sm">
                  <span className="font-bold">{marginNotes.featured.author}</span>
                  <span className="text-xs text-cream/70">{marginNotes.featured.meta}</span>
                </span>
              </figcaption>
            </figure>
            <ul className="grid gap-4">
              {marginNotes.notes.map((note) => (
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

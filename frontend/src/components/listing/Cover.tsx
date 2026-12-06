import { cn } from "@/lib/cn";

type CoverProps = {
  title: string;
  author?: string | null;
  /** 실제 표지. 없으면 색 블록으로 그린다. */
  imageUrl?: string | null;
  /** 색 블록 배경 (bg-* 클래스). 기본은 accent-strong */
  color?: string;
  className?: string;
};

/** 책 표지. 표지 이미지가 없으면 제목·저자를 얹은 색 블록으로 그린다. */
export function Cover({ title, author, imageUrl, color = "bg-accent-strong", className }: CoverProps) {
  if (imageUrl) {
    return (
      // 표지는 카카오 CDN 등 외부 주소라 next/image 도메인 설정 없이 그대로 쓴다.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={imageUrl} alt="" className={cn("rounded-xs object-cover shadow-cover", className)} />
    );
  }
  return (
    <div className={cn("flex flex-col justify-between rounded-xs p-4 text-[#fff6e3] shadow-cover", color, className)} aria-hidden="true">
      <span className="font-bold leading-snug">{title}</span>
      {author && (
        <span className="grid gap-2 text-[10px] text-[#fff6e3]/85">
          <span className="h-px w-6 bg-[#fff6e3]/70" />
          {author}
        </span>
      )}
    </div>
  );
}

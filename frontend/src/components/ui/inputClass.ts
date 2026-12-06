import { cn } from "@/lib/cn";

/** 입력칸 모양 (h-13, rounded-xl). 포커스되면 앰버 테두리와 링이 켜진다. input·textarea에 함께 쓴다. */
export const inputClass = cn(
  "h-13 w-full min-w-0 rounded-xl border border-line bg-surface px-4 text-base font-normal text-foreground outline-none transition-shadow",
  "placeholder:text-muted focus-visible:border-accent-strong focus-visible:ring-4 focus-visible:ring-accent/15",
  "read-only:bg-background read-only:text-muted disabled:bg-background disabled:text-muted",
);

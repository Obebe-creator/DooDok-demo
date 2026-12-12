import type { BookshelfStatus } from "@/lib/api";

export const shelves: { status: BookshelfStatus; label: string }[] = [
  { status: "WANT_TO_READ", label: "읽고 싶은 책" },
  { status: "READ", label: "읽은 책" },
];

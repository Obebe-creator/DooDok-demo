/**
 * 랜딩 페이지 예시 데이터 (Figma 시안 C 그대로).
 * shortcut: 실제 데이터가 아니다. 매물·독후감·추천 API가 생기면 섹션별로 API 응답으로 바꾸고 이 파일을 지운다.
 * `color`는 표지 이미지 대신 쓰는 색 블록이다. 실제 데이터에서는 coverImageUrl로 바뀐다.
 */
import type { ConditionGrade } from "@/components/ui";

export type SampleBook = { title: string; author: string; color: string };

/** Hero 오른쪽 책장 → 지역 기반 매물 API */
export const shelf = {
  caption: "지금 역삼동 책장에 꽂힌 책 1,284권",
  books: [
    { title: "긴긴밤", author: "루리", color: "bg-[#7a5a3c]", size: "h-48 w-36" },
    { title: "아몬드", author: "손원평", color: "bg-[#c8792c]", size: "h-60 w-44" },
    { title: "데미안", author: "헤르만 헤세", color: "bg-[#3f4a3c]", size: "h-48 w-36" },
  ],
};

/** 지금, 이웃의 책장에서 → 매물 목록 API */
export const nearby = {
  summary: "역삼동 주변 3km · 오늘 올라온 매물 42권",
  listings: [
    { title: "클린 코드", author: "로버트 C. 마틴", color: "bg-[#2e3b4e]", grade: "S", place: "역삼동 · 3분 전", discount: 45, price: 18000, listPrice: 33000 },
    { title: "불편한 편의점", author: "김호연", color: "bg-[#4a5a46]", grade: "A", place: "성수동 · 8분 전", discount: 63, price: 5500, listPrice: 15000 },
    { title: "아몬드", author: "손원평", color: "bg-[#a0502c]", grade: "S", place: "연남동 · 21분 전", discount: 62, price: 4500, listPrice: 12000 },
    { title: "코스모스", author: "칼 세이건", color: "bg-[#7a5a3c]", grade: "B", place: "대치동 · 1시간 전", discount: 70, price: 6000, listPrice: 20000 },
  ] satisfies (SampleBook & { grade: ConditionGrade; place: string; discount: number; price: number; listPrice: number })[],
};

/** AI Reading Note → 월간 독서 리포트·추천 API */
export const readingNote = {
  summary: "11월 독후감 3편에서 ‘성장’, ‘관계’, ‘담담한 문체’라는 결을 찾았어요.",
  stats: [
    { value: "4권", label: "이번 달 읽은 책" },
    { value: "3편", label: "남긴 독후감" },
    { value: "46%", label: "소설 비중" },
  ],
  picks: [
    { title: "긴긴밤", author: "루리", color: "bg-[#7a5a3c]", meta: "매물 6 · 7,000원~" },
    { title: "페인트", author: "이희영", color: "bg-[#b5654a]", meta: "매물 9 · 5,000원~" },
    { title: "소년이 온다", author: "한강", color: "bg-[#2e3b4e]", meta: "매물 15 · 6,000원~" },
  ],
};

/** 책장 너머의 한 문장 → 독후감 목록 API */
export const marginNotes = {
  featured: {
    quote: ["알을 깨고 나오는 일은 한 번의 사건이 아니라,", "매일 조금씩 해내는 일이었다."],
    author: "새벽독서",
    meta: "데미안 · 헤르만 헤세 · ♡ 57",
    color: "bg-[#a0502c]",
  },
  notes: [
    { body: "감정을 모르는 아이가 감정을 배워 가는 과정이, 오히려 나에게 지금 무엇을 느끼고 있냐고 묻는 것 같았다.", meta: "책먹는하마 · 아몬드 · ♡ 32" },
    { body: "이름 하나 짓는 데 이렇게 오래 고민해 본 적이 있었나. 다음 PR부터는 함수 길이부터 줄여 보기로.", meta: "주니어개발자 · 클린 코드 · ♡ 21" },
  ],
};

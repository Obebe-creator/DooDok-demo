/**
 * 랜딩 페이지 예시 데이터 (Figma 시안 C 그대로).
 * shortcut: 실제 데이터가 아니다. 매물·독후감 칸은 API로 바꿨고, 남은 두 칸은 위치 기반 매물(Hero 책장)과 독서 리포트·추천 API가 생기면 바꾸고 이 파일을 지운다.
 * `color`는 표지 이미지 대신 쓰는 색 블록이다. 실제 데이터에서는 coverImageUrl로 바뀐다.
 */

/** Hero 오른쪽 책장 → 지역 기반 매물 API */
export const shelf = {
  caption: "지금 역삼동 책장에 꽂힌 책 1,284권",
  books: [
    { title: "긴긴밤", author: "루리", color: "bg-[#7a5a3c]", size: "h-48 w-36" },
    { title: "아몬드", author: "손원평", color: "bg-[#c8792c]", size: "h-60 w-44" },
    { title: "데미안", author: "헤르만 헤세", color: "bg-[#3f4a3c]", size: "h-48 w-36" },
  ],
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

import { ApiError } from "@/lib/api";

/** API 에러를 화면 문구로 보여 준다. 입력값 에러는 필드별 사유를 이어 붙인다. */
export function ErrorNotice({ error }: { error: unknown }) {
  if (error == null) return null;
  const message = error instanceof ApiError
    ? error.fieldErrors.map(({ reason }) => reason).join(" ") || error.message
    : "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
  return <p role="alert" className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{message}</p>;
}

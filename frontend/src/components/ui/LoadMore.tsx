import { Button } from "./Button";
import { ErrorNotice } from "./ErrorNotice";

/** 목록 아래 "더 보기" 버튼과 실패 문구 */
export function LoadMore({ more, onLoadMore }: { more: { pending: boolean; error: unknown }; onLoadMore: () => void }) {
  return (
    <div className="grid justify-items-center gap-2">
      <Button variant="outline" disabled={more.pending} onClick={onLoadMore}>
        {more.pending ? "불러오는 중…" : "더 보기"}
      </Button>
      <ErrorNotice error={more.error} />
    </div>
  );
}

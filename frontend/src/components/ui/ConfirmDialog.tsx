"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  /** 취소(머무르기) 버튼. primary이고 처음 포커스를 받는다. 되돌릴 수 없는 쪽을 실수로 누르지 않게 */
  cancelLabel: string;
  /** 진행 버튼 (나가기, 삭제 등) */
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * 확인 모달. 데스크톱은 가운데 다이얼로그, 모바일은 아래에서 올라오는 시트.
 * 네이티브 <dialog>의 showModal()을 써서 바깥을 inert로 막고(포커스 가두기), Esc로 닫고,
 * 닫히면 열기 전 포커스로 되돌린다.
 */
export function ConfirmDialog({ open, title, description, cancelLabel, confirmLabel, onCancel, onConfirm }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      // Esc: 브라우저가 직접 닫지 않게 막고 상태로 닫는다.
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      // 바깥(backdrop) 클릭은 dialog 자신이 target이 된다.
      onClick={(event) => event.target === event.currentTarget && onCancel()}
      className="mb-0 mt-auto w-full max-w-none rounded-t-3xl bg-surface p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-foreground shadow-card backdrop:bg-brand-deep/45 md:m-auto md:max-w-[420px] md:rounded-3xl md:p-8"
    >
      <span className="mx-auto -mt-2 mb-4 block h-1 w-10 rounded-full bg-cream-soft md:hidden" aria-hidden="true" />
      <h2 id={titleId} className="text-xl font-bold">{title}</h2>
      <p id={descriptionId} className="mt-2 text-[15px] text-muted">{description}</p>
      {/* showModal()은 첫 번째 포커스 가능한 요소에 포커스를 준다. 그래서 취소를 DOM 앞에 두고(모바일 위쪽),
          데스크톱에서는 row-reverse로 오른쪽에 보이게 한다. */}
      <div className="mt-6 flex flex-col gap-2 md:flex-row-reverse md:justify-start md:gap-2.5">
        <Button size="lg" className="w-full md:w-auto" onClick={onCancel}>{cancelLabel}</Button>
        <Button variant="ghost" size="lg" className="w-full text-muted md:w-auto md:border md:border-brand/40 md:text-foreground" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}

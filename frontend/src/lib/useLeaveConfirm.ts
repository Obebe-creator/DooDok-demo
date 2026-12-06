"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Click = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented">;
type Anchor = { href: string; target: string; hasDownload: boolean };

/**
 * 가로챌 사이트 안 링크면 이동할 경로(pathname+search+hash)를, 아니면 null을 돌려준다.
 * 새 탭·수정 키 클릭, target이 있는 링크, 다운로드, 다른 출처, 같은 화면 안의 #이동은 건드리지 않는다.
 */
export function interceptedHref(click: Click, anchor: Anchor | null, currentUrl: string): string | null {
  if (!anchor || click.defaultPrevented || click.button !== 0) return null;
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null;
  if ((anchor.target && anchor.target !== "_self") || anchor.hasDownload || !anchor.href) return null;

  const current = new URL(currentUrl);
  const next = new URL(anchor.href, current);
  if (next.origin !== current.origin) return null;
  if (next.pathname === current.pathname && next.search === current.search) return null;
  return next.pathname + next.search + next.hash;
}

/**
 * 작성 중(dirty) 화면을 떠나기 전에 확인한다.
 * - 사이트 안 링크: App Router에 이동을 막는 API가 없어 document capture 단계에서 클릭을 가로챈다.
 *   capture는 React 루트보다 먼저 실행되므로 next/link의 이동보다 앞선다.
 * - 취소·뒤로 가기 같은 화면 안 버튼: requestLeave(이동 함수)로 같은 확인을 거친다.
 * - 새로고침·탭 닫기·주소 직접 입력: beforeunload로 브라우저 기본 확인 창을 띄운다.
 * 브라우저 뒤로 가기는 막지 않는다.
 */
export function useLeaveConfirm(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (!dirty) return;

    function onClick(event: MouseEvent) {
      const element = event.target instanceof Element ? event.target.closest("a") : null;
      const anchor = element && { href: element.href, target: element.target, hasDownload: element.hasAttribute("download") };
      const href = interceptedHref(event, anchor, window.location.href);
      if (href === null) return;
      event.preventDefault();
      event.stopPropagation();
      setPending(() => () => router.push(href));
    }
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty, router]);

  return {
    /** 확인 모달을 띄울지 */
    open: pending !== null,
    /** 수정한 내용이 있으면 확인을 띄우고, 없으면 바로 이동한다. */
    requestLeave(go: () => void) {
      if (dirty) setPending(() => go);
      else go();
    },
    confirmLeave() {
      pending?.();
      setPending(null);
    },
    cancelLeave() {
      setPending(null);
    },
  };
}

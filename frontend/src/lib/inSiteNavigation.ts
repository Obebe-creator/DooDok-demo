"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

let navigated = false;

/**
 * 이 탭에서 사이트 안 화면 이동이 있었는지 기록한다. 모든 화면에 있는 컴포넌트(SiteHeader)에서 한 번 부른다.
 * history.length는 외부 사이트에서 넘어온 기록도 세어서 쓸 수 없다.
 */
export function useTrackInSiteNavigation() {
  const pathname = usePathname();
  const first = useRef(pathname);
  useEffect(() => {
    if (pathname !== first.current) navigated = true;
  }, [pathname]);
}

/**
 * 뒤로 가도 사이트 안에 남는지.
 * shortcut: 탭 단위 기록이라, 바로 연 화면에서 다른 화면으로 갔다가 브라우저 뒤로 가기로 돌아오면 true가 된다. 문제가 되면 history 항목마다 표시를 남긴다.
 */
export const canGoBackInSite = () => navigated;

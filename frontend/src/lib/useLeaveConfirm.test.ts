import { describe, expect, it } from "vitest";
import { interceptedHref } from "./useLeaveConfirm";

const current = "http://localhost:3000/listings/new";
const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
const link = (href: string, target = "", hasDownload = false) => ({ href, target, hasDownload });

describe("interceptedHref", () => {
  it("사이트 안 다른 화면으로 가는 링크는 경로를 돌려준다", () => {
    expect(interceptedHref(click, link("http://localhost:3000/"), current)).toBe("/");
    expect(interceptedHref(click, link("http://localhost:3000/listings?sort=latest#top"), current)).toBe("/listings?sort=latest#top");
  });

  it("새 탭·수정 키·가운데 버튼 클릭은 건드리지 않는다", () => {
    expect(interceptedHref({ ...click, metaKey: true }, link("http://localhost:3000/"), current)).toBeNull();
    expect(interceptedHref({ ...click, ctrlKey: true }, link("http://localhost:3000/"), current)).toBeNull();
    expect(interceptedHref({ ...click, button: 1 }, link("http://localhost:3000/"), current)).toBeNull();
    expect(interceptedHref(click, link("http://localhost:3000/", "_blank"), current)).toBeNull();
  });

  it("다른 출처, 다운로드, 같은 화면 안 #이동, 링크가 아닌 곳은 건드리지 않는다", () => {
    expect(interceptedHref(click, link("https://example.com/"), current)).toBeNull();
    expect(interceptedHref(click, link("http://localhost:3000/file.pdf", "", true), current)).toBeNull();
    expect(interceptedHref(click, link("http://localhost:3000/listings/new#price"), current)).toBeNull();
    expect(interceptedHref(click, null, current)).toBeNull();
  });

  it("이미 다른 곳에서 막은 클릭은 건드리지 않는다", () => {
    expect(interceptedHref({ ...click, defaultPrevented: true }, link("http://localhost:3000/"), current)).toBeNull();
  });
});

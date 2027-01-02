// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { checkPasswordMatch } from "./checkPasswordMatch";

function form(password: string, confirm: string) {
  const element = document.createElement("form");
  element.innerHTML = `<input name="password"><input name="passwordConfirm">`;
  (element.elements.namedItem("password") as HTMLInputElement).value = password;
  (element.elements.namedItem("passwordConfirm") as HTMLInputElement).value = confirm;
  return element;
}

describe("checkPasswordMatch", () => {
  it("다르면 확인 칸을 무효로 만들어 제출을 막는다", () => {
    const element = form("abcd1234!", "abcd1234?");
    expect(checkPasswordMatch(element)).toBe(true);
    expect(element.checkValidity()).toBe(false);
  });

  it("같아지면 다시 제출할 수 있다", () => {
    const element = form("abcd1234!", "abcd1234?");
    checkPasswordMatch(element);
    (element.elements.namedItem("passwordConfirm") as HTMLInputElement).value = "abcd1234!";
    expect(checkPasswordMatch(element)).toBe(false);
    expect(element.checkValidity()).toBe(true);
  });

  it("확인 칸이 비어 있을 때는 불일치 문구를 띄우지 않는다", () => {
    expect(checkPasswordMatch(form("abcd1234!", ""))).toBe(false);
  });
});

/** 비밀번호 확인 칸에 불일치를 표시한다. 브라우저가 제출을 막고 이 칸으로 이동하게 된다. */
export function checkPasswordMatch(form: HTMLFormElement): boolean {
  const password = form.elements.namedItem("password");
  const confirm = form.elements.namedItem("passwordConfirm");
  if (!(password instanceof HTMLInputElement) || !(confirm instanceof HTMLInputElement)) return false;
  const mismatch = confirm.value !== "" && confirm.value !== password.value;
  confirm.setCustomValidity(mismatch ? "비밀번호가 일치하지 않습니다." : "");
  return mismatch;
}

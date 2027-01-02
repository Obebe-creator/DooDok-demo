// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { authApi } from "@/lib/api";
import { PasswordForm } from "./PasswordForm";

let root: Root;

afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});

it.each([
  { hasPassword: true, field: "currentPassword", value: "OldPass1!", label: "현재 비밀번호" },
  { hasPassword: false, field: "code", value: "012345", label: "이메일 인증 코드" },
])("새 비밀번호와 $label만 전송한다", async ({ hasPassword, field, value }) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const change = vi.spyOn(authApi, "changePassword").mockResolvedValue(undefined);
  const user = {
    id: 1, nickname: "독자", email: "reader@example.com", hasPassword,
    profileImageUrl: null, createdAt: "2026-11-25T00:00:00Z",
  };
  const container = document.createElement("div");
  root = createRoot(container);
  await act(async () => root.render(<PasswordForm user={user} onSubmit={vi.fn()} onChanged={vi.fn()} />));

  const form = container.querySelector("form")!;
  const newPassword = "NewPass2!";
  form.querySelector<HTMLInputElement>(`[name="${field}"]`)!.value = value;
  form.querySelector<HTMLInputElement>('[name="password"]')!.value = newPassword;
  form.querySelector<HTMLInputElement>('[name="passwordConfirm"]')!.value = newPassword;
  await act(async () => form.requestSubmit());

  expect(change.mock.calls).toStrictEqual([[{ [field]: value, newPassword }]]);
});

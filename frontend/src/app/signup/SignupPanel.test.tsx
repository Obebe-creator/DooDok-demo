// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { authApi } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth/AuthProvider";
import SignupPanel from "./SignupPanel";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

let root: Root | undefined;

afterEach(async () => {
  await act(async () => root?.unmount());
  vi.restoreAllMocks();
  replace.mockClear();
});

function Screen({ left }: { left: boolean }) {
  const { state } = useAuth();
  return (
    <>
      <output>{state.status}</output>
      {!left && <SignupPanel social />}
    </>
  );
}

it.each([true, false])("소셜 인증 성공 시 세션을 복원하고 폼에 남아 있을 때만 홈으로 이동한다 (이탈 %s)", async (left) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const confirmation = Promise.withResolvers<void>();
  const restore = vi.spyOn(authApi, "restoreSession").mockResolvedValueOnce(null).mockResolvedValue({
    accessToken: "access", expiresIn: 1800, user: { id: 1, nickname: "독자" },
  });
  vi.spyOn(authApi, "sendSocialVerificationCode").mockResolvedValue({ expiresIn: 300, resendAvailableIn: 60 });
  const confirm = vi.spyOn(authApi, "confirmSocialVerificationCode").mockReturnValue(confirmation.promise);
  const container = document.createElement("div");
  const app = createRoot(container);
  root = app;
  const render = (left: boolean) => app.render(<AuthProvider><Screen left={left} /></AuthProvider>);
  await act(async () => render(false));

  const form = container.querySelector("form")!;
  const email = form.querySelector<HTMLInputElement>('[name="email"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(email, "reader@example.com");
    email.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => form.requestSubmit());
  form.querySelector<HTMLInputElement>('[name="code"]')!.value = "123456";
  await act(async () => form.requestSubmit());
  expect(confirm).toHaveBeenCalledWith("reader@example.com", "123456");

  if (left) await act(async () => render(true));
  await act(async () => confirmation.resolve());

  expect(restore).toHaveBeenCalledTimes(2);
  expect(container.querySelector("output")?.textContent).toBe("authenticated");
  if (left) expect(replace).not.toHaveBeenCalled();
  else expect(replace).toHaveBeenCalledWith("/");
});

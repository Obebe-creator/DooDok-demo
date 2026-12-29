import { request } from "./http";
import { refreshAccessToken } from "./refresh";
import { withSessionLock } from "./session-lock";
import { tokenStore } from "./token-store";
import type {
  CurrentUser,
  EmailVerificationConfirmRequest,
  EmailVerificationRequest,
  EmailVerificationResponse,
  LoginRequest,
  SignupRequest,
  SignupResponse,
  SignupTokenResponse,
  TokenResponse,
  UserUpdateRequest,
} from "./types";

/** 인증 API. 엔드포인트는 docs/06-api-spec.md 2. 인증 */
export const authApi = {
  sendVerificationCode(email: string) {
    const body: EmailVerificationRequest = { email };
    return request<EmailVerificationResponse>("/api/auth/email-verifications", { method: "POST", body });
  },

  confirmVerificationCode(email: string, code: string) {
    const body: EmailVerificationConfirmRequest = { email, code };
    return request<SignupTokenResponse>("/api/auth/email-verifications/confirm", { method: "POST", body });
  },

  /** 소셜 로그인 중 이메일 인증. 어느 소셜 계정인지는 서버가 콜백에서 심은 HttpOnly 쿠키로 안다. */
  sendSocialVerificationCode(email: string) {
    const body: EmailVerificationRequest = { email };
    return request<EmailVerificationResponse>("/api/auth/social/email-verifications", { method: "POST", body });
  },

  /** 성공하면 서버가 Refresh 쿠키를 심는다. 호출한 쪽에서 AuthProvider의 세션을 복원한다. */
  confirmSocialVerificationCode(email: string, code: string) {
    const body: EmailVerificationConfirmRequest = { email, code };
    return withSessionLock(() => request<void>("/api/auth/social/email-verifications/confirm", { method: "POST", body }));
  },

  signup(body: SignupRequest) {
    return request<SignupResponse>("/api/auth/signup", { method: "POST", body });
  },

  /** 성공하면 Access Token을 저장한다. Refresh Token은 서버가 HttpOnly 쿠키로 심는다. */
  async login(email: string, password: string) {
    const body: LoginRequest = { email, password };
    return withSessionLock(async () => {
      const response = await request<TokenResponse>("/api/auth/login", { method: "POST", body });
      tokenStore.replaceSession(response.accessToken, response.user.id);
      return response;
    });
  },

  /** 서버가 Refresh 쿠키를 폐기한 뒤 이 브라우저의 토큰을 지운다. */
  async logout() {
    return withSessionLock(async () => {
      await request<void>("/api/auth/logout", { method: "POST" });
      tokenStore.replaceSession(null);
    });
  },

  /** Refresh 쿠키로 세션을 되살린다. 세션이 없으면 null */
  restoreSession() {
    return refreshAccessToken();
  },

  me() {
    return request<CurrentUser>("/api/users/me", { auth: true });
  },

  updateMe(body: UserUpdateRequest) {
    return request<CurrentUser>("/api/users/me", { method: "PATCH", body, auth: true });
  },
};

package com.doodok.domain.auth;

import com.doodok.global.exception.BusinessException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

/**
 * 소셜 로그인 콜백의 마지막 단계. 성공하면 Refresh 쿠키를 주고 프런트 홈으로 보낸다.
 * 프런트는 처음 열릴 때 POST /api/auth/refresh로 세션을 복원하므로 Access 토큰은 넘기지 않는다.
 * 카카오에서 쓸 이메일을 받지 못하면 이메일 인증 화면(/signup/social)으로 보낸다.
 * 실패하면 프런트 로그인 화면(/login?error=social)으로 보낸다.
 */
@Slf4j
@Component
public class OAuth2LoginHandler implements AuthenticationSuccessHandler, AuthenticationFailureHandler {

    private final SocialLoginService service;
    private final String frontendUrl;
    private final boolean secureCookie;

    public OAuth2LoginHandler(SocialLoginService service,
                              @Value("${doodok.auth.frontend-url}") String frontendUrl,
                              @Value("${doodok.auth.secure-cookie:true}") boolean secureCookie) {
        this.service = service;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.secureCookie = secureCookie;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        var token = (OAuth2AuthenticationToken) authentication;
        var provider = SocialProvider.valueOf(token.getAuthorizedClientRegistrationId().toUpperCase(Locale.ROOT));
        try {
            login(response, provider, token.getPrincipal());
        } catch (RuntimeException exception) {
            // 동시 첫 로그인의 유니크 위반 등. 콜백 오류 화면 대신 실패 안내로 보낸다.
            log.error("소셜 로그인 처리 중 오류: provider={}", provider, exception);
            response.sendRedirect(frontendUrl + "/login?error=social");
        } finally {
            // 인가 요청(state)을 담느라 만든 세션은 더 쓰지 않는다. 로그인 상태는 세션이 아니라 토큰으로 둔다.
            var httpSession = request.getSession(false);
            if (httpSession != null) httpSession.invalidate();
        }
    }

    private void login(HttpServletResponse response, SocialProvider provider, OAuth2User user) throws IOException {
        LoginService.Session session;
        try {
            session = provider == SocialProvider.KAKAO ? kakaoLogin(user) : googleLogin((OidcUser) user);
        } catch (BusinessException exception) {
            var code = exception.getErrorCode();
            log.info("소셜 로그인 실패: provider={}, code={}", provider, code.getCode());
            if (provider == SocialProvider.KAKAO
                    && (code == AuthErrorCode.SOCIAL_EMAIL_UNAVAILABLE || code == AuthErrorCode.SOCIAL_EMAIL_IN_USE)) {
                // 이메일을 직접 인증받아 이어 간다. 토큰을 주소에 실으면 남의 카카오 계정을 내 계정에 연결시키는
                // 링크를 만들 수 있으므로, 로그인을 시작한 브라우저의 쿠키로만 준다.
                response.addHeader(HttpHeaders.SET_COOKIE, LoginController.authCookie(SocialLoginController.PENDING_COOKIE,
                        service.savePending(provider, user.getName()), SocialLoginService.PENDING_TTL, secureCookie));
                response.sendRedirect(frontendUrl + "/signup/social");
                return;
            }
            response.sendRedirect(frontendUrl + "/login?error="
                    + (code == AuthErrorCode.SOCIAL_EMAIL_IN_USE ? "social_email_in_use" : "social"));
            return;
        }
        response.addHeader(HttpHeaders.SET_COOKIE,
                LoginController.refreshCookie(session.refreshToken(), LoginService.REFRESH_TTL, secureCookie));
        response.sendRedirect(frontendUrl + "/");
    }

    /** 구글은 OIDC라 ID 토큰의 sub·email·email_verified·hd를 쓴다. */
    private LoginService.Session googleLogin(OidcUser user) {
        boolean verified = Boolean.TRUE.equals(user.getEmailVerified());
        return service.login(SocialProvider.GOOGLE, user.getSubject(), user.getEmail(), verified,
                verified && googleIsAuthoritative(user));
    }

    /**
     * 카카오는 사용자 정보 API의 id와 kakao_account를 쓴다. 이메일 권한·동의가 없으면 email이 없다.
     * https://developers.kakao.com/docs/ko/kakaologin/rest-api
     */
    private LoginService.Session kakaoLogin(OAuth2User user) {
        Map<String, Object> account = user.getAttribute("kakao_account");
        if (account == null) account = Map.of();
        boolean verified = Boolean.TRUE.equals(account.get("is_email_valid"))
                && Boolean.TRUE.equals(account.get("is_email_verified"));
        return service.login(SocialProvider.KAKAO, user.getName(), (String) account.get("email"), verified, false);
    }

    /**
     * 구글이 지금도 이 이메일의 주인임을 보증하는지. Gmail이거나 Google Workspace 계정(hd)일 때만 그렇다.
     * https://developers.google.com/identity/openid-connect/openid-connect#an-id-tokens-payload
     */
    static boolean googleIsAuthoritative(OidcUser user) {
        String email = user.getEmail();
        return (email != null && email.toLowerCase(Locale.ROOT).endsWith("@gmail.com")) || user.getClaimAsString("hd") != null;
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException {
        // 사용자가 동의 화면에서 취소한 경우(access_denied)도 여기로 온다.
        log.info("소셜 로그인 실패: {}", exception.getMessage());
        response.sendRedirect(frontendUrl + "/login?error=social");
    }
}

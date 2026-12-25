package com.doodok.domain.auth;

import com.doodok.global.exception.BusinessException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Locale;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

/**
 * 소셜 로그인 콜백의 마지막 단계. 성공하면 Refresh 쿠키를 주고 프런트 홈으로 보낸다.
 * 프런트는 처음 열릴 때 POST /api/auth/refresh로 세션을 복원하므로 Access 토큰은 넘기지 않는다.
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
        // 구글은 OIDC라 ID 토큰의 sub·email·email_verified를 쓴다. (카카오는 다음 단계에서 추가)
        var user = (OidcUser) token.getPrincipal();
        LoginService.Session session;
        try {
            session = service.login(provider, user.getSubject(), user.getEmail(), Boolean.TRUE.equals(user.getEmailVerified()));
        } catch (BusinessException exception) {
            log.info("소셜 로그인 실패: provider={}, code={}", provider, exception.getErrorCode().getCode());
            response.sendRedirect(frontendUrl + "/login?error=social");
            return;
        } finally {
            // 인가 요청(state)을 담느라 만든 세션은 더 쓰지 않는다. 로그인 상태는 세션이 아니라 토큰으로 둔다.
            var httpSession = request.getSession(false);
            if (httpSession != null) httpSession.invalidate();
        }
        response.addHeader(HttpHeaders.SET_COOKIE,
                LoginController.refreshCookie(session.refreshToken(), LoginService.REFRESH_TTL, secureCookie));
        response.sendRedirect(frontendUrl + "/");
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException {
        // 사용자가 동의 화면에서 취소한 경우(access_denied)도 여기로 온다.
        log.info("소셜 로그인 실패: {}", exception.getMessage());
        response.sendRedirect(frontendUrl + "/login?error=social");
    }
}

package com.doodok.domain.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

import com.doodok.global.exception.BusinessException;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;

class OAuth2LoginHandlerTest {

    private static final String FRONTEND = "https://doodok.example";
    private final SocialLoginService service = mock(SocialLoginService.class);
    private final OAuth2LoginHandler handler = new OAuth2LoginHandler(service, FRONTEND + "/", true);

    @Test
    void successSetsRefreshCookieAndRedirectsHome() throws IOException {
        given(service.login(SocialProvider.GOOGLE, "sub-1", "reader@gmail.com", true, true))
                .willReturn(new LoginService.Session("refresh-value", null));

        var response = callback("reader@gmail.com");

        assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/");
        assertThat(response.getHeader(HttpHeaders.SET_COOKIE))
                .contains("refreshToken=refresh-value", "Path=/api/auth", "HttpOnly", "Secure", "SameSite=Strict");
    }

    @Test
    void googleEmailConflictContinuesWithEmailVerification() throws IOException {
        given(service.login(SocialProvider.GOOGLE, "sub-1", "reader@example.com", true, false))
                .willThrow(new BusinessException(AuthErrorCode.SOCIAL_EMAIL_IN_USE));
        given(service.savePending(SocialProvider.GOOGLE, "sub-1")).willReturn("pending-value");

        var response = callback("reader@example.com");

        assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/signup/social");
        assertThat(response.getHeaders(HttpHeaders.SET_COOKIE)).singleElement().asString()
                .contains("socialPending=pending-value");
    }

    @Test
    void duplicateKeyRedirectsToGenericErrorWithoutCookie() throws IOException {
        given(service.login(SocialProvider.GOOGLE, "sub-1", "reader@gmail.com", true, true))
                .willThrow(new DuplicateKeyException("duplicate social account"));

        var response = callback("reader@gmail.com");

        assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/login?error=social");
        assertThat(response.getHeader(HttpHeaders.SET_COOKIE)).isNull();
    }

    @Test
    void kakaoVerifiedEmailLogsInButIsNeverAuthoritative() throws IOException {
        given(service.login(SocialProvider.KAKAO, "12345", "reader@kakao.com", true, false))
                .willReturn(new LoginService.Session("refresh-value", null));

        var response = kakaoCallback(Map.of("id", 12345L, "kakao_account",
                Map.of("email", "reader@kakao.com", "is_email_valid", true, "is_email_verified", true)));

        assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/");
        assertThat(response.getHeader(HttpHeaders.SET_COOKIE)).contains("refreshToken=refresh-value");
    }

    @Test
    void kakaoWithoutUsableEmailContinuesWithEmailVerification() throws IOException {
        given(service.login(SocialProvider.KAKAO, "12345", null, false, false))
                .willThrow(new BusinessException(AuthErrorCode.SOCIAL_EMAIL_UNAVAILABLE));
        given(service.login(SocialProvider.KAKAO, "12345", "old@kakao.com", false, false))
                .willThrow(new BusinessException(AuthErrorCode.SOCIAL_EMAIL_UNAVAILABLE));
        given(service.login(SocialProvider.KAKAO, "12345", "reader@kakao.com", true, false))
                .willThrow(new BusinessException(AuthErrorCode.SOCIAL_EMAIL_IN_USE));
        given(service.savePending(SocialProvider.KAKAO, "12345")).willReturn("pending-value");

        for (Map<String, Object> attributes : List.<Map<String, Object>>of(
                Map.of("id", 12345L),
                Map.of("id", 12345L, "kakao_account",
                        Map.of("email", "old@kakao.com", "is_email_valid", false, "is_email_verified", true)),
                Map.of("id", 12345L, "kakao_account",
                        Map.of("email", "reader@kakao.com", "is_email_valid", true, "is_email_verified", true)))) {
            var response = kakaoCallback(attributes);
            assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/signup/social");
            assertThat(response.getHeaders(HttpHeaders.SET_COOKIE)).singleElement().asString()
                    .contains("socialPending=pending-value", "Path=/api/auth", "HttpOnly", "Secure", "SameSite=Strict");
        }
    }

    private MockHttpServletResponse kakaoCallback(Map<String, Object> attributes) throws IOException {
        return callback(new DefaultOAuth2User(List.of(), attributes, "id"), "kakao");
    }

    private MockHttpServletResponse callback(String email) throws IOException {
        var now = Instant.now();
        var token = new OidcIdToken("id-token", now, now.plusSeconds(60),
                Map.of("sub", "sub-1", "email", email, "email_verified", true));
        return callback(new DefaultOidcUser(List.of(), token), "google");
    }

    private MockHttpServletResponse callback(OAuth2User user, String registrationId) throws IOException {
        var authentication = new OAuth2AuthenticationToken(user, user.getAuthorities(), registrationId);
        var request = new MockHttpServletRequest();
        var session = new MockHttpSession();
        request.setSession(session);
        var response = new MockHttpServletResponse();

        handler.onAuthenticationSuccess(request, response, authentication);

        assertThat(session.isInvalid()).isTrue();
        return response;
    }
}

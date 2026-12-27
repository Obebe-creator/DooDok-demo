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
    void externalEmailConflictRedirectsToSpecificErrorWithoutCookie() throws IOException {
        given(service.login(SocialProvider.GOOGLE, "sub-1", "reader@example.com", true, false))
                .willThrow(new BusinessException(AuthErrorCode.SOCIAL_EMAIL_IN_USE));

        var response = callback("reader@example.com");

        assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/login?error=social_email_in_use");
        assertThat(response.getHeader(HttpHeaders.SET_COOKIE)).isNull();
    }

    @Test
    void duplicateKeyRedirectsToGenericErrorWithoutCookie() throws IOException {
        given(service.login(SocialProvider.GOOGLE, "sub-1", "reader@gmail.com", true, true))
                .willThrow(new DuplicateKeyException("duplicate social account"));

        var response = callback("reader@gmail.com");

        assertThat(response.getRedirectedUrl()).isEqualTo(FRONTEND + "/login?error=social");
        assertThat(response.getHeader(HttpHeaders.SET_COOKIE)).isNull();
    }

    private MockHttpServletResponse callback(String email) throws IOException {
        var now = Instant.now();
        var token = new OidcIdToken("id-token", now, now.plusSeconds(60),
                Map.of("sub", "sub-1", "email", email, "email_verified", true));
        var user = new DefaultOidcUser(List.of(), token);
        var authentication = new OAuth2AuthenticationToken(user, user.getAuthorities(), "google");
        var request = new MockHttpServletRequest();
        var session = new MockHttpSession();
        request.setSession(session);
        var response = new MockHttpServletResponse();

        handler.onAuthenticationSuccess(request, response, authentication);

        assertThat(session.isInvalid()).isTrue();
        return response;
    }
}

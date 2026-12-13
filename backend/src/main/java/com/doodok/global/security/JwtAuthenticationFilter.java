package com.doodok.global.security;

import com.doodok.domain.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final AccessTokens tokens;
    private final UserRepository users;
    private final SecurityExceptionHandler exceptionHandler;
    /**
     * 만료된 토큰을 무시하고 통과시킬 요청 (/api/auth/**). 로그인·재발급은 남아 있는 만료 토큰과 상관없이 처리해야 한다.
     * 그 밖의 요청은 로그인 없이 볼 수 있는 API여도 401 TOKEN_EXPIRED를 돌려준다. 익명으로 통과시키면
     * 프런트가 토큰을 재발급하지 않아, 판매자가 자기 판매글을 남의 글처럼(숨김이면 404로) 보게 된다.
     */
    private final RequestMatcher authRequests;

    public JwtAuthenticationFilter(AccessTokens tokens, UserRepository users,
                                   SecurityExceptionHandler exceptionHandler, RequestMatcher authRequests) {
        this.tokens = tokens;
        this.users = users;
        this.exceptionHandler = exceptionHandler;
        this.authRequests = authRequests;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization != null && authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            Optional<Long> userId;
            try {
                userId = tokens.verify(authorization.substring(7));
            } catch (CredentialsExpiredException exception) {
                if (authRequests.matches(request)) {
                    chain.doFilter(request, response);
                } else {
                    exceptionHandler.commence(request, response, exception);
                }
                return;
            }
            userId.flatMap(users::findByIdAndDeletedAtIsNull).ifPresent(user -> {
                var context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user, null,
                        AuthorityUtils.createAuthorityList("ROLE_" + user.getRole().name())));
                SecurityContextHolder.setContext(context);
            });
        }
        chain.doFilter(request, response);
    }
}

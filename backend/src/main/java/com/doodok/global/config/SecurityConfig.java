package com.doodok.global.config;

import com.doodok.domain.auth.OAuth2LoginHandler;
import com.doodok.domain.user.UserRepository;
import com.doodok.global.security.AccessTokens;
import com.doodok.global.security.JwtAuthenticationFilter;
import com.doodok.global.security.SecurityExceptionHandler;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final SecurityExceptionHandler securityExceptionHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, AccessTokens tokens, UserRepository users,
            CorsConfigurationSource apiCorsConfigurationSource, OAuth2LoginHandler oauth2LoginHandler) throws Exception {
        var paths = PathPatternRequestMatcher.withDefaults();
        RequestMatcher publicRequests = new OrRequestMatcher(
                paths.matcher("/actuator/health"),
                paths.matcher(HttpMethod.GET, "/v3/api-docs"),
                paths.matcher(HttpMethod.GET, "/v3/api-docs.yaml"),
                paths.matcher(HttpMethod.GET, "/v3/api-docs/**"),
                paths.matcher(HttpMethod.GET, "/swagger-ui.html"),
                paths.matcher(HttpMethod.GET, "/swagger-ui/**"),
                paths.matcher(HttpMethod.POST, "/api/auth/email-verifications"),
                paths.matcher(HttpMethod.POST, "/api/auth/email-verifications/confirm"),
                paths.matcher(HttpMethod.POST, "/api/auth/social/email-verifications"),
                paths.matcher(HttpMethod.POST, "/api/auth/social/email-verifications/confirm"),
                paths.matcher(HttpMethod.POST, "/api/auth/signup"),
                paths.matcher(HttpMethod.POST, "/api/auth/login"),
                paths.matcher(HttpMethod.POST, "/api/auth/refresh"),
                paths.matcher(HttpMethod.POST, "/api/auth/logout"),
                // 숫자만 허용해서 GET /api/books/search(로그인 필요)와 겹치지 않게 한다.
                paths.matcher(HttpMethod.GET, "/api/books/{bookId:\\d+}"),
                paths.matcher(HttpMethod.GET, "/api/books/{bookId:\\d+}/stats"),
                // 판매글 목록·상세는 둘러보기용이라 로그인 없이 본다. 토큰이 있으면 isMine 계산에 쓴다.
                paths.matcher(HttpMethod.GET, "/api/listings"),
                paths.matcher(HttpMethod.GET, "/api/listings/{listingId:\\d+}"),
                // 독후감 상세(비공개 글은 작성자만)와 책별 공개 독후감
                paths.matcher(HttpMethod.GET, "/api/reviews/{reviewId:\\d+}"),
                paths.matcher(HttpMethod.GET, "/api/reviews/books"),
                paths.matcher(HttpMethod.GET, "/api/books/{bookId:\\d+}/reviews"));
        http
                .cors(cors -> cors.configurationSource(apiCorsConfigurationSource))
                .csrf(csrf -> csrf.disable())
                .httpBasic(basic -> basic.disable())
                .formLogin(form -> form.disable())
                .logout(logout -> logout.disable())
                // 소셜 로그인: GET /api/auth/oauth/{provider}로 시작해 /login/oauth2/code/{provider}로 돌아온다.
                // 인가 요청(state)은 그 사이에만 HTTP 세션에 둔다. 성공하면 OAuth2LoginHandler가 토큰을 발급한다.
                // shortcut: 세션이 서버 메모리에 있어 서버가 여러 대면 콜백이 다른 서버로 가면 실패한다. 그때 쿠키 저장소로 바꾼다.
                .oauth2Login(oauth -> oauth
                        .authorizationEndpoint(endpoint -> endpoint.baseUri("/api/auth/oauth"))
                        .successHandler(oauth2LoginHandler)
                        .failureHandler(oauth2LoginHandler))
                .addFilterBefore(new JwtAuthenticationFilter(tokens, users, securityExceptionHandler,
                                paths.matcher("/api/auth/**")),
                        UsernamePasswordAuthenticationFilter.class)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(securityExceptionHandler)
                        .accessDeniedHandler(securityExceptionHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(publicRequests).permitAll()
                        .anyRequest().authenticated());

        return http.build();
    }

    @Bean
    CorsConfigurationSource apiCorsConfigurationSource(@Value("${doodok.cors.allowed-origins:}") String allowedOrigins) {
        var config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::strip)
                .filter(origin -> !origin.isEmpty())
                .toList());
        config.setAllowCredentials(true);
        config.validateAllowCredentials();
        config.setAllowedMethods(List.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setExposedHeaders(List.of("Location"));
        // 프리플라이트(OPTIONS) 결과를 브라우저가 1시간 캐시한다. 매 요청 앞의 OPTIONS 왕복을 줄인다. (Chrome은 최대 2시간)
        config.setMaxAge(3600L);
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    /**
     * 기본은 BCrypt. 저장값 앞에 {bcrypt} 같은 알고리즘 표시가 붙어서,
     * 나중에 알고리즘을 바꿔도 기존 비밀번호를 그대로 검증할 수 있다.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}

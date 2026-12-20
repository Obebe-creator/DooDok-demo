package com.doodok.domain.book;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;

@Configuration(proxyBeanMethods = false)
class BookSearchClientConfig {

    /**
     * 국립중앙도서관 인증키가 있으면 그것을 쓴다.
     * shortcut: 인증키 승인 전까지 카카오로 대신한다. 국립중앙도서관 실제 응답을 확인하면 카카오 클라이언트와 키를 지운다.
     */
    @Bean
    BookSearchClient bookSearchClient(@Value("${doodok.book.nlk-cert-key}") String nlkCertKey,
            @Value("${doodok.book.kakao-api-key}") String kakaoApiKey) {
        return StringUtils.hasText(nlkCertKey) ? new NlkBookSearchClient(nlkCertKey)
                : new KakaoBookSearchClient(kakaoApiKey);
    }
}

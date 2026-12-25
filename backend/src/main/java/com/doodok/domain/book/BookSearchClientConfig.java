package com.doodok.domain.book;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;

@Configuration(proxyBeanMethods = false)
class BookSearchClientConfig {

    /** 키가 둘 다 있으면 합쳐 쓰고({@link CombinedBookSearchClient}), 하나만 있으면 그것만 쓴다. */
    @Bean
    BookSearchClient bookSearchClient(@Value("${doodok.book.nlk-cert-key}") String nlkCertKey,
            @Value("${doodok.book.kakao-api-key}") String kakaoApiKey) {
        if (StringUtils.hasText(nlkCertKey) && StringUtils.hasText(kakaoApiKey)) {
            return new CombinedBookSearchClient(new NlkBookSearchClient(nlkCertKey),
                    new KakaoBookSearchClient(kakaoApiKey));
        }
        return StringUtils.hasText(nlkCertKey) ? new NlkBookSearchClient(nlkCertKey)
                : new KakaoBookSearchClient(kakaoApiKey);
    }
}

package com.doodok.domain.book;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.doodok.global.exception.BusinessException;
import com.doodok.support.FakeBookSearchClient;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class CombinedBookSearchClientTest {

    private static final String ISBN = "9788936433598";
    private static final ExternalBook NLK = new ExternalBook(ISBN, "채식주의자", "한강", "창비",
            LocalDate.of(2007, 10, 30), 15000, null, null, "813.7");
    private static final ExternalBook KAKAO = new ExternalBook(ISBN, "채식주의자 (리커버)", "한강", "창비(카카오)",
            null, 16000, "https://image/cover.jpg", "책소개");

    private final FakeBookSearchClient nlk = new FakeBookSearchClient();
    private final FakeBookSearchClient kakao = new FakeBookSearchClient();
    private final CombinedBookSearchClient client = new CombinedBookSearchClient(nlk, kakao);

    @Test
    void searchUsesKakao() {
        kakao.add(KAKAO);
        nlk.setUnavailable(true);

        assertThat(client.search("채식주의자", 1).items()).containsExactly(KAKAO);
    }

    @Test
    void findByIsbn13PrefersNlkAndFillsBlanksFromKakao() {
        nlk.add(NLK);
        kakao.add(KAKAO);

        assertThat(client.findByIsbn13(ISBN)).contains(new ExternalBook(ISBN, "채식주의자", "한강", "창비",
                LocalDate.of(2007, 10, 30), 15000, "https://image/cover.jpg", "책소개", "813.7"));
    }

    @Test
    void findByIsbn13FallsBackWhenOneSideMissesOrFails() {
        kakao.add(KAKAO);
        assertThat(client.findByIsbn13(ISBN)).contains(KAKAO);

        nlk.add(NLK);
        kakao.setUnavailable(true);
        assertThat(client.findByIsbn13(ISBN)).contains(NLK);
    }

    @Test
    void findByIsbn13ThrowsOnlyWhenNothingFoundAndOneSideFailed() {
        nlk.setUnavailable(true);
        assertThatThrownBy(() -> client.findByIsbn13(ISBN)).isInstanceOf(BusinessException.class);

        nlk.setUnavailable(false);
        assertThat(client.findByIsbn13(ISBN)).isEmpty();
    }
}

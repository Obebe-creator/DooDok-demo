package com.doodok.domain.book;

import com.doodok.global.exception.BusinessException;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * 국립중앙도서관 ISBN 서지정보 API. https://www.nl.go.kr/NL/contents/N31101030500.do
 * 서점(경쟁사) 링크 의무가 없는 공공 서지 데이터라 이것을 쓴다. 분류(KDC)도 준다.
 * 검색은 필드별이라 ISBN(10·13자리)은 isbn으로, 나머지는 서명(title)으로 찾는다.
 */
@Slf4j
public class NlkBookSearchClient implements BookSearchClient {

    static final int PAGE_SIZE = 10;
    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final RestClient restClient;
    private final String certKey;

    public NlkBookSearchClient(String certKey) {
        this(RestClient.builder().requestFactory(timeouts()), certKey);
    }

    /** 테스트에서 MockRestServiceServer를 붙인 builder를 넣는다. */
    NlkBookSearchClient(RestClient.Builder builder, String certKey) {
        this.restClient = builder.baseUrl("https://www.nl.go.kr").build();
        this.certKey = certKey;
    }

    private static SimpleClientHttpRequestFactory timeouts() {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        return factory;
    }

    @Override
    public Page search(String query, int page) {
        String compact = query.replace("-", "").replace(" ", "");
        String isbn13 = compact.matches("\\d{13}") ? compact
                : compact.matches("\\d{9}[\\dXx]") ? toIsbn13(compact) : null;
        Response response = isbn13 != null ? call("isbn", isbn13, page, PAGE_SIZE) : call("title", query, page, PAGE_SIZE);
        List<ExternalBook> items = response.docs().stream()
                .map(NlkBookSearchClient::toBook)
                .filter(Objects::nonNull)
                .toList();
        long total = parseLong(response.totalCount());
        return new Page(items, (long) page * PAGE_SIZE < total && page < MAX_PAGE);
    }

    @Override
    public Optional<ExternalBook> findByIsbn13(String isbn13) {
        return call("isbn", isbn13, 1, PAGE_SIZE).docs().stream()
                .map(NlkBookSearchClient::toBook)
                .filter(book -> book != null && book.isbn13().equals(isbn13))
                .findFirst();
    }

    /**
     * ISBN-10 → ISBN-13 (앞에 978, 끝 검증 숫자 다시 계산).
     * 국립중앙도서관 ISBN 검색은 앞부분 일치라 ISBN-10(978로 시작하지 않음)으로는 찾지 못한다. 옛날 책은 뒷면에 ISBN-10만 있다.
     */
    static String toIsbn13(String isbn10) {
        String body = "978" + isbn10.substring(0, 9);
        int sum = 0;
        for (int i = 0; i < 12; i++) {
            sum += (body.charAt(i) - '0') * (i % 2 == 0 ? 1 : 3);
        }
        return body + (10 - sum % 10) % 10;
    }

    private Response call(String field, String value, int page, int size) {
        try {
            // 공공 API가 JSON을 charset 없는 text/html로 보내는 경우가 있어 바이트로 받아 UTF-8로 직접 읽는다.
            byte[] bytes = restClient.get()
                    .uri(uri -> uri.path("/seoji/SearchApi.do")
                            .queryParam("cert_key", certKey)
                            .queryParam("result_style", "json")
                            .queryParam("page_no", page)
                            .queryParam("page_size", size)
                            // 검색어는 변수로 넘겨 값으로 인코딩한다. 주소에 직접 넣으면 {}가 변수 자리로, +가 공백으로 읽힌다.
                            .queryParam(field, "{value}")
                            .build(value))
                    .retrieve()
                    .body(byte[].class);
            String body = bytes == null ? null : new String(bytes, StandardCharsets.UTF_8);
            Response response = body == null ? null : JSON.readValue(body, Response.class);
            if (response == null || response.docs() == null) {
                // 인증키 오류(010·011) 등은 docs 없이 오류 코드만 온다.
                throw new RestClientException("Unexpected response: " + abbreviate(body));
            }
            return response;
        } catch (RestClientException | JacksonException e) {
            log.warn("NLK book search failed: {}", e.getMessage());
            throw new BusinessException(BookErrorCode.BOOK_SEARCH_UNAVAILABLE);
        }
    }

    /** ISBN-13이나 제목이 없는 문서, 전자책은 null (중고 거래·서재는 종이책 기준) */
    static ExternalBook toBook(Doc doc) {
        String isbn13 = blankToNull(doc.isbn());
        if (isbn13 == null || !isbn13.matches("\\d{13}") || blankToNull(doc.title()) == null
                || "Y".equals(doc.ebook())) {
            return null;
        }
        Integer price = parsePrice(doc.price());
        return new ExternalBook(isbn13, doc.title().strip(), cleanAuthor(doc.author()), blankToNull(doc.publisher()),
                parseDate(doc.publishDate()), price, blankToNull(doc.coverUrl()), blankToNull(doc.introduction()),
                blankToNull(doc.kdc()));
    }

    /**
     * 역할 표기를 떼고 쉼표로 잇는다. "지은이: 한강" → "한강", "헤르만 헤세 지음 ; 전영애 옮김" → "헤르만 헤세, 전영애".
     * 출판사가 입력한 그대로라 "저자 : …;역자 : …", "생텍주페리 지음 송태효 옮김", "글·그림: 백희나"처럼 형식이 제각각이다.
     * 이름 뒤 역할어는 공백 뒤에 따로 쓴 것만 뗀다. 붙여 쓴 것("홍길동지음")까지 떼면 이름 끝 음절이 잘릴 수 있다.
     */
    static String cleanAuthor(String value) {
        if (value == null) {
            return null;
        }
        // 이름 뒤 역할어를 구분자(;)로 바꿔, 역할어로만 이어진 "A 지음 B 옮김"도 사람별로 나눈다.
        String separated = value.replaceAll("\\s+(지음|옮김|엮음|그림|원작|편저|글|저|역|편|감수|著|譯)(?=[\\s,;]|$)", ";");
        String joined = Arrays.stream(separated.split(";"))
                .map(part -> part.replaceAll("^[\\s,]+|[\\s,]+$", "")
                        .replaceFirst("^[가-힣]{1,4}(\\s*[·,]\\s*[가-힣]{1,4})*\\s*:\\s*", ""))
                .filter(part -> !part.isBlank())
                .collect(Collectors.joining(", "));
        return joined.isEmpty() ? null : joined;
    }

    /** "20001220" 형태. 다른 형식이면 숫자만 모아 8자리일 때만 읽는다. */
    private static LocalDate parseDate(String value) {
        String digits = value == null ? "" : value.replaceAll("\\D", "");
        if (digits.length() != 8) {
            return null;
        }
        try {
            return LocalDate.parse(digits, DateTimeFormatter.BASIC_ISO_DATE);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    /** "9000", "9,000원" 모두 9000. 0 이하·숫자 없음은 null */
    private static Integer parsePrice(String value) {
        long price = parseLong(value);
        return price > 0 && price <= Integer.MAX_VALUE ? (int) price : null;
    }

    private static long parseLong(String value) {
        String digits = value == null ? "" : value.replaceAll("\\D", "");
        if (digits.isEmpty() || digits.length() > 18) {
            return 0;
        }
        return Long.parseLong(digits);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static String abbreviate(String body) {
        return body == null ? "null" : body.substring(0, Math.min(body.length(), 200));
    }

    record Response(@JsonProperty("TOTAL_COUNT") String totalCount, List<Doc> docs) {
    }

    /** 응답 값은 모두 문자열이다. */
    record Doc(
            @JsonProperty("TITLE") String title,
            @JsonProperty("AUTHOR") String author,
            @JsonProperty("PUBLISHER") String publisher,
            @JsonProperty("EA_ISBN") String isbn,
            @JsonProperty("PRE_PRICE") String price,
            @JsonProperty("PUBLISH_PREDATE") String publishDate,
            @JsonProperty("TITLE_URL") String coverUrl,
            @JsonProperty("BOOK_INTRODUCTION") String introduction,
            @JsonProperty("KDC") String kdc,
            @JsonProperty("EBOOK_YN") String ebook) {
    }
}

-- 로컬 개발용 샘플 데이터. Flyway 마이그레이션이 아니라 직접 실행한다. (백엔드를 한 번 띄워 테이블이 생긴 뒤)
--   docker exec -i doodok-postgres psql -U doodok -d doodok < docker/postgres/seed/dev-seed.sql
-- 다시 실행하면 이전 샘플을 지우고 새로 넣는다. 샘플 외의 데이터는 건드리지 않는다.
-- 샘플 계정: testseller001~010@example.com (닉네임 판매자001~010), testbuyer001~010@example.com (닉네임 구매자001~010)
-- 비밀번호는 모두 testtest00!  판매글은 testseller001·002에 모여 있고 나머지 판매자는 페이지 넘김용 글만 가진다.
-- 샘플 책 ISBN은 실제 책과 겹치지 않게 979-0(악보용 접두어)으로 만든다.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- 비밀번호 BCrypt 해시용. 앱은 DelegatingPasswordEncoder라 {bcrypt} 접두어를 붙인다.

DELETE FROM listings WHERE seller_id IN (SELECT id FROM users WHERE email LIKE '%@example.com')
                        OR book_id IN (SELECT id FROM books WHERE isbn13 LIKE '9790000000%');
DELETE FROM users WHERE email LIKE '%@example.com';
DELETE FROM books WHERE isbn13 LIKE '9790000000%';

INSERT INTO users (email, password_hash, nickname, role, created_at, updated_at)
SELECT kind || lpad(n::text, 3, '0') || '@example.com', '{bcrypt}' || crypt('testtest00!', gen_salt('bf', 10)),
       CASE kind WHEN 'testseller' THEN '판매자' ELSE '구매자' END || lpad(n::text, 3, '0'), 'USER', now(), now()
FROM unnest(ARRAY['testseller', 'testbuyer']) AS kind, generate_series(1, 10) AS n;

INSERT INTO books (isbn13, title, author, publisher, published_date, list_price, category, description, created_at, updated_at)
VALUES
  ('9790000000011', '바다로 가는 기차', '한서윤', '두독출판', '2021-03-15', 16800, '소설', '바닷가 마을로 떠난 세 사람의 여름.', now(), now()),
  ('9790000000028', '작은 습관의 과학', '이도현', '두독출판', '2019-08-01', 17500, '자기계발', NULL, now(), now()),
  ('9790000000035', '처음 배우는 자바 스프링', '박지훈', '코드북스', '2023-01-10', 32000, 'IT', '스프링 부트로 웹 서비스 만들기.', now(), now()),
  ('9790000000042', '고양이의 하루', '김하늘', '그림숲', '2020-11-20', 13000, '에세이', NULL, now(), now()),
  ('9790000000059', '조선의 밤', '정민재', '역사공방', '2018-05-05', 22000, '역사', NULL, now(), now()),
  ('9790000000066', '데이터로 보는 세상', '최유진', '코드북스', '2022-07-07', 25000, 'IT', NULL, now(), now()),
  ('9790000000073', '별을 세는 아이', '오세린', '그림숲', '2017-02-14', 12000, '동화', NULL, now(), now()),
  ('9790000000080', '아주 긴 제목을 가진 책: 줄바꿈과 말줄임이 제대로 되는지 확인하기 위한 부제까지 포함한 제목', '여러 저자', '두독출판', '2024-04-01', 19800, '소설', NULL, now(), now()),
  ('9790000000097', '가격 정보 없는 책', NULL, NULL, NULL, NULL, NULL, NULL, now(), now());

-- 목록은 id 최신순이라 오래된 글부터 넣어 id 순서와 작성 시각을 맞춘다.
-- 목록 페이지 넘김 확인용 판매 중 글 40개 (판매자·책·가격·거래 방법을 돌려 가며)
INSERT INTO listings (seller_id, book_id, title, price, condition_grade, trade_method, trade_place, shipping_fee, status, created_at, updated_at)
SELECT (SELECT id FROM users WHERE email = 'testseller' || lpad((n % 10 + 1)::text, 3, '0') || '@example.com'),
       (SELECT id FROM books WHERE isbn13 = (ARRAY['9790000000011', '9790000000028', '9790000000035', '9790000000042', '9790000000059', '9790000000066', '9790000000073'])[n % 7 + 1]),
       '샘플 판매글 ' || n, 3000 + (n * 700) % 20000, (ARRAY['S', 'A', 'B', 'C'])[n % 4 + 1],
       (ARRAY['DIRECT', 'DELIVERY', 'BOTH'])[n % 3 + 1],
       CASE WHEN n % 3 <> 1 THEN '샘플역 ' || n END,
       CASE WHEN n % 3 <> 0 THEN (n % 3) * 1500 END,
       'ON_SALE', now() - make_interval(days => 8 + n), now() - make_interval(days => 8 + n)
FROM generate_series(40, 1, -1) AS n;

-- 손으로 만든 판매글: 상태·등급·거래 방법·할인율의 여러 경우
INSERT INTO listings (seller_id, book_id, title, price, condition_grade, description, trade_method, trade_place, shipping_fee, status, created_at, updated_at, deleted_at)
SELECT (SELECT id FROM users WHERE email = l.seller), (SELECT id FROM books WHERE isbn13 = l.isbn),
       l.title, l.price, l.grade, l.descr, l.method, l.place, l.fee, l.status, now() - l.age, now() - l.age, l.deleted
FROM (VALUES
  ('testseller001@example.com', '9790000000011', '바다로 가는 기차 팝니다', 9000, 'S', E'한 번 읽었어요.\n밑줄 없고 깨끗합니다.', 'DIRECT', '강남역 2번 출구', NULL::int, 'ON_SALE', interval '1 hour', NULL::timestamptz),
  ('testseller001@example.com', '9790000000028', '작은 습관의 과학', 8000, 'A', NULL, 'DELIVERY', NULL, 3500, 'ON_SALE', interval '3 hours', NULL),
  ('testseller001@example.com', '9790000000035', '스프링 입문서 (형광펜 조금)', 15000, 'B', '앞부분 형광펜 표시 있어요.', 'BOTH', '신촌역', 4000, 'ON_SALE', interval '1 day', NULL),
  ('testseller001@example.com', '9790000000042', '고양이의 하루 예약중', 7000, 'A', NULL, 'DIRECT', '홍대입구역', NULL, 'RESERVED', interval '2 days', NULL),
  ('testseller001@example.com', '9790000000059', '조선의 밤 (판매완료)', 10000, 'B', NULL, 'DELIVERY', NULL, 0, 'SOLD', interval '5 days', NULL),
  ('testseller001@example.com', '9790000000066', '숨겨 둔 판매글', 12000, 'S', '숨김 상태 확인용', 'DIRECT', '잠실역', NULL, 'HIDDEN', interval '6 days', NULL),
  ('testseller001@example.com', '9790000000073', '삭제된 판매글', 5000, 'C', NULL, 'DIRECT', '서울역', NULL, 'ON_SALE', interval '7 days', now()),
  ('testseller002@example.com', '9790000000011', '바다로 가는 기차 (상태 보통)', 6000, 'C', '책등에 손때 있어요.', 'DELIVERY', NULL, 3000, 'ON_SALE', interval '2 hours', NULL),
  ('testseller002@example.com', '9790000000035', '스프링 책 새것', 28000, 'S', NULL, 'DELIVERY', NULL, 0, 'ON_SALE', interval '4 hours', NULL),
  ('testseller002@example.com', '9790000000066', '데이터로 보는 세상', 26000, 'A', '정가보다 비싸게 올린 경우 (할인율 표시 없음)', 'BOTH', '판교역', 3000, 'ON_SALE', interval '8 hours', NULL),
  ('testseller002@example.com', '9790000000080', '긴 제목 책', 9900, 'B', NULL, 'DIRECT', '아주 긴 거래 장소 이름: 서울특별시 마포구 어딘가 카페 앞 벤치 옆 자전거 거치대', NULL, 'ON_SALE', interval '12 hours', NULL),
  ('testseller002@example.com', '9790000000097', '정가 없는 책 (무료 나눔)', 0, 'B', NULL, 'DIRECT', '수원역', NULL, 'ON_SALE', interval '3 days', NULL),
  ('testseller002@example.com', '9790000000059', '조선의 밤 숨김', 15000, 'A', NULL, 'DELIVERY', NULL, 3500, 'HIDDEN', interval '4 days', NULL)
) AS l(seller, isbn, title, price, grade, descr, method, place, fee, status, age, deleted)
ORDER BY l.age DESC;

COMMIT;

SELECT status, count(*) FROM listings WHERE deleted_at IS NULL AND book_id IN (SELECT id FROM books WHERE isbn13 LIKE '9790000000%') GROUP BY status ORDER BY status;

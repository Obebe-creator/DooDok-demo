-- 입고 알림은 알림 기능을 만들 때 다시 설계한다. 발송 기능 없이 설정만 저장하던 컬럼을 지운다.
ALTER TABLE bookshelf_items DROP COLUMN notify_on_listing;

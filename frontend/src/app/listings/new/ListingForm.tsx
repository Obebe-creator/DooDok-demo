"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CameraIcon } from "@/components/icons";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { discountRate, won } from "@/components/listing/price";
import { Button, ConfirmDialog, Container, ErrorNotice, Eyebrow, inputClass } from "@/components/ui";
import { ApiError, listingApi, type ListingDetailResponse } from "@/lib/api";
import { cn } from "@/lib/cn";
import { canGoBackInSite } from "@/lib/inSiteNavigation";
import { useLeaveConfirm } from "@/lib/useLeaveConfirm";
import { BookPicker } from "@/components/book/BookPicker";
import { ConditionPicker } from "./ConditionPicker";
import { Field, MoneyInput } from "./Field";
import { ListingPreview } from "./ListingPreview";
import {
  errorId,
  fieldIds,
  initialValues,
  isDirty,
  LIMITS,
  needsPlace,
  needsShippingFee,
  toCreateRequest,
  toUpdateRequest,
  validate,
  valuesOf,
  type ListingField,
  type ListingFormErrors,
  type ListingFormValues,
} from "./listingValues";
import { TradeMethodPicker } from "./TradeMethodPicker";

/**
 * 판매글 등록·수정 폼. 상태·제출·배치만 맡고, 칸은 Field와 각 Picker가 그린다.
 * listing을 주면 수정 폼이다. 책은 바꿀 수 없고, 저장하면 판매글 상세로 간다.
 */
export function ListingForm({ listing }: { listing?: ListingDetailResponse }) {
  const router = useRouter();
  const [initial] = useState(() => (listing ? valuesOf(listing) : initialValues));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  const [formError, setFormError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const leave = useLeaveConfirm(!submitted && isDirty(values, initial));

  /** 값을 바꾸면 그 칸의 에러를 지운다. 거래 방법을 바꾸면 장소·배송비 에러도 함께 지운다. */
  function update<K extends keyof ListingFormValues>(key: K, value: ListingFormValues[K], ...cleared: ListingField[]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      for (const field of cleared) delete next[field];
      return next;
    });
  }

  /** 들어온 곳이 사이트 안이면 뒤로, 바로 열었으면 홈(수정이면 판매글 상세)으로 */
  const goBack = () => (canGoBackInSite() ? router.back() : router.push(listing ? `/listings/${listing.id}` : "/"));
  const text = listing ? editText : newText;

  // 에러를 그린 뒤 첫 에러 칸으로 포커스를 옮긴다. 제출 중에는 칸이 잠겨(disabled) 바로 옮길 수 없다.
  const focusAfterRender = useRef<ListingFormErrors | null>(null);
  useEffect(() => {
    const shown = focusAfterRender.current;
    if (!shown) return;
    focusAfterRender.current = null;
    const first = (Object.keys(fieldIds) as ListingField[]).find((field) => shown[field]);
    if (first) document.getElementById(fieldIds[first])?.focus();
  });

  function showErrors(found: ListingFormErrors) {
    setErrors(found);
    focusAfterRender.current = found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const found = validate(values);
    showErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const saved = listing
        ? await listingApi.update(listing.id, toUpdateRequest(values, listing))
        : await listingApi.create(toCreateRequest(values));
      setSubmitted(true);
      // 뒤로 가기로 작성 폼에 돌아오지 않게 replace
      router.replace(`/listings/${saved.id}`);
    } catch (cause) {
      setSubmitting(false);
      if (!(cause instanceof ApiError)) return setFormError(cause);
      if (cause.code === "INVALID_TRADE_OPTION") return showErrors({ tradeMethod: cause.message });
      if (cause.code === "BOOK_NOT_FOUND") return showErrors({ bookId: "책 정보를 찾지 못했어요. 다시 골라 주세요." });
      const known = cause.fieldErrors.filter(({ field }) => field in fieldIds);
      showErrors(Object.fromEntries(known.map(({ field, reason }) => [field, reason])));
      if (known.length < cause.fieldErrors.length || known.length === 0) setFormError(cause);
    }
  }

  const { book } = values;
  const discount = discountRate(values.price === "" ? null : Number(values.price), book?.listPrice ?? null);
  /** 에러가 있는 칸만 에러 문구 id를 돌려준다. (aria-describedby) */
  const describe = (field: ListingField) => (errors[field] ? errorId(field) : undefined);

  return (
    <>
      <PageTopBar title={text.title} onBack={() => leave.requestLeave(goBack)} />

      <Container className="grid gap-10 pb-32 pt-6 md:grid-cols-[minmax(0,680px)_minmax(260px,400px)] md:justify-between md:gap-8 md:pb-20 md:pt-14 lg:gap-14">
        <form noValidate onSubmit={submit} className="grid min-w-0 gap-8">
          {/* 제출 중에는 모든 칸을 잠근다. 응답을 기다리는 동안 바꾼 값이 요청에 들어가지 않고 버려지지 않게 */}
          <fieldset disabled={submitting} className="contents">
            <div className="hidden gap-2 md:grid">
              <Eyebrow>{text.eyebrow}</Eyebrow>
              <h1 className="text-4xl font-medium">{text.title}</h1>
              <p className="text-muted">{text.lead}</p>
            </div>

            <Field label="책" htmlFor={book ? undefined : fieldIds.bookId} error={errors.bookId} errorId={errorId("bookId")}>
              <BookPicker
                inputId={fieldIds.bookId}
                book={book}
                onChange={(next) => update("book", next, "bookId")}
                invalid={Boolean(errors.bookId)}
                describedBy={describe("bookId")}
                locked={Boolean(listing)}
              />
            </Field>

            <Field label="사진" optional>
              <div
                aria-disabled="true"
                className="grid size-24 place-items-center rounded-xl border border-dashed border-muted/50 text-muted"
              >
                <span className="grid justify-items-center gap-1 text-sm">
                  <CameraIcon className="size-6" />
                  준비 중
                </span>
              </div>
              <p className="text-[13px] text-muted">사진 올리기는 준비 중이에요. 곧 표지, 펼친 면, 손상된 부분을 최대 5장까지 올릴 수 있어요.</p>
            </Field>

            <Field
              label="제목"
              htmlFor={fieldIds.title}
              counter={`${values.title.length}/${LIMITS.title}`}
              error={errors.title}
              errorId={errorId("title")}
            >
              <input
                id={fieldIds.title}
                value={values.title}
                onChange={(event) => update("title", event.target.value, "title")}
                maxLength={LIMITS.title}
                placeholder="예: 아몬드 · 한 번 읽고 깨끗해요"
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={describe("title")}
                className={inputClass}
              />
            </Field>

            <ConditionPicker
              value={values.conditionGrade}
              onChange={(grade) => update("conditionGrade", grade, "conditionGrade")}
              error={errors.conditionGrade}
            />

            <Field label="가격" htmlFor={fieldIds.price} error={errors.price} errorId={errorId("price")}>
              <MoneyInput
                id={fieldIds.price}
                value={values.price}
                onChange={(digits) => update("price", digits, "price")}
                errorId={describe("price")}
                placeholder="0"
              />
              {discount !== null && book?.listPrice != null && (
                <p className="text-[13px] text-accent-strong">정가 {won(book.listPrice)}보다 {discount}% 저렴해요</p>
              )}
            </Field>

            <div className="grid gap-4">
              <TradeMethodPicker
                value={values.tradeMethod}
                onChange={(method) => update("tradeMethod", method, "tradeMethod", "tradePlace", "shippingFee")}
                error={errors.tradeMethod}
              />
              <div className={cn("grid gap-4", values.tradeMethod === "BOTH" && "md:grid-cols-2")}>
                {needsPlace(values.tradeMethod) && (
                  <Field label="거래 장소" htmlFor={fieldIds.tradePlace} error={errors.tradePlace} errorId={errorId("tradePlace")}>
                    <input
                      id={fieldIds.tradePlace}
                      value={values.tradePlace}
                      onChange={(event) => update("tradePlace", event.target.value, "tradePlace")}
                      maxLength={LIMITS.tradePlace}
                      placeholder="예: 역삼역 3번 출구"
                      aria-invalid={errors.tradePlace ? true : undefined}
                      aria-describedby={describe("tradePlace")}
                      className={inputClass}
                    />
                  </Field>
                )}
                {needsShippingFee(values.tradeMethod) && (
                  <Field label="배송비" htmlFor={fieldIds.shippingFee} error={errors.shippingFee} errorId={errorId("shippingFee")}>
                    <MoneyInput
                      id={fieldIds.shippingFee}
                      value={values.shippingFee}
                      onChange={(digits) => update("shippingFee", digits, "shippingFee")}
                      errorId={describe("shippingFee")}
                      placeholder="배송비 포함이면 0"
                    />
                  </Field>
                )}
              </div>
            </div>

            <Field
              label="설명"
              htmlFor={fieldIds.description}
              counter={`선택 · ${values.description.length}/${LIMITS.description}`}
              error={errors.description}
              errorId={errorId("description")}
            >
              <textarea
                id={fieldIds.description}
                value={values.description}
                onChange={(event) => update("description", event.target.value, "description")}
                maxLength={LIMITS.description}
                rows={5}
                placeholder="구매 시기, 읽은 횟수, 밑줄·필기 여부를 적어 주면 거래가 빨라져요."
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={describe("description")}
                className={cn(inputClass, "h-auto min-h-36 resize-y py-3")}
              />
            </Field>

            <ErrorNotice error={formError} />

            {/* 모바일은 화면 아래 고정 바, 데스크톱은 폼 끝의 버튼 줄 */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-background px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:static md:flex md:justify-end md:gap-3 md:border-0 md:bg-transparent md:p-0">
              <Button variant="outline" size="lg" className="hidden md:inline-flex" onClick={() => leave.requestLeave(goBack)}>
                취소
              </Button>
              <Button type="submit" size="lg" className="w-full shadow-card md:w-auto md:min-w-[220px]" disabled={submitting}>
                {submitting ? text.submitting : text.submit}
              </Button>
            </div>
          </fieldset>
        </form>

        <ListingPreview values={values} />
      </Container>

      <ConfirmDialog
        open={leave.open}
        title={text.leaveTitle}
        description="지금 나가면 입력한 내용이 저장되지 않아요."
        cancelLabel={text.stay}
        confirmLabel="나가기"
        onCancel={leave.cancelLeave}
        onConfirm={leave.confirmLeave}
      />
    </>
  );
}

const newText = {
  title: "책 판매하기",
  eyebrow: "Sell a Book",
  lead: "책을 고르고, 상태와 가격만 정하면 돼요.",
  submit: "판매글 올리기",
  submitting: "올리는 중…",
  leaveTitle: "작성을 그만둘까요?",
  stay: "계속 작성",
};

const editText = {
  title: "판매글 수정",
  eyebrow: "Edit Listing",
  lead: "책은 바꿀 수 없어요. 다른 책이면 새 판매글을 올려 주세요.",
  submit: "수정 완료",
  submitting: "저장하는 중…",
  leaveTitle: "수정을 그만둘까요?",
  stay: "계속 수정",
};

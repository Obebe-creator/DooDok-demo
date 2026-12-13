"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BookPicker } from "@/components/book/BookPicker";
import { Cover } from "@/components/listing/Cover";
import { Button, ConfirmDialog, ErrorNotice, inputClass } from "@/components/ui";
import { ApiError, reviewApi, type Review } from "@/lib/api";
import { cn } from "@/lib/cn";
import { canGoBackInSite } from "@/lib/inSiteNavigation";
import { useLeaveConfirm } from "@/lib/useLeaveConfirm";
import { Field } from "../listings/new/Field";
import { CONTENT_LIMITS, emptyValues, toContent, today, validate, valuesOf, type ReviewField, type ReviewFormErrors, type ReviewFormValues } from "./reviewValues";

const scopes = [
  { value: "PUBLIC", label: "공개", help: "공개하면 이 책의 독후감 목록에 보여요." },
  { value: "PRIVATE", label: "비공개", help: "비공개 글은 나만 볼 수 있어요." },
] as const;

/** 서버 fieldErrors 중 폼 칸에 붙일 수 있는 이름 */
const formFields: readonly ReviewField[] = ["bookId", "rating", "readDate", "content"];
const errorId = (field: ReviewField) => `review-${field}-error`;

/** 독후감 쓰기·수정 폼. review가 있으면 수정이고, 책은 바꿀 수 없다. */
export function ReviewForm({ review }: { review?: Review }) {
  const router = useRouter();
  const initial = review ? valuesOf(review) : emptyValues;
  const [values, setValues] = useState<ReviewFormValues>(initial);
  const [errors, setErrors] = useState<ReviewFormErrors>({});
  const [formError, setFormError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const dirty = !done && JSON.stringify(values) !== JSON.stringify(initial);
  const leave = useLeaveConfirm(dirty);

  function update<K extends keyof ReviewFormValues>(key: K, value: ReviewFormValues[K], field?: ReviewField) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (field) setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError(null);
    const first = Object.keys(found)[0] as ReviewField | undefined;
    if (first) return document.getElementById(`review-${first}`)?.focus();

    setSubmitting(true);
    try {
      const saved = review
        ? await reviewApi.update(review.id, toContent(values))
        : await reviewApi.create({ bookId: values.book!.id, ...toContent(values) });
      setDone(true);
      router.replace(`/reviews/${saved.id}`);
    } catch (cause) {
      const known = cause instanceof ApiError ? cause.fieldErrors.filter(({ field }) => (formFields as readonly string[]).includes(field)) : [];
      setErrors(Object.fromEntries(known.map(({ field, reason }) => [field, reason])));
      if (known.length === 0) setFormError(cause);
      setSubmitting(false);
    }
  }

  /** 수정은 상세로, 쓰기는 사이트 안에서 왔으면 뒤로, 바로 열었으면 홈으로 */
  const goBack = () => (review ? router.push(`/reviews/${review.id}`) : canGoBackInSite() ? router.back() : router.push("/"));
  const scope = scopes.find(({ value }) => value === values.visibility)!;

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-7 rounded-2xl border border-line bg-surface p-5 md:p-7">
      {/* 저장 중에 고친 내용은 요청에 들어가지 않고 이동하며 사라지므로 칸을 잠근다. */}
      <fieldset disabled={submitting} className="contents">
      <Field label="책" htmlFor="review-bookId" error={errors.bookId} errorId={errorId("bookId")}>
        {review ? (
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-background p-4">
            <Cover title={review.book.title} imageUrl={review.book.coverImageUrl} className="aspect-[2/3] w-12 shrink-0 p-1 text-[8px]" />
            <div className="grid min-w-0">
              <p className="truncate text-lg font-medium">{review.book.title}</p>
              {review.book.author && <p className="truncate text-sm text-muted">{review.book.author}</p>}
            </div>
          </div>
        ) : (
          <BookPicker
            inputId="review-bookId"
            book={values.book}
            onChange={(book) => update("book", book, "bookId")}
            invalid={!!errors.bookId}
            describedBy={errors.bookId ? errorId("bookId") : undefined}
          />
        )}
        {!review && <p className="text-[13px] text-muted">독후감을 쓴 책은 내 서재의 읽은 책에 담겨요.</p>}
      </Field>

      <div className="flex flex-wrap gap-x-10 gap-y-6">
        <Field label="별점" as="fieldset" error={errors.rating} errorId={errorId("rating")}>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer text-3xl leading-none has-focus-visible:outline-2 has-focus-visible:outline-accent-strong">
                <input
                  id={n === 1 ? "review-rating" : undefined}
                  type="radio"
                  name="rating"
                  value={n}
                  checked={values.rating === n}
                  onChange={() => update("rating", n, "rating")}
                  className="sr-only"
                />
                <span aria-hidden="true" className={cn("block p-1", n <= values.rating ? "text-accent" : "text-line")}>★</span>
                <span className="sr-only">{n}점</span>
              </label>
            ))}
          </div>
        </Field>

        <Field label="읽은 날짜" htmlFor="review-readDate" optional error={errors.readDate} errorId={errorId("readDate")}>
          <input
            id="review-readDate"
            type="date"
            value={values.readDate}
            max={today()}
            onChange={(event) => update("readDate", event.target.value, "readDate")}
            aria-invalid={!!errors.readDate || undefined}
            aria-describedby={errors.readDate ? errorId("readDate") : undefined}
            className={cn(inputClass, "w-48")}
          />
        </Field>
      </div>

      <Field
        label="독후감"
        htmlFor="review-content"
        counter={`${values.content.length.toLocaleString()}/${CONTENT_LIMITS.max.toLocaleString()}`}
        error={errors.content}
        errorId={errorId("content")}
      >
        <textarea
          id="review-content"
          rows={10}
          value={values.content}
          maxLength={CONTENT_LIMITS.max}
          onChange={(event) => update("content", event.target.value, "content")}
          placeholder={`어떤 문장이 남았나요? ${CONTENT_LIMITS.min}자 이상 써 주세요.`}
          aria-invalid={!!errors.content || undefined}
          aria-describedby={errors.content ? errorId("content") : undefined}
          className={cn(inputClass, "h-auto resize-y py-3 leading-relaxed")}
        />
      </Field>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div role="radiogroup" aria-label="공개 범위" className="inline-flex rounded-full bg-cream-soft p-1">
            {scopes.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={values.visibility === value}
                onClick={() => update("visibility", value)}
                className="h-9 rounded-full px-4 text-sm font-medium text-brand aria-checked:bg-brand aria-checked:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
              >
                {label}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-2 text-[15px]">
            <input type="checkbox" checked={values.hasSpoiler} onChange={(event) => update("hasSpoiler", event.target.checked)} className="size-4.5 accent-brand" />
            스포일러가 있어요
          </label>
        </div>
        <p className="text-[13px] text-muted">{scope.help}</p>
      </div>
      </fieldset>

      <ErrorNotice error={formError} />

      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="lg" onClick={() => leave.requestLeave(goBack)} disabled={submitting}>취소</Button>
        <Button type="submit" size="lg" disabled={submitting}>{submitting ? "저장하는 중…" : review ? "수정" : "등록"}</Button>
      </div>

      <ConfirmDialog
        open={leave.open}
        title="작성을 그만둘까요?"
        description="쓰던 내용은 저장되지 않아요."
        cancelLabel="계속 쓰기"
        confirmLabel="나가기"
        onCancel={leave.cancelLeave}
        onConfirm={leave.confirmLeave}
      />
    </form>
  );
}

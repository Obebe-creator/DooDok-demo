import type { Metadata } from "next";
import { NewReview } from "./NewReview";

export const metadata: Metadata = { title: "독후감 쓰기 · DooDok" };

export default function NewReviewPage() {
  return <NewReview />;
}

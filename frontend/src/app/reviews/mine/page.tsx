import type { Metadata } from "next";
import { MyReviews } from "./MyReviews";

export const metadata: Metadata = { title: "내 독후감 · DooDok" };

export default function MyReviewsPage() {
  return <MyReviews />;
}

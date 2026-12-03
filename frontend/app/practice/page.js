// app/practice/page.js
import PracticeClient from "./practice-client";

export const metadata = {
  title: "Free Aptitude Practice Test – Quant, Logical & Verbal",
  description:
    "Practise free aptitude questions in Quantitative, Logical Reasoning and Verbal. Timed quizzes, instant answers with explanations, and daily streaks.",
  alternates: {
    canonical: "https://www.inscovia.com/practice",
  },
  openGraph: {
    title: "Free Aptitude Practice Test – Quant, Logical & Verbal",
    description: "Timed aptitude quizzes with instant answers and explanations.",
    url: "https://www.inscovia.com/practice",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Aptitude Practice Test – Quant, Logical & Verbal",
    description: "Timed aptitude quizzes with instant answers and explanations.",
  },
};

export default function PracticePage() {
  return <PracticeClient />;
}
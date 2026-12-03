// app/colleges/page.jsx
import { Suspense } from "react";
import CollegesClient from "./colleges-client";
import Footer from "../../components/Footer";

export const metadata = {
  title: "Colleges in India – Courses, Fees & Admission",
  description:
    "Explore colleges across India. Compare courses, fees, admission details and locations to find the right college for you.",
  alternates: {
    canonical: "https://www.inscovia.com/colleges",
  },
  openGraph: {
    title: "Colleges in India – Courses, Fees & Admission",
    description:
      "Compare colleges across India by courses, fees and location.",
    url: "https://www.inscovia.com/colleges",
    type: "website",
  },
};

export default function CollegesPage() {
  return (
    <>
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8 text-center text-gray-400 text-sm">Loading colleges...</div>}>
        <CollegesClient />
      </Suspense>
      <Footer />
    </>
  );
}
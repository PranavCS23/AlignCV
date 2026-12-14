import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AlignCV — Make your experience easier to see",
  description: "Improve how you present your real experience. Review evidence, refine your resume and decide what changes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

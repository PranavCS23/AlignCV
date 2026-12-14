import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "AlignCV — Make your experience count",
  description: "Humanize your resume and align your real experience with a job description."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}

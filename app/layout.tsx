import type { Metadata, Viewport } from "next";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Blueprint Builder: a prototype for cynbit.in",
  description:
    "An unofficial prototype that turns a few plain questions into a package, an itemised estimate and a ready-to-send project brief.",
  // A candidate prototype should not compete with the real site in search.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f7fafa" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${manrope.variable} ${jakarta.variable}`}>
      <body>{children}</body>
    </html>
  );
}

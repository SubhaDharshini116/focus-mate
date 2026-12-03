import type { Metadata } from "next";
import { Poppins, Commissioner } from "next/font/google";
import "./globals.css";
import { FocusMateProvider } from "@/context/FocusMateContext";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const commissioner = Commissioner({
  variable: "--font-commissioner",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Focus Mate — Smart Productivity and Task Management Platform",
  description:
    "Plan Better. Focus Deeper. Achieve More. Smart productivity, focus timer, goal tracking, and daily planner.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${commissioner.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-light-background text-dark-navy font-body antialiased">
        <FocusMateProvider>{children}</FocusMateProvider>
      </body>
    </html>
  );
}

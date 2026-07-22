import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Advanced RAG System - Udemy VTT Course Intelligence",
  description: "Advanced RAG project with Guardrails, Query Translation, Router, Qdrant Vector Search, Re-ranking, and CRAG for Udemy course VTT files.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

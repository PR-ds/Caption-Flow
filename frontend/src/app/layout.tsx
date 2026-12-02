import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Project Flow — AI-Powered Project & Workflow Management",
  description:
    "Enterprise-grade platform for projects, Kanban tasks, document management, team collaboration, and AI-assisted workflows—completely free and unlocked for every team.",
  keywords: [
    "project management",
    "AI workflows",
    "Kanban board",
    "team collaboration",
    "document center",
    "Project Flow",
  ],
  openGraph: {
    title: "Project Flow — AI-Powered Workspace",
    description:
      "Manage projects, tasks, documents, and team collaboration with an integrated AI Copilot.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased selection:bg-brand-500/30`}>
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

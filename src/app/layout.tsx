import type { Metadata } from "next";
import "./globals.css";
import { getCurrentUser } from "@/lib/session-server";
import { Sidebar } from "@/components/sidebar";

export const metadata: Metadata = {
  title: "QA Bug Tracker",
  description:
    "Full-stack bug tracking and test management platform — Next.js, TypeScript, Prisma, role-based access, QA dashboard.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar user={user} />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

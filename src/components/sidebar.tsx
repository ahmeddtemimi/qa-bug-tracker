"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RoleBadge } from "./badges";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/bugs", label: "Bugs" },
  { href: "/test-cases", label: "Test Cases" },
  { href: "/projects", label: "Projects" },
];

export function Sidebar({
  user,
}: {
  user: { name: string; email: string; role: string } | null;
}) {
  const pathname = usePathname();
  const router = useRouter();

  if (!user) return null;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex w-full shrink-0 flex-col bg-slate-900 text-slate-100 md:min-h-screen md:w-60">
      <div className="px-5 py-5">
        <p className="text-lg font-bold tracking-tight">QA Bug Tracker</p>
        <p className="text-xs text-slate-400">Bug tracking &amp; test management</p>
      </div>
      <nav className="flex gap-1 px-3 md:flex-col">
        {NAV.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto px-5 py-5">
        <p className="text-sm font-semibold">{user.name}</p>
        <p className="mb-2 truncate text-xs text-slate-400">{user.email}</p>
        <div className="flex items-center gap-3">
          <RoleBadge role={user.role} />
          <button
            onClick={logout}
            className="text-xs font-medium text-slate-300 underline-offset-2 hover:text-white hover:underline"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

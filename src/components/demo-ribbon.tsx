import Link from "next/link";
import { demoMode } from "@/server/env";

/**
 * One butter-yellow line on top of every screen while the public demo runs. Its text lines up
 * with the screen below: the phone column on customer pages, the full-width shell for staff.
 */
export function DemoRibbon({ wide = false }: { wide?: boolean }) {
  if (!demoMode()) return null;
  return (
    <aside
      aria-label="Mode demo"
      className="bg-butter pt-[env(safe-area-inset-top)] text-[0.8125rem] text-butter-ink"
    >
      <div
        className={`mx-auto flex min-h-11 items-center justify-between gap-4 px-4 ${wide ? "sm:px-6" : "max-w-md"}`}
      >
        <span className="truncate">Demo, tanpa uang sungguhan</span>
        {/* The ribbon is one line, but the link still gets a full 44 px thumb target. */}
        <Link
          href="/demo"
          className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 font-semibold underline underline-offset-4"
        >
          Coba sebagai
        </Link>
      </div>
    </aside>
  );
}

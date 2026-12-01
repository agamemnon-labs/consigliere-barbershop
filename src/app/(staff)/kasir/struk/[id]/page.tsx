import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { ReceiptCard } from "@/components/receipt";
import { StaffShell } from "@/components/staff-shell";
import { brand } from "@/config/brand";
import { getDb } from "@/db";
import { phoneLabel } from "@/domain/booking";
import { wahaNumber } from "@/server/chat/waha";
import { getReceipt } from "@/server/checkout";
import { requireStaff } from "@/server/session";
import { CashierTabs } from "../../tabs";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Struk", robots: { index: false } };

/** A receipt sized for a 58 mm thermal printer; the browser's print dialog does the rest. */
export default function ReceiptPage({ params }: PageProps<"/kasir/struk/[id]">) {
  return (
    <StaffShell title="Kasir" allow={["cashier", "admin", "owner"]} tabs={<CashierTabs />}>
      <Suspense fallback={<p className="p-6 text-muted">Membuka struk…</p>}>
        <Receipt params={params} />
      </Suspense>
    </StaffShell>
  );
}

async function Receipt({ params }: { params: PageProps<"/kasir/struk/[id]">["params"] }) {
  const staff = await requireStaff(["cashier", "admin", "owner"]);
  const { id } = await params;
  const receipt = await getReceipt(await getDb(), id);
  if (!receipt) notFound();
  if (staff.role === "cashier" && staff.branchId !== receipt.tx.branchId) notFound();
  const waNumber = wahaNumber();

  return (
    <div className="px-6 py-8">
      <div className="mx-auto mb-6 flex max-w-[22rem] items-center justify-between print:hidden">
        <Link
          href="/kasir"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-[0.9375rem] font-medium hover:bg-sunk"
        >
          <ArrowLeftIcon />
          Antrean
        </Link>
        <PrintButton />
      </div>

      <ReceiptCard
        receipt={receipt}
        footer={
          <>
            {waNumber ? <p className="mt-1">Struk di WhatsApp: {phoneLabel(waNumber)}, ketik STRUK</p> : null}
            <p className="mt-1">Struk di Telegram: t.me/{brand.telegramBot}, ketik /struk</p>
          </>
        }
      />
    </div>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReceiptCard } from "@/components/receipt";
import { Screen } from "@/components/screen";
import { getDb } from "@/db";
import { getReceipt } from "@/server/checkout";

export const metadata: Metadata = { title: "Struk", robots: { index: false } };

/**
 * The customer's copy of a counter receipt, linked from the receipt the chatbot sends.
 * The id is a random UUID, so only whoever got the link can open it.
 */
export default function CustomerReceiptPage({ params }: PageProps<"/struk/[id]">) {
  return (
    <Screen back={{ href: "/", label: "Beranda" }}>
      <h1 className="sr-only">Struk</h1>
      <Suspense fallback={<div aria-busy className="h-120 rounded-2xl bg-sunk" />}>
        <Receipt params={params} />
      </Suspense>
    </Screen>
  );
}

async function Receipt({ params }: { params: PageProps<"/struk/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const receipt = await getReceipt(await getDb(), id);
  if (!receipt) notFound();
  return <ReceiptCard receipt={receipt} />;
}

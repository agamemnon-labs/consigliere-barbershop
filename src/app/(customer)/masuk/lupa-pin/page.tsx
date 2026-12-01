import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { wahaNumber, waMeLink } from "@/server/chat/waha";
import { ResetPinForm } from "./reset-form";

export const metadata: Metadata = { title: "Lupa PIN", robots: { index: false } };

export default function ForgotPinPage() {
  // The bot only writes to numbers that wrote to it first.
  const bot = wahaNumber();
  return (
    <Screen back={{ href: "/masuk", label: "Masuk" }}>
      <h1 className="text-[2rem] leading-tight">Lupa PIN</h1>
      <p className="mt-2 text-muted">
        Kami kirim kode 6 angka ke WhatsApp-mu. Kasir tidak akan pernah memintanya.
      </p>
      {bot ? (
        <p className="mt-2 text-[0.9375rem] text-muted">
          Belum pernah chat ke WhatsApp kami?{" "}
          <a
            href={waMeLink(bot, "Halo")}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-fg"
          >
            Sapa dulu di sini
          </a>
          , baru minta kode.
        </p>
      ) : null}
      <div className="mt-6">
        <ResetPinForm />
      </div>
    </Screen>
  );
}

import { buttonClass } from "./button";
import { ChatIcon } from "./icons";

export type ReceiptTargets = { whatsapp: string | null; telegram: string | null };

/**
 * Where the customer can have receipts sent: this visit's (ticket) or every visit's
 * (member card). WhatsApp first when the shop's WhatsApp bot is running, with
 * Telegram as a quiet second choice. A secondary action; renders nothing when no
 * chat channel is set up.
 */
export function ReceiptLinks({
  whatsapp,
  telegram,
  className = "",
}: ReceiptTargets & { className?: string }) {
  const main = whatsapp ?? telegram;
  if (!main) return null;
  return (
    <div className={className}>
      <a href={main} target="_blank" rel="noopener" className={buttonClass("quiet", true)}>
        <ChatIcon size={20} />
        {whatsapp ? "Kirim struk ke WhatsApp" : "Kirim struk ke Telegram"}
      </a>
      {whatsapp && telegram ? (
        <p className="mt-1 text-center text-[0.9375rem] text-muted">
          Atau{" "}
          <a
            href={telegram}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-fg"
          >
            lewat Telegram
          </a>
        </p>
      ) : null}
    </div>
  );
}

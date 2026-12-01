import { buttonClass } from "./button";
import { ChatIcon } from "./icons";

/**
 * Opens the shop's Telegram bot with a signed link, so receipts for this visit (or
 * every visit, from the member card) land in the customer's chat. A secondary action.
 */
export function TelegramReceiptLink({ href, className = "" }: { href: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={`${buttonClass("quiet", true)} ${className}`}>
      <ChatIcon size={20} />
      Kirim struk ke Telegram
    </a>
  );
}

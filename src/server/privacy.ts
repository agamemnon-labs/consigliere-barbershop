import "server-only";
import { phoneLabel } from "@/domain/booking";
import { maskPhone } from "@/domain/privacy";
import { demoMode } from "@/server/env";

/**
 * A customer's number on a staff screen. In the public demo anyone can open these
 * screens, and visitors sometimes type their real number, so it is masked there.
 */
export function staffPhoneLabel(phone: string): string {
  return demoMode() ? maskPhone(phone) : phoneLabel(phone);
}

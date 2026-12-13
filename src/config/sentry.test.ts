import { describe, expect, it } from "vitest";
import { chatTraceRate } from "./sentry";

describe("chatTraceRate", () => {
  it("keeps the chatbot's traces", () => {
    expect(chatTraceRate(["chat.answer"])).toBe(1);
    expect(chatTraceRate(["POST /api/chat"])).toBe(1);
    expect(chatTraceRate(["POST", "https://consigliere.test/api/whatsapp"])).toBe(1);
    expect(chatTraceRate([undefined, "/api/telegram?x=1"], "0.25")).toBe(0.25);
  });
  it("never samples the rest of the site", () => {
    expect(chatTraceRate(["GET /antre", "/antre"])).toBe(0);
    expect(chatTraceRate(["POST /api/pembayaran/cek"])).toBe(0);
    expect(chatTraceRate(["GET /api/chatty"])).toBe(0);
  });
  it("clamps a bad rate", () => {
    expect(chatTraceRate(["chat.answer"], "5")).toBe(1);
    expect(chatTraceRate(["chat.answer"], "abc")).toBe(1);
  });
});

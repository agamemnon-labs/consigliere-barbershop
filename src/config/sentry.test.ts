import { describe, expect, it } from "vitest";
import { chatTraceRate, chatTracesSampler } from "./sentry";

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

describe("chatTracesSampler", () => {
  it("samples a chat request even when the platform says the parent was not sampled", () => {
    expect(chatTracesSampler({ name: "POST /api/chat", parentSampled: false })).toBe(1);
    expect(chatTracesSampler({ name: "chat.answer", parentSampled: false }, "0.5")).toBe(0.5);
  });
  it("keeps spans inside a sampled trace", () => {
    expect(chatTracesSampler({ name: "invoke_agent consigliere-chat", parentSampled: true })).toBe(1);
  });
  it("drops the rest of the site", () => {
    expect(chatTracesSampler({ name: "GET /antre", parentSampled: false })).toBe(0);
    expect(chatTracesSampler({ name: "GET /antre" })).toBe(0);
  });
});

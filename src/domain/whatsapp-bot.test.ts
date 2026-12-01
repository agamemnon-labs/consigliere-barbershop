import { describe, expect, it } from "vitest";
import {
  chatIdOfPhone,
  FLOOD_PER_MINUTE,
  isDirectChat,
  isStale,
  linkMessage,
  maskChatId,
  phoneOfChatId,
  readCommand,
  readDelayMs,
  replyAllowed,
  typingDelayMs,
} from "./whatsapp-bot";

describe("chat ids", () => {
  it("answers people, never groups, Status or channels", () => {
    expect(isDirectChat("6281234567890@c.us")).toBe(true);
    expect(isDirectChat("123456789012345@lid")).toBe(true);
    expect(isDirectChat("120363025246125486@g.us")).toBe(false);
    expect(isDirectChat("status@broadcast")).toBe(false);
    expect(isDirectChat("120363@newsletter")).toBe(false);
    expect(isDirectChat("")).toBe(false);
  });

  it("reads an Indonesian number from a phone id, not from a hidden id", () => {
    expect(phoneOfChatId("6281234567890@c.us")).toBe("6281234567890");
    expect(phoneOfChatId("6281234567890@s.whatsapp.net")).toBe("6281234567890");
    expect(phoneOfChatId("123456789012345@lid")).toBeNull();
    expect(phoneOfChatId("14155550100@c.us")).toBeNull();
    expect(chatIdOfPhone("6281234567890")).toBe("6281234567890@c.us");
  });

  it("hides the middle of a number on staff screens", () => {
    expect(maskChatId("6281234567890@c.us")).toBe("0812-••••-7890");
    expect(maskChatId("6281234567890")).toBe("0812-••••-7890");
    expect(maskChatId("123456789012345@lid")).toBe("••••2345");
    expect(maskChatId("6281234567890@c.us")).not.toContain("3456");
  });
});

describe("commands", () => {
  const token = "b0f8a3c2e1b4d4e5f9a6b7c8d9e0f1a2bAbCdEfGhIjKlMnOp";

  it("reads STRUK with and without the signed code, and STOP", () => {
    expect(readCommand("STRUK")).toEqual({ kind: "link", token: null });
    expect(readCommand(" struk ")).toEqual({ kind: "link", token: null });
    expect(readCommand("/struk")).toEqual({ kind: "link", token: null });
    expect(readCommand(linkMessage(token))).toEqual({ kind: "link", token });
    expect(readCommand("stop")).toEqual({ kind: "stop" });
    expect(readCommand("Berhenti struk")).toEqual({ kind: "stop" });
  });

  it("leaves normal questions to the chat brain", () => {
    expect(readCommand("struk saya mana ya")).toBeNull();
    expect(readCommand("jangan stop dulu")).toBeNull();
    expect(readCommand("harga potong berapa")).toBeNull();
    expect(readCommand("STRUK short")).toBeNull();
  });
});

describe("pace", () => {
  it("types for 1.5 to 7 seconds, longer for longer replies, never the same twice", () => {
    for (const r of [0, 0.5, 1]) {
      for (const len of [0, 40, 200, 2000]) {
        const ms = typingDelayMs(len, r);
        expect(ms).toBeGreaterThanOrEqual(1500);
        expect(ms).toBeLessThanOrEqual(7000);
      }
    }
    expect(typingDelayMs(200, 0.5)).toBeGreaterThan(typingDelayMs(20, 0.5));
    expect(typingDelayMs(100, 0)).not.toBe(typingDelayMs(100, 1));
    expect(readDelayMs(0)).toBe(600);
    expect(readDelayMs(1)).toBe(1800);
  });

  it("ignores messages WAHA delivers long after they were sent", () => {
    const now = new Date("2026-12-01T10:00:00Z");
    const seconds = now.getTime() / 1000;
    expect(isStale(seconds - 30, now)).toBe(false);
    expect(isStale(seconds - 11 * 60, now)).toBe(true);
  });

  it("stops answering a flooding chat and a busy hour", () => {
    expect(replyAllowed({ chatLastMinute: 0, allLastHour: 0, perHour: 60 })).toBe(true);
    expect(replyAllowed({ chatLastMinute: FLOOD_PER_MINUTE, allLastHour: 0, perHour: 60 })).toBe(false);
    expect(replyAllowed({ chatLastMinute: 1, allLastHour: 60, perHour: 60 })).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { readUpdate, replyBody, secretMatches } from "./telegram";

const update = (message: object) => ({ update_id: 1, message });

describe("readUpdate", () => {
  it("reads a private text message", () => {
    expect(readUpdate(update({ text: "harga?", chat: { id: 42, type: "private" } }))).toEqual({
      kind: "text",
      chatId: "42",
      text: "harga?",
    });
  });
  it("turns a bare /start into a greeting", () => {
    expect(readUpdate(update({ text: "/start", chat: { id: 42, type: "private" } }))).toEqual({
      kind: "text",
      chatId: "42",
      text: "halo",
    });
  });
  it("reads deep links, /struk and /stop", () => {
    const chat = { id: 42, type: "private" };
    expect(readUpdate(update({ text: "/start b123abc", chat }))).toEqual({
      kind: "start",
      chatId: "42",
      payload: "b123abc",
    });
    expect(readUpdate(update({ text: "/struk", chat }))).toMatchObject({ kind: "start", payload: "struk" });
    expect(readUpdate(update({ text: "/stop@ConsigliereBarberbot", chat }))).toEqual({
      kind: "stop",
      chatId: "42",
    });
  });
  it("reads a shared contact and whether it is the sender's own", () => {
    const chat = { id: 42, type: "private" };
    expect(
      readUpdate(update({ chat, from: { id: 42 }, contact: { phone_number: "6281234567890", user_id: 42 } })),
    ).toEqual({ kind: "contact", chatId: "42", phone: "6281234567890", own: true });
    expect(
      readUpdate(update({ chat, from: { id: 42 }, contact: { phone_number: "6281234567890", user_id: 7 } })),
    ).toMatchObject({ own: false });
    expect(
      readUpdate(update({ chat, from: { id: 42 }, contact: { phone_number: "6281234567890" } })),
    ).toMatchObject({ own: false });
  });
  it("ignores groups, stickers and junk", () => {
    expect(readUpdate(update({ text: "hai", chat: { id: -5, type: "group" } }))).toBeNull();
    expect(readUpdate(update({ sticker: {}, chat: { id: 42, type: "private" } }))).toBeNull();
    expect(readUpdate({ edited_message: {} })).toBeNull();
    expect(readUpdate(null)).toBeNull();
  });
});

describe("secretMatches", () => {
  it("accepts only the exact secret", () => {
    expect(secretMatches("s3cret-value-123456", "s3cret-value-123456")).toBe(true);
    expect(secretMatches("s3cret-value-12345", "s3cret-value-123456")).toBe(false);
    expect(secretMatches(null, "s3cret-value-123456")).toBe(false);
  });
});

describe("replyBody", () => {
  it("asks Telegram to send the answer to the same chat", () => {
    expect(replyBody("42", "Halo")).toMatchObject({ method: "sendMessage", chat_id: "42", text: "Halo" });
    expect(replyBody("42", "Halo")).not.toHaveProperty("reply_markup");
  });
  it("can carry a keyboard", () => {
    expect(replyBody("42", "Halo", { remove_keyboard: true }).reply_markup).toEqual({
      remove_keyboard: true,
    });
  });
});

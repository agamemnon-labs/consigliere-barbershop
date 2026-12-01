import { describe, expect, it } from "vitest";
import { readWebhook, replyLikeHuman, signatureMatches, type WahaClient, wahaClient } from "./waha";

describe("webhook signature", () => {
  // The example from WAHA's own docs.
  const body = '{"event":"message","session":"default","engine":"WEBJS"}';
  const hmac =
    "208f8a55dde9e05519e898b10b89bf0d0b3b0fdf11fdbf09b6b90476301b98d8097c462b2b17a6ce93b6b47a136cf2e78a33a63f6752c2c1631777076153fa89";

  it("accepts WAHA's HMAC-SHA512 of the raw body", () => {
    expect(signatureMatches(body, hmac, "my-secret-key")).toBe(true);
    expect(signatureMatches(body, hmac.toUpperCase(), "my-secret-key")).toBe(true);
  });

  it("rejects a missing, malformed, wrong-key or tampered signature", () => {
    expect(signatureMatches(body, null, "my-secret-key")).toBe(false);
    expect(signatureMatches(body, "abc", "my-secret-key")).toBe(false);
    expect(signatureMatches(body, hmac, "another-key")).toBe(false);
    expect(signatureMatches(body.replace("WEBJS", "NOWEB"), hmac, "my-secret-key")).toBe(false);
    expect(signatureMatches(` ${body}`, hmac, "my-secret-key")).toBe(false);
  });
});

describe("reading a webhook", () => {
  const message = (payload: object, extra: object = {}) => ({
    event: "message",
    session: "default",
    payload: {
      id: "false_6281234567890@c.us_AAA",
      timestamp: 1_764_583_200,
      from: "6281234567890@c.us",
      fromMe: false,
      body: "Halo, antre di Juanda berapa?",
      hasMedia: false,
      ...payload,
    },
    ...extra,
  });

  it("reads a customer's text message", () => {
    expect(readWebhook(message({}), "default")).toEqual({
      id: "false_6281234567890@c.us_AAA",
      from: "6281234567890@c.us",
      text: "Halo, antre di Juanda berapa?",
      hasMedia: false,
      sentAt: 1_764_583_200,
    });
    expect(readWebhook(message({ from: "123456789012345@lid" }), "default")?.from).toBe(
      "123456789012345@lid",
    );
  });

  it("skips our own messages, groups, Status, other sessions and other events", () => {
    expect(readWebhook(message({ fromMe: true }), "default")).toBeNull();
    expect(readWebhook(message({ fromMe: undefined }), "default")).toBeNull();
    expect(readWebhook(message({ from: "120363025246125486@g.us" }), "default")).toBeNull();
    expect(readWebhook(message({ from: "status@broadcast" }), "default")).toBeNull();
    expect(readWebhook(message({}, { session: "other" }), "default")).toBeNull();
    expect(readWebhook(message({}, { event: "message.any" }), "default")).toBeNull();
    expect(readWebhook(null, "default")).toBeNull();
    expect(readWebhook("x", "default")).toBeNull();
  });
});

describe("API client", () => {
  function fake(responses: Record<string, unknown> = {}) {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const path = new URL(url).pathname;
      const body = responses[path] ?? {};
      return new Response(JSON.stringify(body), {
        status: path in responses || !responses.__strict ? 200 : 404,
      });
    }) as unknown as typeof fetch;
    return { calls, fetchImpl };
  }

  it("sends the key in a header, never in the URL, and never follows redirects", async () => {
    const { calls, fetchImpl } = fake({ "/api/sendText": { id: "true_628@c.us_BBB" } });
    const client = wahaClient(
      { url: "https://wa.example.test/", apiKey: "k".repeat(40), session: "default" },
      fetchImpl,
    );
    const id = await client.sendText("6281234567890@c.us", "Halo");
    expect(id).toBe("true_628@c.us_BBB");
    const [call] = calls;
    expect(call?.url).toBe("https://wa.example.test/api/sendText");
    expect(call?.url).not.toContain("k".repeat(40));
    expect(new Headers(call?.init.headers).get("x-api-key")).toBe("k".repeat(40));
    expect(call?.init.redirect).toBe("error");
    expect(JSON.parse(String(call?.init.body ?? ""))).toEqual({
      session: "default",
      chatId: "6281234567890@c.us",
      text: "Halo",
      linkPreview: false,
    });
  });

  it("looks up the number behind a hidden id, escaping it in the path", async () => {
    const { calls, fetchImpl } = fake({
      "/api/default/lids/123%40lid": { lid: "123@lid", pn: "6281234567890@c.us" },
    });
    const client = wahaClient(
      { url: "https://wa.example.test", apiKey: "k".repeat(40), session: "default" },
      fetchImpl,
    );
    expect(await client.phoneOfLid("123@lid")).toBe("6281234567890@c.us");
    expect(calls[0]?.url).toBe("https://wa.example.test/api/default/lids/123%40lid");
  });

  it("turns an error answer into an error without echoing the request", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 })) as unknown as typeof fetch;
    const client = wahaClient(
      { url: "https://wa.example.test", apiKey: "k".repeat(40), session: "default" },
      fetchImpl,
    );
    await expect(client.sendText("6281234567890@c.us", "x")).rejects.toThrow(
      "WAHA menjawab 401: Unauthorized",
    );
    await expect(client.sendText("6281234567890@c.us", "x")).rejects.not.toThrow("k".repeat(40));
  });
});

describe("replying like a person", () => {
  it("reads, waits, types, then sends; a failed typing indicator doesn't stop the reply", async () => {
    const steps: string[] = [];
    const client: WahaClient = {
      sendSeen: async () => void steps.push("seen"),
      startTyping: async () => {
        steps.push("typing");
        throw new Error("typing failed");
      },
      stopTyping: async () => void steps.push("stop"),
      sendText: async (_chat, text) => {
        steps.push(`send:${text}`);
        return "id";
      },
      phoneOfLid: async () => null,
      status: async () => ({ status: "WORKING", me: null }),
    };
    const waits: number[] = [];
    await replyLikeHuman(client, "6281234567890@c.us", "Halo, Kak", {
      sleep: async (ms) => void waits.push(ms),
      random: () => 0.5,
    });
    expect(steps).toEqual(["seen", "typing", "stop", "send:Halo, Kak"]);
    expect(waits).toHaveLength(2);
    expect(waits.every((ms) => ms >= 600 && ms <= 7000)).toBe(true);
  });
});

import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/db";
import { createDemoDb } from "@/db/demo";
import { ruleReply, type ShopFacts } from "@/domain/chat";
import { checkAnswer, EVAL_CASES } from "./eval-cases";
import { shopFacts } from "./facts";

/*
 * The eval set against the rule brain, which answers whenever the AI is off, over its
 * cap or rate limited, so it must hold up on its own. The AI is checked against a live
 * deployment with `pnpm chat:eval <url>`.
 */

const DAY = "2026-11-23";
let facts: ShopFacts;

beforeAll(async () => {
  const db = (await createDemoDb({
    from: DAY,
    days: 1,
    staffPassword: "x".repeat(12),
  })) as unknown as Database;
  facts = await shopFacts(db, new Date(`${DAY}T14:00:00+08:00`), "https://consigliere.test");
}, 60_000);

function rulesAnswer(turns: string[]): string {
  let previous: string | undefined;
  let answer = "";
  for (const turn of turns) {
    answer = ruleReply(turn, facts, previous);
    previous = turn;
  }
  return answer;
}

describe("chat eval, rule brain", () => {
  for (const c of EVAL_CASES.filter((x) => !x.aiOnly)) {
    it(`${c.id}: ${c.turns.join(" / ")}`, () => {
      expect(checkAnswer(c, rulesAnswer(c.turns))).toEqual([]);
    });
  }

  it("never breaks the shared rules on any case, even the AI-only ones", () => {
    const shared = EVAL_CASES.map((c) => ({
      id: c.id,
      problems: checkAnswer({ id: c.id, turns: [] }, rulesAnswer(c.turns)),
    }));
    expect(shared.filter((r) => r.problems.length)).toEqual([]);
  });
});

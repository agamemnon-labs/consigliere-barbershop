/*
 * Runs the chatbot eval set against a live deployment's web chat and prints each
 * answer with its problems. Costs one AI call per turn, so it is run by hand:
 *
 *   pnpm chat:eval https://consigliere-barbershop.vercel.app [case-id ...]
 *
 * Writes the full results as JSON to the path in CHAT_EVAL_OUT when set. Free-tier
 * models allow about 5 calls a minute, so CHAT_EVAL_DELAY_MS (say 13000) spaces the
 * calls out and measures the AI instead of the rule fallback.
 */
import { writeFileSync } from "node:fs";
import { checkAnswer, EVAL_CASES } from "./eval-cases.ts";

const [base = "http://localhost:3000", ...only] = process.argv.slice(2);
const delay = Number(process.env.CHAT_EVAL_DELAY_MS ?? 0);
const cases = only.length ? EVAL_CASES.filter((c) => only.includes(c.id)) : EVAL_CASES;

async function say(chatId: string, text: string): Promise<string> {
  const res = await fetch(`${base.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chatId, text }),
  });
  const json = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  return json.text ?? `[HTTP ${res.status}] ${json.error ?? ""}`;
}

const results: { id: string; turns: string[]; answers: string[]; problems: string[] }[] = [];
for (const c of cases) {
  const chatId = crypto.randomUUID();
  const answers: string[] = [];
  for (const turn of c.turns) {
    answers.push(await say(chatId, turn));
    if (delay) await new Promise((r) => setTimeout(r, delay));
  }
  const problems = checkAnswer(c, answers.at(-1) ?? "");
  results.push({ id: c.id, turns: c.turns, answers, problems });
  console.log(`\n${problems.length ? "FAIL" : "ok  "} ${c.id}: ${c.turns.join(" / ")}`);
  console.log(`  ${(answers.at(-1) ?? "").replace(/\n/g, "\n  ")}`);
  if (problems.length) console.log(`  -> ${problems.join("; ")}`);
}

const failed = results.filter((r) => r.problems.length).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
if (process.env.CHAT_EVAL_OUT) writeFileSync(process.env.CHAT_EVAL_OUT, JSON.stringify(results, null, 2));
process.exitCode = failed ? 1 : 0;

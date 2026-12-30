/* Contributions under forced write failures, on a real SQLite database.

   mcp/test.mjs uses a hand-written stand-in for D1. This file runs the same Worker on
   node:sqlite with mcp/schema.sql, so the unique key and the rollback are the database's own.
   Each case breaks the write at a different point and then counts what was stored.

   node tests/write-failures.test.mjs — exits non-zero on any failing assertion.
   This is a test set-up. It says nothing about which version the live Worker runs. */

import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../mcp/src/index.js";

const schema = fs.readFileSync(new URL("../mcp/schema.sql", import.meta.url), "utf8");
let n = 0, failed = 0;
const ok = (cond, msg) => { n++; if (!cond) { failed++; console.error("  ✕ " + msg); } else console.log("  ✓ " + msg); };

/* D1's interface over SQLite. `fault` can break a batch before it starts, at one of its
   statements, or after it has committed. */
function database(fault = {}) {
  const sql = new DatabaseSync(":memory:");
  sql.exec(schema);
  const stats = { batches: 0 };
  const statement = (text, args = []) => ({
    bind: (...a) => statement(text, a),
    first: async () => sql.prepare(text).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(text).all(...args) }),
    text, args
  });
  const api = {
    prepare: (text) => statement(text),
    async batch(statements) {
      const call = ++stats.batches;
      fault.before?.(call);
      sql.exec("BEGIN IMMEDIATE");
      try {
        for (const [i, s] of statements.entries()) { fault.during?.(call, i); sql.prepare(s.text).run(...s.args); }
        sql.exec("COMMIT");
      } catch (e) { sql.exec("ROLLBACK"); throw new Error("D1_ERROR: " + e.message); }
      fault.after?.(call);
    }
  };
  const count = (t) => sql.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  return { api, stats, rows: () => ({ events: count("events"), proposals: count("proposals"), predictions: count("predictions") }) };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const proposal = { record_id: "hrm:goal/rejuvenation", kind: "question", summary: "Failure fixture", rationale: "Test fixture only", proposer: "fixture" };
const prediction = { subject: "hrm:goal/rejuvenation", statement: "Synthetic fixture statement, not a forecast.", probability: 0.5, resolutionCriteria: "Never resolved, this is a test fixture.", horizon: "2030-01-01", predictor: { type: "human", name: "fixture" } };
const kinds = [["/api/proposals", proposal, { events: 1, proposals: 1, predictions: 0 }], ["/api/predictions", prediction, { events: 1, proposals: 0, predictions: 1 }]];
const send = async (db, path, body) => {
  try {
    const r = await worker.fetch(new Request("https://humanrepairmap.com" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), { DB: db.api });
    return { status: r.status, body: await r.json() };
  } catch (e) { return { status: 500, body: {}, threw: String(e) }; }
};
const intact = async (db) => (await (await worker.fetch(new Request("https://humanrepairmap.com/api/verify"), { DB: db.api })).json()).intact;
const nothing = { events: 0, proposals: 0, predictions: 0 };
const taken = () => { throw new Error("D1_ERROR: UNIQUE constraint failed: events.seq: SQLITE_CONSTRAINT"); };

for (const [path, body, one] of kinds) {
  console.log(path);

  let db = database({ before: (call) => { if (call <= 3) taken(); } });
  let r = await send(db, path, body);
  ok(r.status === 201 && db.stats.batches === 4 && same(db.rows(), one), `three failed writes, then success: retried by itself (${db.stats.batches} attempts), stored once`);

  let down = true;
  db = database({ before: () => { if (down) taken(); } });
  r = await send(db, path, body);
  ok(r.status === 503 && r.body.retryable === true && same(db.rows(), nothing), "every write fails: 503, and nothing is stored");
  down = false;
  r = await send(db, path, body);
  ok(r.status === 201 && same(db.rows(), one) && await intact(db), "the sender tries again as told: stored once, chain intact");

  db = database({ during: (call, i) => { if (call === 1 && i === 1) throw new Error("disk I/O error"); } });
  r = await send(db, path, body);
  ok(r.status !== 201 && same(db.rows(), nothing), "the second of the two rows fails: the first is rolled back, no half-written contribution");

  db = database({ after: (call) => { if (call === 1) throw new Error("D1_ERROR: Network connection lost."); } });
  r = await send(db, path, body);
  if (r.status !== 201) r = await send(db, path, body);
  ok(r.status < 300 && same(db.rows(), one) && await intact(db), `the write lands but its answer is lost, and the sender tries again: stored once (${db.rows().events} stored)`);

  db = database();
  const first = await send(db, path, body), again = await send(db, path, body);
  ok(same(db.rows(), one) && again.body.id === first.body.id, `the same contribution sent twice: stored once, same id both times (${db.rows().events} stored)`);

  const other = path === "/api/proposals" ? { ...body, rationale: "A different reason" } : { ...body, probability: 0.6 };
  const before = db.rows().events;
  r = await send(db, path, other);
  ok(r.status === 201 && db.rows().events === before + 1, "negative control: a contribution that differs is stored as its own");

  db = database();
  const all = await Promise.all(Array.from({ length: 10 }, () => send(db, path, body)));
  ok(same(db.rows(), one) && all.every((x) => x.status < 300 || x.status === 503) && await intact(db), `ten identical ones at the same moment: stored once (${db.rows().events} stored)`);
}

console.log(`\n${n - failed}/${n} passed`);
process.exit(failed ? 1 : 0);

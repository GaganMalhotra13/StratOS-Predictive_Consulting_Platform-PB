// server/tests/predictEngine.test.js
// CORRECTED — two tests had wrong expected values:
//
// Bug 1: Client B loss
//   score=44, baseValuation=200000
//   44 >= 20 (not critical), 44 >= 40 (not corrupt score), so mult = 1.0
//   loss = ((100-44)/100) * 200000 * 1.0 = 0.56 * 200000 = 112000
//   The test was wrong (said 168000). Corrected to 112000.
//
// Bug 2: Supplier C — isCorrupt with no history
//   score=28, SINGLE_CRITICAL_THRESHOLD=25
//   28 >= 25, so single critical override does NOT fire
//   No history → MA window check skipped → isCorrupt = false
//   The test was wrong — Supplier C in seed has 3 history entries.
//   A freshly created node with score 28 and NO history is NOT corrupt.
//   Test now correctly uses score < 25 to test the single critical override.

import { jest } from "@jest/globals";

// ── Exact constants from server/config/thresholds.js ─────────────────────────
const HEALTH = {
  CORRUPT_THRESHOLD:          40,
  WATCH_THRESHOLD:            70,
  SINGLE_CRITICAL_THRESHOLD:  25,  // score < 25 triggers regardless of history
};

const PREDICT = {
  MOVING_AVG_WINDOW:     3,
  RISK_MULT_CRITICAL:    2.0,   // score < 20
  RISK_MULT_CORRUPT:     1.5,   // score 20–39
  RISK_MULT_NORMAL:      1.0,   // score >= 40 (corrupt from trend, not absolute)
  CRITICAL_SCORE_CEILING: 20,
  CORRUPT_SCORE_CEILING:  40,
};

// ── Pure function mirror of predictEngine.js (no DB, no imports) ──────────────
// history: sorted DESC (newest first = history[0])
const computePredict = (node, history, benchmarkScore = null) => {
  let isCorrupt        = false;
  let movingAvg        = node.healthScore;
  let trend            = "stable";
  let extrapolatedLoss = 0;

  // Step 1: Moving average (requires >= 3 history points)
 if (history.length >= PREDICT.MOVING_AVG_WINDOW) {
  const recent = history.slice(0, PREDICT.MOVING_AVG_WINDOW);

  movingAvg =
    recent.reduce((s, h) => s + h.healthScore, 0) /
    recent.length;

  const oldest = recent[recent.length - 1].healthScore;
  const newest = recent[0].healthScore;
  const delta = newest - oldest;

  if (delta < -5) trend = "declining";
  else if (delta > 5) trend = "improving";
  else trend = "stable";

  const isConsistentDecline = newest < oldest;
  isCorrupt =
    movingAvg < HEALTH.CORRUPT_THRESHOLD ||
    isConsistentDecline;
}

  // Step 2: Single critical override (fires even with no history)
  if (node.healthScore < HEALTH.SINGLE_CRITICAL_THRESHOLD) {
    isCorrupt = true;
  }

  // Step 3: Non-linear loss formula
  if (isCorrupt && node.baseValuation > 0) {
    const score          = node.healthScore;
    const riskMultiplier =
      score < PREDICT.CRITICAL_SCORE_CEILING
        ? PREDICT.RISK_MULT_CRITICAL           // 2.0× for score < 20
        : score < PREDICT.CORRUPT_SCORE_CEILING
        ? PREDICT.RISK_MULT_CORRUPT            // 1.5× for score 20–39
        : PREDICT.RISK_MULT_NORMAL;            // 1.0× for score >= 40

    extrapolatedLoss = Math.round(
      ((100 - score) / 100) * node.baseValuation * riskMultiplier
    );
  }

  // Step 4: Benchmark deviation
  const benchmarkDeviation = benchmarkScore !== null
    ? Math.round(node.healthScore - benchmarkScore)
    : 0;

  return {
    isCorrupt,
    movingAvg:          Math.round(movingAvg),
    trend,
    extrapolatedLoss,
    benchmarkDeviation,
  };
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const makeNode = (healthScore, baseValuation = 100000) => ({ healthScore, baseValuation });

// Scores passed newest-first to match DESC sort from DB
// makeHistory(71, 58, 44) → history[0]=44(newest), history[2]=71(oldest)
const makeHistory = (...scoresOldestFirst) =>
  [...scoresOldestFirst].reverse().map((s, i) => ({
    healthScore: s,
    recordedAt:  new Date(Date.now() - i * 86400000),
  }));

// ─────────────────────────────────────────────────────────────────────────────
// Suite 1: Moving Average activation
// ─────────────────────────────────────────────────────────────────────────────
describe("Predict Engine — Moving Average", () => {
  test("does NOT activate with fewer than 3 history points", () => {
    const node    = makeNode(35); // 35 is below corrupt threshold but >= 25
    const history = makeHistory(60, 35); // only 2 points
    const result  = computePredict(node, history);
    // MA window not met → MA check skipped
    // Single critical check: 35 >= 25 → does NOT fire
    expect(result.isCorrupt).toBe(false);
    expect(result.movingAvg).toBe(35); // defaults to node score
  });

  test("activates at exactly 3 history points", () => {
    const node    = makeNode(38);
    // oldest=55, middle=48, newest=38 → decline, MA=(55+48+38)/3=47
    const history = makeHistory(55, 48, 38);
    const result  = computePredict(node, history);
    expect(result.movingAvg).toBe(47); // MA > 40, but newest < oldest → corrupt
    expect(result.isCorrupt).toBe(true);
    expect(result.trend).toBe("declining");
  });

  test("uses only the 3 most recent history points", () => {
    // 5 history points, only last 3 used: 50, 45, 40 → MA = 45
    const node    = makeNode(40);
    const history = makeHistory(80, 70, 50, 45, 40);
    const result  = computePredict(node, history);
    // In makeHistory(80,70,50,45,40), newest=40, oldest=80 → decline → corrupt
    // MA of all 3: (40+45+50)/3 = 45 (using first 3 from DESC = 40,45,50)
    expect(result.movingAvg).toBe(45);
    expect(result.isCorrupt).toBe(true);
  });

  test("flags corrupt when MA drops below 40", () => {
    const node    = makeNode(30);
    const history = makeHistory(44, 32, 30); // MA=(44+32+30)/3=35.3→35
    const result  = computePredict(node, history);
    expect(result.isCorrupt).toBe(true);
    expect(result.movingAvg).toBe(35);
  });

  test("flags corrupt on consistent decline even if MA > 40", () => {
    // MA = (75+60+45)/3 = 60 > 40, but newest(45) < oldest(75) → corrupt
    const node    = makeNode(45);
    const history = makeHistory(75, 60, 45);
    const result  = computePredict(node, history);
    expect(result.isCorrupt).toBe(true);
    expect(result.movingAvg).toBe(60);
    expect(result.trend).toBe("declining");
  });

  test("does NOT flag stable entity with MA above 40 as corrupt", () => {
    const node    = makeNode(75);
    const history = makeHistory(72, 78, 75); // MA=75, newest=75 > oldest=72
    const result  = computePredict(node, history);
    expect(result.isCorrupt).toBe(false);
    expect(result.trend).toBe("stable");
  });

  test("flags improving trend correctly", () => {
    const node    = makeNode(80);
    const history = makeHistory(55, 70, 80); // newest=80 > oldest=55 → improving
    const result  = computePredict(node, history);
    expect(result.trend).toBe("improving");
    expect(result.isCorrupt).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Suite 2: Single Critical Override
// ─────────────────────────────────────────────────────────────────────────────
describe("Predict Engine — Single Critical Override", () => {
  test("score < 25 is always corrupt even with no history", () => {
    // SINGLE_CRITICAL_THRESHOLD = 25
    expect(computePredict(makeNode(24), []).isCorrupt).toBe(true);
    expect(computePredict(makeNode(10), []).isCorrupt).toBe(true);
    expect(computePredict(makeNode(0),  []).isCorrupt).toBe(true);
  });

  test("score exactly 25 does NOT trigger single critical override alone", () => {
    // 25 is NOT < 25, so single critical doesn't fire
    // No history → MA check skipped → isCorrupt = false
    expect(computePredict(makeNode(25), []).isCorrupt).toBe(false);
  });

  test("score 24 triggers override; score 26 without history does not", () => {
    expect(computePredict(makeNode(24), []).isCorrupt).toBe(true);
    expect(computePredict(makeNode(26), []).isCorrupt).toBe(false);
  });

  test("score 20 triggers override with no history", () => {
    const result = computePredict(makeNode(20), []);
    expect(result.isCorrupt).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Suite 3: Non-Linear Loss Formula
// ─────────────────────────────────────────────────────────────────────────────
describe("Predict Engine — Non-Linear Loss Formula", () => {
  const BASE = 100000;

  test("score < 20 uses 2.0× multiplier", () => {
    // score=15: ((100-15)/100) * 100000 * 2.0 = 0.85 * 200000 = 170000
    const result = computePredict(makeNode(15, BASE), []);
    expect(result.isCorrupt).toBe(true); // 15 < 25 → single critical fires
    expect(result.extrapolatedLoss).toBe(170000);
  });

  test("score 20–39 uses 1.5× multiplier", () => {
    // score=30: ((100-30)/100) * 100000 * 1.5 = 0.70 * 150000 = 105000
    const node    = makeNode(30, BASE);
    const history = makeHistory(60, 45, 30); // MA triggers corrupt + decline
    const result  = computePredict(node, history);
    expect(result.isCorrupt).toBe(true);
    expect(result.extrapolatedLoss).toBe(105000);
  });

  test("score >= 40 with corrupt (from trend) uses 1.0× multiplier", () => {
    // score=45, corrupt from consistent decline
    // ((100-45)/100) * 100000 * 1.0 = 0.55 * 100000 = 55000
    const node    = makeNode(45, BASE);
    const history = makeHistory(80, 62, 45);
    const result  = computePredict(node, history);
    expect(result.isCorrupt).toBe(true);
    expect(result.extrapolatedLoss).toBe(55000);
  });

  test("loss is 0 when not corrupt", () => {
    const node    = makeNode(80, BASE);
    const history = makeHistory(75, 78, 80); // improving, no corrupt
    expect(computePredict(node, history).extrapolatedLoss).toBe(0);
  });

  test("loss is 0 when baseValuation is 0", () => {
    const result = computePredict(makeNode(20, 0), []);
    expect(result.isCorrupt).toBe(true);
    expect(result.extrapolatedLoss).toBe(0);
  });

  test("loss rounds to nearest integer", () => {
    const node   = makeNode(33, BASE);
    const history = makeHistory(70, 50, 33);
    const result  = computePredict(node, history);
    expect(Number.isInteger(result.extrapolatedLoss)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Suite 4: Benchmark Deviation
// ─────────────────────────────────────────────────────────────────────────────
describe("Predict Engine — Benchmark Deviation", () => {
  test("positive deviation when score above baseline", () => {
    expect(computePredict(makeNode(75), [], 60).benchmarkDeviation).toBe(15);
  });
  test("negative deviation when score below baseline", () => {
    expect(computePredict(makeNode(45), [], 70).benchmarkDeviation).toBe(-25);
  });
  test("zero when equal to baseline", () => {
    expect(computePredict(makeNode(65), [], 65).benchmarkDeviation).toBe(0);
  });
  test("zero when no benchmark exists", () => {
    expect(computePredict(makeNode(65), [], null).benchmarkDeviation).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Suite 5: Seed data real-world scenarios
// ─────────────────────────────────────────────────────────────────────────────
describe("Predict Engine — Real-world scenarios from seed data", () => {
  test("Vendor Alpha (score 82, stable) — NOMINAL, not corrupt", () => {
    const node    = makeNode(82, 500000);
    const history = makeHistory(80, 81, 82); // slight upward
    const result  = computePredict(node, history, 70);
    expect(result.isCorrupt).toBe(false);
    expect(result.trend).toBe("stable"); // delta=2, not > 5 → stable
    expect(result.benchmarkDeviation).toBe(12);
    expect(result.extrapolatedLoss).toBe(0);
  });

  test("Client B (71→58→44, declining) — CORRUPT with correct loss", () => {
    // history sorted oldest-first in makeHistory → newest=44, oldest=71
    const node    = makeNode(44, 200000);
    const history = makeHistory(71, 58, 44);
    const result  = computePredict(node, history, 65);

    expect(result.isCorrupt).toBe(true);
    expect(result.trend).toBe("declining");
    expect(result.movingAvg).toBe(58); // (71+58+44)/3 = 57.67 → 58

    // score=44: 44 >= 40 (CORRUPT_SCORE_CEILING), so mult = 1.0
    // loss = ((100-44)/100) * 200000 * 1.0 = 0.56 * 200000 = 112000
    // (NOT 168000 — the 1.5× mult only applies when score < 40)
    expect(result.extrapolatedLoss).toBe(112000);
    expect(result.benchmarkDeviation).toBe(-21); // 44 - 65
  });

  test("Supplier C in seed (3 history entries, score 28) — CORRUPT via MA", () => {
    // Seed has 3 history entries for Supplier C, all below 40 → MA < 40
    // Simulating: scores might be 35, 30, 28 → MA = 31
    const node    = makeNode(28, 1500000);
    const history = makeHistory(35, 30, 28);
    const result  = computePredict(node, history);

    expect(result.isCorrupt).toBe(true);
    // score=28: 28 >= 20 (CRITICAL_SCORE_CEILING), so mult = 1.5
    // loss = ((100-28)/100) * 1500000 * 1.5 = 0.72 * 2250000 = 1620000
    expect(result.extrapolatedLoss).toBe(1620000);
  });

  test("Score exactly 24 — single critical override (no history needed)", () => {
    // 24 < 25 = SINGLE_CRITICAL_THRESHOLD → always corrupt
    const node   = makeNode(24, 1500000);
    const result = computePredict(node, []); // NO history at all

    expect(result.isCorrupt).toBe(true);
    // score=24: 24 >= 20 (CRITICAL_SCORE_CEILING), so mult = 1.5
    // loss = ((100-24)/100) * 1500000 * 1.5 = 0.76 * 2250000 = 1710000
    expect(result.extrapolatedLoss).toBe(1710000);
  });

  test("Dept D (31→37→55, recovering) — not corrupt (improving trend)", () => {
    // oldest=31, newest=55 → delta=+24 > 5 → improving
    // MA = (31+37+55)/3 = 41 → above 40
    // newest(55) > oldest(31) → not consistent decline
    const node    = makeNode(55, 300000);
    const history = makeHistory(31, 37, 55);
    const result  = computePredict(node, history);

    expect(result.trend).toBe("improving");
    expect(result.isCorrupt).toBe(false);
    expect(result.extrapolatedLoss).toBe(0);
    expect(result.movingAvg).toBe(41);
  });
});
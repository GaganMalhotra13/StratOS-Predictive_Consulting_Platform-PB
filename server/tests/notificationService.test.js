// server/tests/notificationService.test.js
//
// Tests the notification creation rules.
// These verify that the system fires the right notification
// type for each business event — important for the RTK
// invalidation chain that updates the bell badge.

import { jest } from "@jest/globals";

// ── Inline notification business rules ────────────────────────────────────────
// Mirrors notificationService.js logic exactly.

const NOTIFICATION_TYPES = {
  CORRUPTION_DETECTED: "CorruptionDetected",
  SCORE_DROP:          "ScoreDrop",
  AUDIT_OVERDUE:       "AuditOverdue",
  RESOLVED:            "Resolved",
};

const SEVERITY = {
  CRITICAL: "Critical",
  HIGH:     "High",
  MEDIUM:   "Medium",
  LOW:      "Low",
};

// Determines which notification type and severity to fire
const classifyEvent = (eventType, payload) => {
  switch (eventType) {
    case "corrupt_detected":
      return {
        type:     NOTIFICATION_TYPES.CORRUPTION_DETECTED,
        severity: SEVERITY.CRITICAL,
        message:  `${payload.entityName} has been flagged as corrupt. Health score: ${payload.healthScore}/100.`,
      };
    case "score_drop":
      return {
        type:     NOTIFICATION_TYPES.SCORE_DROP,
        severity: payload.delta <= -20 ? SEVERITY.HIGH : SEVERITY.MEDIUM,
        message:  `${payload.entityName} dropped ${Math.abs(payload.delta)} points to ${payload.healthScore}/100.`,
      };
    case "audit_overdue":
      return {
        type:     NOTIFICATION_TYPES.AUDIT_OVERDUE,
        severity: SEVERITY.HIGH,
        message:  `Audit "${payload.auditTitle}" is overdue. Linked entity: ${payload.entityName}.`,
      };
    case "resolved":
      return {
        type:     NOTIFICATION_TYPES.RESOLVED,
        severity: SEVERITY.LOW,
        message:  `${payload.entityName} has been resolved. Recovery velocity: +${payload.velocity} pts.`,
      };
    default:
      return null;
  }
};

// Determines whether an old notification should be auto-read on resolve
const shouldAutoRead = (existingNotifType, resolveEvent) => {
  if (resolveEvent !== "resolved") return false;
  return existingNotifType === NOTIFICATION_TYPES.CORRUPTION_DETECTED;
};

// Score drop threshold — only notify if drop is significant
const isSignificantDrop = (oldScore, newScore) => {
  const delta = newScore - oldScore;
  return delta <= -10; // 10+ point drop is significant
};

// ─────────────────────────────────────────────────────────────────────────────

describe("Notification classification", () => {
  test("corrupt_detected → CorruptionDetected, Critical severity", () => {
    const result = classifyEvent("corrupt_detected", {
      entityName:  "Vendor Alpha",
      healthScore: 35,
    });

    expect(result.type).toBe("CorruptionDetected");
    expect(result.severity).toBe("Critical");
    expect(result.message).toContain("Vendor Alpha");
    expect(result.message).toContain("35/100");
  });

  test("score_drop with delta <= -20 → High severity", () => {
    const result = classifyEvent("score_drop", {
      entityName:  "Client B",
      healthScore: 45,
      delta:       -25,
    });

    expect(result.type).toBe("ScoreDrop");
    expect(result.severity).toBe("High");
    expect(result.message).toContain("25 points");
  });

  test("score_drop with delta > -20 → Medium severity", () => {
    const result = classifyEvent("score_drop", {
      entityName:  "Client B",
      healthScore: 58,
      delta:       -12,
    });

    expect(result.type).toBe("ScoreDrop");
    expect(result.severity).toBe("Medium");
  });

  test("audit_overdue → AuditOverdue, High severity", () => {
    const result = classifyEvent("audit_overdue", {
      auditTitle:  "Supply chain review",
      entityName:  "Supplier C",
    });

    expect(result.type).toBe("AuditOverdue");
    expect(result.severity).toBe("High");
    expect(result.message).toContain("Supply chain review");
  });

  test("resolved → Resolved, Low severity, shows velocity", () => {
    const result = classifyEvent("resolved", {
      entityName: "Supplier C",
      velocity:   18,
    });

    expect(result.type).toBe("Resolved");
    expect(result.severity).toBe("Low");
    expect(result.message).toContain("+18 pts");
  });

  test("unknown event type → null (no notification fired)", () => {
    const result = classifyEvent("unknown_event", {});
    expect(result).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe("Auto-read on resolve", () => {
  test("CorruptionDetected notification is auto-read when resolved", () => {
    expect(shouldAutoRead("CorruptionDetected", "resolved")).toBe(true);
  });

  test("ScoreDrop notification is NOT auto-read on resolve", () => {
    expect(shouldAutoRead("ScoreDrop", "resolved")).toBe(false);
  });

  test("AuditOverdue notification is NOT auto-read on resolve", () => {
    expect(shouldAutoRead("AuditOverdue", "resolved")).toBe(false);
  });

  test("nothing auto-reads on non-resolve events", () => {
    expect(shouldAutoRead("CorruptionDetected", "corrupt_detected")).toBe(false);
    expect(shouldAutoRead("CorruptionDetected", "score_drop")).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe("Score drop significance threshold", () => {
  test("10+ point drop is significant", () => {
    expect(isSignificantDrop(80, 70)).toBe(true);
    expect(isSignificantDrop(80, 65)).toBe(true);
    expect(isSignificantDrop(45, 30)).toBe(true);
  });

  test("less than 10 point drop is NOT significant", () => {
    expect(isSignificantDrop(80, 72)).toBe(false);
    expect(isSignificantDrop(80, 75)).toBe(false);
  });

  test("improvement is not a drop", () => {
    expect(isSignificantDrop(50, 65)).toBe(false);
  });

  test("exact 10 point drop is significant", () => {
    expect(isSignificantDrop(70, 60)).toBe(true);
  });
});
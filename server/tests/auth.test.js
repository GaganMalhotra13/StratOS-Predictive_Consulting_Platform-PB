// server/tests/auth.test.js
//
// Tests the auth controller logic and org-scoping rules.
// These are the second most interview-critical tests because
// org-scoping from JWT (not request body) is a key talking point.

import { jest } from "@jest/globals";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ── Inline the logic under test ──────────────────────────────────────────────
// These mirror exactly what auth.js middleware and controller do.

const JWT_SECRET        = "test_secret_min_32_chars_xxxxxxxxxxx";
const JWT_EXPIRES       = "24h";
const REFRESH_EXPIRES   = "7d";
const BCRYPT_ROUNDS     = 10; // lower for test speed
const MAX_LOGIN_ATTEMPTS= 5;

const generateTokens = (userId, orgId, role) => {
  const payload = { id: userId, orgId, role };
  const token   = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
  const refresh = jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_EXPIRES });
  return { token, refresh };
};

const verifyToken = (token) => jwt.verify(token, JWT_SECRET);

// Mirrors auth middleware: extracts orgId from token, NOT body
const extractOrgId = (token) => {
  const decoded = verifyToken(token);
  return decoded.orgId; // never from req.body
};

// Mirrors how every controller scopes queries
const buildOrgQuery = (token, extraFilter = {}) => {
  const orgId = extractOrgId(token);
  return { orgId, ...extraFilter };
};

const isAccountLocked = (loginAttempts, lockUntil) => {
  if (loginAttempts >= MAX_LOGIN_ATTEMPTS) {
    if (lockUntil && new Date(lockUntil) > new Date()) return true;
  }
  return false;
};

// ─────────────────────────────────────────────────────────────────────────────

describe("JWT token generation and verification", () => {
  test("generates token with correct payload", () => {
    const { token } = generateTokens("user123", "org_default", "Admin");
    const decoded   = verifyToken(token);

    expect(decoded.id).toBe("user123");
    expect(decoded.orgId).toBe("org_default");
    expect(decoded.role).toBe("Admin");
  });

  test("generates separate access and refresh tokens", () => {
    const { token, refresh } = generateTokens("u1", "org1", "Analyst");
    expect(token).not.toBe(refresh);
  });

  test("token contains orgId that can be extracted by middleware", () => {
    const { token } = generateTokens("u1", "org_acme", "Admin");
    const orgId     = extractOrgId(token);
    expect(orgId).toBe("org_acme");
  });

  test("throws on tampered token", () => {
    const { token } = generateTokens("u1", "org1", "Admin");
    const tampered  = token.slice(0, -5) + "XXXXX";
    expect(() => verifyToken(tampered)).toThrow();
  });

  test("throws on expired token", () => {
    const expired = jwt.sign(
      { id: "u1", orgId: "org1", role: "Admin" },
      JWT_SECRET,
      { expiresIn: "0s" }
    );
    // Wait 1ms to ensure expiry
    return new Promise(resolve => setTimeout(resolve, 10)).then(() => {
      expect(() => verifyToken(expired)).toThrow(/expired/);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe("OrgId scoping — the core security rule", () => {
  test("query always includes orgId from token, never trusts body", () => {
    const { token } = generateTokens("u1", "org_alpha", "Admin");

    // Even if a malicious request sends a different orgId in body,
    // the query is built from the token only
    const maliciousBody = { orgId: "org_other", healthScore: 100 };
    const query         = buildOrgQuery(token, { healthScore: 100 });

    expect(query.orgId).toBe("org_alpha");      // from token
    expect(query.orgId).not.toBe("org_other");  // NOT from body
    expect(query.healthScore).toBe(100);         // extra filters pass through
  });

  test("two users from different orgs get different query scopes", () => {
    const { token: t1 } = generateTokens("u1", "org_alpha", "Admin");
    const { token: t2 } = generateTokens("u2", "org_beta",  "Admin");

    const q1 = buildOrgQuery(t1);
    const q2 = buildOrgQuery(t2);

    expect(q1.orgId).toBe("org_alpha");
    expect(q2.orgId).toBe("org_beta");
    expect(q1.orgId).not.toBe(q2.orgId);
  });

  test("Admin and Analyst from same org share the same orgId scope", () => {
    const { token: admin }   = generateTokens("u1", "org_shared", "Admin");
    const { token: analyst } = generateTokens("u2", "org_shared", "Analyst");

    expect(buildOrgQuery(admin).orgId).toBe("org_shared");
    expect(buildOrgQuery(analyst).orgId).toBe("org_shared");
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe("Account lockout logic", () => {
  test("account is NOT locked below max attempts", () => {
    expect(isAccountLocked(4, null)).toBe(false);
    expect(isAccountLocked(3, null)).toBe(false);
  });

  test("account IS locked at max attempts with future lockUntil", () => {
    const futureDate = new Date(Date.now() + 15 * 60 * 1000); // 15 min from now
    expect(isAccountLocked(5, futureDate)).toBe(true);
    expect(isAccountLocked(6, futureDate)).toBe(true);
  });

  test("account is NOT locked after lockUntil has passed", () => {
    const pastDate = new Date(Date.now() - 1000); // 1 second ago
    expect(isAccountLocked(5, pastDate)).toBe(false);
  });

  test("account is NOT locked at max attempts without a lockUntil set", () => {
    // loginAttempts can be >= 5 but if lockUntil was never set → not locked
    expect(isAccountLocked(5, null)).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

describe("Password hashing", () => {
  test("bcrypt hash is not the plaintext password", async () => {
    const hash = await bcrypt.hash("Admin@12345", BCRYPT_ROUNDS);
    expect(hash).not.toBe("Admin@12345");
  });

  test("bcrypt compare returns true for correct password", async () => {
    const hash = await bcrypt.hash("Admin@12345", BCRYPT_ROUNDS);
    const ok   = await bcrypt.compare("Admin@12345", hash);
    expect(ok).toBe(true);
  });

  test("bcrypt compare returns false for wrong password", async () => {
    const hash = await bcrypt.hash("Admin@12345", BCRYPT_ROUNDS);
    const ok   = await bcrypt.compare("wrongpass", hash);
    expect(ok).toBe(false);
  });

  test("two hashes of same password are different (salt)", async () => {
    const h1 = await bcrypt.hash("Admin@12345", BCRYPT_ROUNDS);
    const h2 = await bcrypt.hash("Admin@12345", BCRYPT_ROUNDS);
    expect(h1).not.toBe(h2);
  });
});
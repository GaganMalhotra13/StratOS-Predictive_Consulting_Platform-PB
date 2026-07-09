import logger from "./logger.js";

const REQUIRED_VARS = [
  { key: "MONGO_URL",   desc: "MongoDB Atlas connection string" },
  { key: "JWT_SECRET",  desc: "JWT signing secret (min 32 chars)" },
  { key: "PORT",        desc: "Server port", optional: true },
];

export const validateEnv = () => {
  const missing = [];
  const warnings = [];

  REQUIRED_VARS.forEach(({ key, desc, optional }) => {
    const val = process.env[key];
    if (!val && !optional) {
      missing.push(`  ✗ ${key} — ${desc}`);
    }
    if (key === "JWT_SECRET" && val && val.length < 32) {
      warnings.push(`  ⚠ ${key} is less than 32 characters — use a longer secret`);
    }
  });

  if (missing.length > 0) {
    logger.error("Missing required environment variables:");
    missing.forEach((m) => logger.error(m));
    logger.error("Add these to your .env file and restart.");
    process.exit(1);
  }

  if (warnings.length > 0) {
    warnings.forEach((w) => logger.warn(w));
  }

  logger.info("Environment variables validated ✓");
};
// server/services/aiAdapter.js
// FIX: gemini-1.5-flash → gemini-2.0-flash (1.5-flash returns 404 on v1beta)
// FIX: safeParseJSON strips markdown backticks Gemini sometimes wraps responses in
// FIX: resets cached client on error so next call retries fresh

import { GoogleGenerativeAI } from "@google/generative-ai";
import logger from "../config/logger.js";

const isAIEnabled = () =>
  process.env.AI_PROVIDER &&
  process.env.AI_PROVIDER.toLowerCase() !== "none" &&
  process.env.AI_API_KEY;

const SYSTEM_PROMPT = `You are StratOS, an AI engine for the APR consulting intelligence
framework. Analyse business entity health data and provide structured JSON insights.
Always respond with valid JSON only — no markdown, no backticks, no text outside JSON.`;

const PROMPTS = {
  assessment_insight: (ctx) => `
Analyse this entity and provide strategic insight.
Entity: ${ctx.entity} | Category: ${ctx.category} | Framework: ${ctx.framework}
Health score: ${ctx.currentScore}/100 | Status: ${ctx.isCorrupt ? "CORRUPT" : "Active"}
Trend: [${ctx.trend?.join(" → ")}]
Dimensions: ${JSON.stringify(ctx.dimensions || [])}

Framework lens:
${ctx.framework === "SWOT"         ? "Analyse through Strengths-Weaknesses-Opportunities-Threats." : ""}
${ctx.framework === "PESTEL"       ? "Analyse through Political-Economic-Social-Technological-Environmental-Legal lens." : ""}
${ctx.framework === "Porter"       ? "Analyse competitive forces: rivalry, suppliers, buyers, entrants, substitutes." : ""}
${ctx.framework === "Custom Audit" ? "Analyse custom dimensions for operational risk." : ""}

Respond with this exact JSON:
{"summary":"2-3 sentence strategic summary","risks":["risk1","risk2","risk3"],"recommendations":["action1","action2","action3"],"confidence":0.85}`,

  audit_recommendation: (ctx) => `
Generate an audit intervention recommendation.
Entity: ${ctx.entity} | Health: ${ctx.healthScore}/100
Audit: "${ctx.auditTitle}" | Priority: ${ctx.priority}
Description: ${ctx.description}

Respond with this exact JSON:
{"approach":"intervention approach in 2-3 sentences","steps":["step1","step2","step3","step4"],"expectedOutcome":"what success looks like","riskIfUnresolved":"consequence of inaction","estimatedRecovery":15}`,

  risk_patterns: (ctx) => `
Analyse this portfolio for systemic risk patterns.
Total entities: ${ctx.totalEntities} | Corrupt: ${ctx.corruptCount} | Avg health: ${ctx.avgHealth}
Categories: ${JSON.stringify(ctx.categories)}

Respond with this exact JSON:
{"summary":"2-3 sentence portfolio assessment","patterns":["pattern1","pattern2","pattern3"],"anomalies":["anomaly if any"],"forecast":"short-term outlook"}`,
};

const getMockResponse = (type, context) => ({
  assessment_insight: {
    summary: `${context.entity || "Entity"} shows ${context.isCorrupt ? "systemic deterioration" : "stable performance"} based on current metrics.`,
    risks: ["Monitor closely for further decline", "Review operational dependencies", "Benchmark against sector peers"],
    recommendations: ["Initiate stakeholder review", "Document root causes", "Schedule reassessment in 30 days"],
    confidence: 0, model: "mock", provider: "none", generatedAt: new Date(),
  },
  audit_recommendation: {
    approach: `Address root causes for ${context.entity || "entity"} through structured intervention.`,
    steps: ["Document current state", "Identify stakeholders", "Define success metrics", "Execute and monitor"],
    expectedOutcome: "Health score improvement of 10-15 points within 60 days",
    riskIfUnresolved: "Continued deterioration and increased financial exposure",
    estimatedRecovery: 10, model: "mock", provider: "none", generatedAt: new Date(),
  },
  risk_patterns: {
    summary: `Portfolio has ${context.corruptCount || 0} corrupt entities out of ${context.totalEntities || 0}. Average health: ${context.avgHealth || 0}/100.`,
    patterns: context.corruptCount > 0
      ? [`${context.corruptCount} entities showing systemic deterioration`, "Risk concentration detected"]
      : ["System operating within nominal parameters"],
    anomalies: [], forecast: "Configure AI_PROVIDER for live forecasting.",
    model: "mock", provider: "none", generatedAt: new Date(),
  },
}[type] || { summary: "Mock response", model: "mock", provider: "none", generatedAt: new Date() });

// Lazy Gemini client — reset on error
let geminiClient = null;

const getGemini = () => {
  if (!geminiClient) {
    const genAI = new GoogleGenerativeAI(process.env.AI_API_KEY);
    // gemini-2.0-flash is the current working model
    // gemini-1.5-flash returns 404 on v1beta (the endpoint used by this SDK)
    const modelName = process.env.AI_MODEL || "gemini-2.0-flash";
    geminiClient = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: { responseMimeType: "application/json" },
    });
  }
  return geminiClient;
};

// Strip markdown backticks Gemini sometimes wraps responses in
const safeParseJSON = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    const clean = raw.replace(/```json\s*/gi, "").replace(/```\s*/gi, "").trim();
    return JSON.parse(clean);
  }
};

const callGemini = async (type, context) => {
  const model  = getGemini();
  const prompt = `${SYSTEM_PROMPT}\n\n${PROMPTS[type](context)}`;
  const result = await model.generateContent(prompt);
  const raw    = result.response.text();
  const data   = safeParseJSON(raw);
  return {
    ...data,
    model:      process.env.AI_MODEL || "gemini-2.0-flash",
    provider:   "gemini",
    generatedAt: new Date(),
    tokensUsed:  result.response.usageMetadata?.totalTokenCount || 0,
  };
};

const callAIProvider = async (type, context) => {
  if (!isAIEnabled()) return getMockResponse(type, context);
  const provider = process.env.AI_PROVIDER?.toLowerCase();
  try {
    if (provider === "gemini") return await callGemini(type, context);
    logger.warn(`Unknown AI provider: ${provider}. Using mock.`);
    return getMockResponse(type, context);
  } catch (error) {
    logger.error(`AI provider error (${provider} / ${process.env.AI_MODEL || "gemini-2.0-flash"}): ${error.message}`);
    if (provider === "gemini") geminiClient = null; // reset so next call retries
    return getMockResponse(type, context);
  }
};

export const generateAssessmentInsight = async (node, history = []) => {
  try {
    return await callAIProvider("assessment_insight", {
      entity: node.targetEntity, category: node.category, framework: node.frameworkType,
      currentScore: node.healthScore, isCorrupt: node.isCorruptFlag,
      trend: history.slice(0, 3).map(h => h.healthScore).reverse(),
      dimensions: node.dimensions || [],
    });
  } catch (err) {
    logger.error(`Assessment insight failed: ${err.message}`);
    return getMockResponse("assessment_insight", { entity: node.targetEntity });
  }
};

export const generateAuditRecommendation = async (audit, node) => {
  try {
    return await callAIProvider("audit_recommendation", {
      entity: node?.targetEntity || "Entity", healthScore: node?.healthScore || 0,
      isCorrupt: node?.isCorruptFlag || false, auditTitle: audit.title,
      priority: audit.priority, description: audit.description || audit.auditAction || "",
    });
  } catch (err) {
    logger.error(`Audit recommendation failed: ${err.message}`);
    return getMockResponse("audit_recommendation", { entity: node?.targetEntity });
  }
};

export const analyzeRiskPatterns = async (nodes = [], audits = []) => {
  try {
    return await callAIProvider("risk_patterns", {
      totalEntities: nodes.length,
      corruptCount:  nodes.filter(n => n.isCorruptFlag).length,
      avgHealth:     nodes.length ? Math.round(nodes.reduce((s, n) => s + n.healthScore, 0) / nodes.length) : 0,
      categories:    [...new Set(nodes.map(n => n.category))],
    });
  } catch (err) {
    logger.error(`Risk pattern analysis failed: ${err.message}`);
    return getMockResponse("risk_patterns", { totalEntities: nodes.length });
  }
};
// client/src/hooks/useFormValidation.js
// Lightweight inline validation for assessment and audit forms.
// No external library needed — keeps bundle small.
//
// Usage:
//   const { errors, validate, clearError } = useFormValidation(rules);
//   const ok = validate(form);          // returns true/false
//   errors.targetEntity                 // "Entity name is required."
//   clearError("targetEntity");         // clears one field

import { useState, useCallback } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Validation rule runners
// ─────────────────────────────────────────────────────────────────────────────
const RUNNERS = {
  required:  (v) => (!v || String(v).trim().length === 0) ? "This field is required." : null,
  minLength: (v, n) => String(v).trim().length < n ? `Minimum ${n} characters.` : null,
  maxLength: (v, n) => String(v).trim().length > n ? `Maximum ${n} characters.` : null,
  min:       (v, n) => Number(v) < n ? `Minimum value is ${n}.` : null,
  max:       (v, n) => Number(v) > n ? `Maximum value is ${n}.` : null,
  pattern:   (v, re) => !re.test(v) ? "Invalid format." : null,
  custom:    (v, fn) => fn(v),
};

// ─────────────────────────────────────────────────────────────────────────────
// Pre-built rule sets for StratOS forms
// ─────────────────────────────────────────────────────────────────────────────
export const ASSESSMENT_RULES = {
  targetEntity: [
    { type: "required" },
    { type: "minLength", arg: 2 },
    { type: "maxLength", arg: 80 },
  ],
  healthScore: [
    { type: "min", arg: 0 },
    { type: "max", arg: 100 },
  ],
  // conditional — checked only when healthScore < 40
  weaknessReasoning: [
    {
      type: "custom",
      arg: (v) => (!v || v.trim().length < 10)
        ? "Root cause must be at least 10 characters."
        : null,
    },
  ],
  baseValuation: [
    { type: "min", arg: 0 },
  ],
};

export const AUDIT_RULES = {
  linkedNodeId: [{ type: "required" }],
  title:        [{ type: "required" }, { type: "minLength", arg: 3 }],
  projectedRoiRecovery: [{ type: "min", arg: 0 }],
  effortHours:          [{ type: "min", arg: 0 }],
};

export const REASSESS_RULES = {
  healthScore: [
    { type: "min", arg: 0 },
    { type: "max", arg: 100 },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────
const useFormValidation = (rules) => {
  const [errors, setErrors] = useState({});

  // Validate a specific field's value against its rules
  const validateField = useCallback((field, value, overrideRules) => {
    const fieldRules = overrideRules || rules[field] || [];
    for (const rule of fieldRules) {
      const result = RUNNERS[rule.type]?.(value, rule.arg);
      if (result) return result;   // first failure wins
    }
    return null;
  }, [rules]);

  // Validate entire form object — returns true if all pass
  const validate = useCallback((form, conditionalRules = {}) => {
    const newErrors = {};
    const allRules = { ...rules, ...conditionalRules };

    Object.keys(allRules).forEach((field) => {
      const err = validateField(field, form[field], allRules[field]);
      if (err) newErrors[field] = err;
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [rules, validateField]);

  // Clear one field's error (call on onChange)
  const clearError = useCallback((field) => {
    setErrors(prev => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  // Set a server-side error on a field
  const setError = useCallback((field, message) => {
    setErrors(prev => ({ ...prev, [field]: message }));
  }, []);

  const clearAll = useCallback(() => setErrors({}), []);

  return { errors, validate, validateField, clearError, setError, clearAll };
};

export default useFormValidation;
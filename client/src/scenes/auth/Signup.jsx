import React, { useState, useEffect, useRef } from "react";
import {
  Box, Typography, TextField, Button,
  CircularProgress, Alert, InputAdornment,
  IconButton, MenuItem,
} from "@mui/material";
import {
  VisibilityOutlined, VisibilityOffOutlined,
} from "@mui/icons-material";
import { motion, AnimatePresence } from "framer-motion";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useRegisterMutation } from "state/api";
import { setCredentials } from "state/globalSlice";
import { COLORS, FONTS } from "theme/constants";

const ROLES = [
  { value: "admin",    label: "Admin — full access" },
  { value: "analyst",  label: "Analyst — create and manage assessments" },
  { value: "viewer",   label: "Viewer — read only" },
];

const Signup = () => {
  const dispatch   = useDispatch();
  const navigate   = useNavigate();
  const canvasRef  = useRef(null);

  const [register, { isLoading }] = useRegisterMutation();

  const [form, setForm] = useState({
    name:     "",
    email:    "",
    password: "",
    role:     "analyst",
    orgId:    "",
  });
  const [showPass, setShowPass]  = useState(false);
  const [error,    setError]     = useState("");
  const [success,  setSuccess]   = useState(false);

  // Particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    const W = canvas.width  = canvas.offsetWidth;
    const H = canvas.height = canvas.offsetHeight;
    const pts = Array.from({ length: 45 }, () => ({
      x:  Math.random() * W,
      y:  Math.random() * H,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
      r:  Math.random() + 0.3,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      pts.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(139,92,246,0.4)";
        ctx.fill();
      });
      pts.forEach((a, i) => {
        pts.slice(i + 1).forEach((b) => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 100) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(139,92,246,${0.06 * (1 - d / 100)})`;
            ctx.lineWidth   = 0.5;
            ctx.stroke();
          }
        });
      });
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError("");

    if (!form.name || !form.email || !form.password) {
      setError("All fields are required.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) {
      setError("Password must contain uppercase, lowercase, and a number.");
      return;
    }

    try {
      const result = await register({
        name:     form.name,
        email:    form.email,
        password: form.password,
        role:     form.role,
        orgId:    form.orgId || `org_${Date.now()}`,
      }).unwrap();

      dispatch(setCredentials({
        token: result.token,
        user:  result.data.user,
      }));

      setSuccess(true);
      setTimeout(() => navigate("/dashboard"), 800);
    } catch (err) {
      setError(err?.data?.message || "Registration failed.");
    }
  };

  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      backgroundColor: "rgba(0,0,0,0.3)",
      borderRadius:    "8px",
      fontSize:        "13px",
      color:           "#fff",
      fontFamily:      FONTS.mono,
      "& fieldset": { borderColor: COLORS.glassBorder },
      "&:hover fieldset": { borderColor: COLORS.glassBorderHover },
      "&.Mui-focused fieldset": {
        borderColor: "#8B5CF6",
        boxShadow:   "0 0 0 3px rgba(139,92,246,0.15)",
      },
    },
    "& .MuiInputLabel-root":             { color: COLORS.textMuted, fontSize: "12px" },
    "& .MuiInputLabel-root.Mui-focused": { color: "#8B5CF6" },
    "& input":             { color: "#fff" },
    "& .MuiSelect-select": { color: "#fff" },
    "& .MuiFormHelperText-root": { color: COLORS.textDim, fontSize: "10px" },
  };

  return (
    <Box sx={{
      minHeight:       "100vh",
      backgroundColor: COLORS.bg,
      display:         "flex",
      overflow:        "hidden",
      position:        "relative",
    }}>
      <canvas
        ref={canvasRef}
        style={{
          position:      "absolute",
          inset:         0,
          width:         "100%",
          height:        "100%",
          opacity:       0.08,
          pointerEvents: "none",
        }}
      />

      {/* LEFT PANEL */}
      <Box sx={{
        display:        { xs: "none", md: "flex" },
        flex:           1,
        flexDirection:  "column",
        justifyContent: "space-between",
        p:              "3rem",
        borderRight:    `1px solid ${COLORS.glassBorder}`,
        position:       "relative",
        overflow:       "hidden",
      }}>
        <Box sx={{
          position:     "absolute",
          top:          "-100px",
          right:        "-100px",
          width:        "400px",
          height:       "400px",
          borderRadius: "50%",
          background:   "radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        {/* BRAND */}
        <Box display="flex" alignItems="center" gap="8px">
          <Box sx={{
            width: 8, height: 8, borderRadius: "50%",
            backgroundColor: COLORS.teal,
            boxShadow:       `0 0 8px ${COLORS.teal}`,
          }} />
          <Typography sx={{
            fontFamily:    FONTS.mono,
            fontSize:      "18px",
            fontWeight:    700,
            color:         "#fff",
            letterSpacing: "0.1em",
          }}>
            STRAT<span style={{ color: COLORS.teal }}>OS</span>
          </Typography>
        </Box>

        <Box>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Typography sx={{
              fontSize:      "36px",
              fontWeight:    600,
              color:         "#fff",
              lineHeight:    1.2,
              letterSpacing: "-0.02em",
              mb:            "1rem",
              fontFamily:    "Inter",
            }}>
              Join the APR<br />Intelligence<br />Platform
            </Typography>
            <Typography sx={{
              fontSize:   "14px",
              color:      COLORS.textSecondary,
              lineHeight: 1.7,
              maxWidth:   "320px",
            }}>
              Create your organisation's diagnostic workspace.
              Assess entities, predict deterioration, recommend
              resolutions — all in one platform.
            </Typography>
          </motion.div>

          {/* FEATURE LIST */}
          <Box mt="2rem" display="flex" flexDirection="column" gap="0.6rem">
            {[
              "Multi-framework assessment (SWOT, PESTEL, Porter)",
              "AI-powered insight generation",
              "Real-time audit pipeline with cache invalidation",
              "Benchmark engine with sector comparisons",
            ].map((feat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
              >
                <Box display="flex" alignItems="flex-start" gap="8px">
                  <Typography sx={{
                    fontSize:   "11px",
                    color:      COLORS.teal,
                    mt:         "1px",
                    flexShrink: 0,
                  }}>
                    ✓
                  </Typography>
                  <Typography sx={{
                    fontSize:   "12px",
                    color:      COLORS.textSecondary,
                    lineHeight: 1.5,
                  }}>
                    {feat}
                  </Typography>
                </Box>
              </motion.div>
            ))}
          </Box>
        </Box>

        <Typography sx={{
          fontSize:      "9px",
          color:         COLORS.textDim,
          fontFamily:    FONTS.mono,
          letterSpacing: "0.1em",
        }}>
          APR FRAMEWORK ENGINE · Assess · Predict · Recommend
        </Typography>
      </Box>

      {/* RIGHT PANEL — FORM */}
      <Box sx={{
        width:          { xs: "100%", md: "480px" },
        display:        "flex",
        flexDirection:  "column",
        alignItems:     "center",
        justifyContent: "center",
        p:              { xs: "2rem", md: "3rem" },
        position:       "relative",
        overflowY:      "auto",
      }}>

        {/* MOBILE BRAND */}
        <Box sx={{
          display:    { xs: "flex", md: "none" },
          alignItems: "center",
          gap:        "8px",
          mb:         "2rem",
        }}>
          <Box sx={{
            width: 8, height: 8, borderRadius: "50%",
            backgroundColor: COLORS.teal,
          }} />
          <Typography sx={{
            fontFamily:    FONTS.mono,
            fontSize:      "16px",
            fontWeight:    700,
            color:         "#fff",
            letterSpacing: "0.1em",
          }}>
            STRAT<span style={{ color: COLORS.teal }}>OS</span>
          </Typography>
        </Box>

        <Box sx={{ width: "100%", maxWidth: "360px" }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Typography sx={{
              fontSize:      "11px",
              fontWeight:    600,
              letterSpacing: "0.14em",
              color:         "#8B5CF6",
              fontFamily:    FONTS.mono,
              textTransform: "uppercase",
              mb:            "4px",
            }}>
              Create account
            </Typography>
            <Typography sx={{
              fontSize:      "22px",
              fontWeight:    500,
              color:         "#fff",
              mb:            "2rem",
              letterSpacing: "-0.01em",
            }}>
              Start your StratOS workspace
            </Typography>
          </motion.div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10, height: 0 }}
                animate={{ opacity: 1, y: 0,   height: "auto" }}
                exit={{   opacity: 0, y: -10,  height: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Alert
                  severity="error"
                  sx={{
                    mb:              "1.2rem",
                    backgroundColor: COLORS.redDim,
                    border:          `1px solid ${COLORS.redBorder}`,
                    color:           COLORS.red,
                    fontSize:        "12px",
                    fontFamily:      FONTS.mono,
                    "& .MuiAlert-icon": { color: COLORS.red },
                  }}
                >
                  {error}
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}
          >
            {[
              { label: "Full Name",     key: "name",  type: "text",
                placeholder: "e.g. Rahul Sharma" },
              { label: "Work Email",    key: "email", type: "email",
                placeholder: "you@company.com" },
            ].map(({ label, key, type, placeholder }, i) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i, duration: 0.4 }}
              >
                <TextField
                  fullWidth
                  label={label}
                  type={type}
                  value={form[key]}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, [key]: e.target.value }))
                  }
                  size="small"
                  sx={fieldSx}
                  placeholder={placeholder}
                  disabled={isLoading || success}
                />
              </motion.div>
            ))}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
            >
              <TextField
                fullWidth
                label="Password"
                type={showPass ? "text" : "password"}
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                size="small"
                sx={fieldSx}
                disabled={isLoading || success}
                helperText="Min 8 chars, uppercase, lowercase, number"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPass(!showPass)}
                        sx={{ color: COLORS.textDim }}
                        size="small"
                        tabIndex={-1}
                      >
                        {showPass
                          ? <VisibilityOffOutlined sx={{ fontSize: 16 }} />
                          : <VisibilityOutlined   sx={{ fontSize: 16 }} />
                        }
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.4 }}
            >
              <TextField
                fullWidth
                select
                label="Role"
                value={form.role}
                onChange={(e) =>
                  setForm((p) => ({ ...p, role: e.target.value }))
                }
                size="small"
                sx={fieldSx}
                disabled={isLoading || success}
              >
                {ROLES.map((r) => (
                  <MenuItem key={r.value} value={r.value}>
                    {r.label}
                  </MenuItem>
                ))}
              </TextField>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              <TextField
                fullWidth
                label="Organisation ID (optional)"
                value={form.orgId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, orgId: e.target.value }))
                }
                size="small"
                sx={fieldSx}
                placeholder="Leave blank to auto-generate"
                helperText="Join an existing org by entering their ID"
                disabled={isLoading || success}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.4 }}
            >
              <Button
                type="submit"
                fullWidth
                disabled={isLoading || success}
                sx={{
                  py:            "0.75rem",
                  background:    success
                    ? "linear-gradient(135deg, #8B5CF6, #6D28D9)"
                    : "linear-gradient(135deg, #8B5CF6, #6D28D9)",
                  color:         "#fff",
                  fontWeight:    700,
                  fontSize:      "12px",
                  textTransform: "none",
                  fontFamily:    FONTS.mono,
                  letterSpacing: "0.1em",
                  borderRadius:  "8px",
                  boxShadow:     "0 0 20px rgba(139,92,246,0.3)",
                  transition:    "all 0.2s",
                  "&:hover:not(:disabled)": {
                    boxShadow: "0 0 30px rgba(139,92,246,0.4)",
                  },
                  "&.Mui-disabled": {
                    background: "rgba(139,92,246,0.3)",
                    color:      "#fff",
                  },
                }}
              >
                {success ? (
                  "WORKSPACE CREATED ✓"
                ) : isLoading ? (
                  <Box display="flex" alignItems="center" gap="8px">
                    <CircularProgress size={14} sx={{ color: "#fff" }} />
                    <span>CREATING WORKSPACE...</span>
                  </Box>
                ) : (
                  "CREATE WORKSPACE →"
                )}
              </Button>
            </motion.div>
          </Box>

          {/* SIGN IN LINK */}
          <Box textAlign="center" mt="1.5rem">
            <Typography
              sx={{
                fontSize:   "12px",
                color:      COLORS.textSecondary,
                display:    "inline",
              }}
            >
              Already have a workspace?{" "}
            </Typography>
            <Typography
              onClick={() => navigate("/login")}
              sx={{
                fontSize:   "12px",
                color:      COLORS.teal,
                cursor:     "pointer",
                display:    "inline",
                fontWeight: 500,
                "&:hover":  { textDecoration: "underline" },
              }}
            >
              Sign in →
            </Typography>
          </Box>

          <Box textAlign="center" mt="0.75rem">
            <Typography
              onClick={() => navigate("/")}
              sx={{
                fontSize:      "11px",
                color:         COLORS.textDim,
                cursor:        "pointer",
                fontFamily:    FONTS.mono,
                letterSpacing: "0.06em",
                "&:hover":     { color: COLORS.teal },
                transition:    "color 0.2s",
              }}
            >
              ← BACK TO LANDING
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default Signup;
import React, { useState, useEffect, useRef } from "react";
import {
  Box, Typography, TextField, Button,
  CircularProgress, Alert, InputAdornment,
  IconButton,
} from "@mui/material";
import {
  VisibilityOutlined, VisibilityOffOutlined,
} from "@mui/icons-material";
import { motion, AnimatePresence } from "framer-motion";
import { useDispatch } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { useLoginMutation } from "state/api";
import { setCredentials } from "state/globalSlice";
import { COLORS, FONTS } from "theme/constants";

const SCAN_LINES = Array.from({ length: 6 }, (_, i) => i);

const Login = () => {
  const dispatch   = useDispatch();
  const navigate   = useNavigate();
  const location   = useLocation();
  const canvasRef  = useRef(null);
  const from       = location.state?.from?.pathname || "/dashboard";

  const [login, { isLoading }] = useLoginMutation();

  const [form,      setForm]      = useState({ email: "", password: "" });
  const [showPass,  setShowPass]  = useState(false);
  const [error,     setError]     = useState("");
  const [scanning,  setScanning]  = useState(false);
  const [scanLine,  setScanLine]  = useState(0);
  const [success,   setSuccess]   = useState(false);

  // Background canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    const W = canvas.width  = canvas.offsetWidth;
    const H = canvas.height = canvas.offsetHeight;

    const pts = Array.from({ length: 50 }, () => ({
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
        ctx.fillStyle = "rgba(0,255,209,0.35)";
        ctx.fill();
      });
      pts.forEach((a, i) => {
        pts.slice(i + 1).forEach((b) => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 100) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(0,255,209,${0.07 * (1 - d / 100)})`;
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

  // Scan line animation on submit
  useEffect(() => {
    if (!scanning) return;
    let i = 0;
    const t = setInterval(() => {
      setScanLine(i % SCAN_LINES.length);
      i++;
    }, 120);
    return () => clearInterval(t);
  }, [scanning]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError("");

    if (!form.email || !form.password) {
      setError("Both fields are required.");
      return;
    }

    setScanning(true);
    try {
      const result = await login({
        email:    form.email,
        password: form.password,
      }).unwrap();

      dispatch(setCredentials({
        token: result.token,
        user:  result.data.user,
      }));

      setSuccess(true);
      setTimeout(() => navigate(from, { replace: true }), 800);
    } catch (err) {
      setScanning(false);
      const msg = err?.data?.message || "Authentication failed.";
      setError(msg);
    }
  };

  const inputSx = {
    "& .MuiOutlinedInput-root": {
      backgroundColor: "rgba(0,0,0,0.3)",
      borderRadius:    "8px",
      fontSize:        "13px",
      color:           "#fff",
      fontFamily:      FONTS.mono,
      "& fieldset": {
        borderColor: COLORS.glassBorder,
      },
      "&:hover fieldset": {
        borderColor: COLORS.glassBorderHover,
      },
      "&.Mui-focused fieldset": {
        borderColor: COLORS.teal,
        boxShadow:   `0 0 0 3px ${COLORS.tealDim}`,
      },
    },
    "& .MuiInputLabel-root": {
      color:      COLORS.textMuted,
      fontSize:   "12px",
      fontFamily: FONTS.mono,
    },
    "& .MuiInputLabel-root.Mui-focused": {
      color: COLORS.teal,
    },
    "& input": {
      letterSpacing: "0.04em",
    },
  };

  return (
    <Box
      sx={{
        minHeight:       "100vh",
        backgroundColor: COLORS.bg,
        display:         "flex",
        overflow:        "hidden",
        position:        "relative",
      }}
    >
      {/* BG Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position:      "absolute",
          inset:         0,
          width:         "100%",
          height:        "100%",
          opacity:       0.1,
          pointerEvents: "none",
        }}
      />

      {/* Left panel — branding */}
      <Box
        sx={{
          display:        { xs: "none", md: "flex" },
          flex:           1,
          flexDirection:  "column",
          justifyContent: "space-between",
          p:              "3rem",
          borderRight:    `1px solid ${COLORS.glassBorder}`,
          position:       "relative",
          overflow:       "hidden",
        }}
      >
        {/* Glow orb */}
        <Box sx={{
          position:     "absolute",
          bottom:       "-100px",
          left:         "-100px",
          width:        "400px",
          height:       "400px",
          borderRadius: "50%",
          background:   `radial-gradient(circle, ${COLORS.tealDim} 0%, transparent 70%)`,
          pointerEvents: "none",
        }} />

        {/* Brand */}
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

        {/* Centre content */}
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
              Diagnostic<br />Intelligence<br />Platform
            </Typography>
            <Typography sx={{
              fontSize:   "14px",
              color:      COLORS.textSecondary,
              lineHeight: 1.7,
              maxWidth:   "320px",
            }}>
              The APR framework engine assesses, predicts, and
              resolves entity health in real time.
            </Typography>
          </motion.div>

          {/* Scan lines decoration */}
          <Box sx={{ mt: "2rem", display: "flex", flexDirection: "column", gap: "6px" }}>
            {SCAN_LINES.map((_, i) => (
              <motion.div
                key={i}
                initial={{ width: "0%", opacity: 0 }}
                animate={{ width: `${60 + i * 8}%`, opacity: 1 }}
                transition={{ delay: 0.5 + i * 0.1, duration: 0.6 }}
              >
                <Box sx={{
                  height:       "2px",
                  borderRadius: "1px",
                  backgroundColor: scanning && scanLine === i
                    ? COLORS.teal
                    : "rgba(255,255,255,0.06)",
                  boxShadow: scanning && scanLine === i
                    ? `0 0 8px ${COLORS.teal}`
                    : "none",
                  transition: "all 0.15s",
                }} />
              </motion.div>
            ))}
            <Typography sx={{
              fontSize:      "9px",
              color:         COLORS.textDim,
              fontFamily:    FONTS.mono,
              letterSpacing: "0.12em",
              mt:            "0.5rem",
            }}>
              {scanning ? "AUTHENTICATING..." : "APR FRAMEWORK ACTIVE"}
            </Typography>
          </Box>
        </Box>

        {/* Stats */}
        <Box display="flex" gap="2rem">
          {[
            { v: "3-period", l: "Moving avg" },
            { v: "2.0×",     l: "Risk multiplier" },
            { v: "Real-time", l: "Cache invalidation" },
          ].map(({ v, l }) => (
            <Box key={l}>
              <Typography sx={{
                fontSize:   "14px",
                fontWeight: 600,
                color:      COLORS.teal,
                fontFamily: FONTS.mono,
              }}>
                {v}
              </Typography>
              <Typography sx={{
                fontSize:      "9px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
                letterSpacing: "0.08em",
                mt:            "2px",
              }}>
                {l.toUpperCase()}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Right panel — form */}
      <Box
        sx={{
          width:          { xs: "100%", md: "480px" },
          display:        "flex",
          flexDirection:  "column",
          alignItems:     "center",
          justifyContent: "center",
          p:              { xs: "2rem", md: "3rem" },
          position:       "relative",
        }}
      >
        {/* Mobile brand */}
        <Box
          sx={{
            display:       { xs: "flex", md: "none" },
            alignItems:    "center",
            gap:           "8px",
            mb:            "2rem",
          }}
        >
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
              color:         COLORS.teal,
              fontFamily:    FONTS.mono,
              textTransform: "uppercase",
              mb:            "4px",
            }}>
              Authentication
            </Typography>
            <Typography sx={{
              fontSize:      "22px",
              fontWeight:    500,
              color:         "#fff",
              mb:            "2rem",
              letterSpacing: "-0.01em",
            }}>
              Sign in to StratOS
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
            sx={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
            >
              <TextField
                fullWidth
                label="Email address"
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value }))
                }
                autoComplete="email"
                size="small"
                sx={inputSx}
                disabled={isLoading || success}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.4 }}
            >
              <TextField
                fullWidth
                label="Password"
                type={showPass ? "text" : "password"}
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                autoComplete="current-password"
                size="small"
                sx={inputSx}
                disabled={isLoading || success}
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
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              <Button
                type="submit"
                fullWidth
                disabled={isLoading || success}
                sx={{
                  py:            "0.75rem",
                  mt:            "0.5rem",
                  background:    success
                    ? `linear-gradient(135deg, #00FFD1, #00b894)`
                    : isLoading
                    ? "rgba(0,255,209,0.2)"
                    : `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                  color:         "#0F1117",
                  fontWeight:    700,
                  fontSize:      "12px",
                  textTransform: "none",
                  fontFamily:    FONTS.mono,
                  letterSpacing: "0.1em",
                  borderRadius:  "8px",
                  boxShadow:     success || isLoading
                    ? "none"
                    : `0 0 20px ${COLORS.tealGlow}`,
                  transition:    "all 0.2s",
                  "&:hover:not(:disabled)": {
                    boxShadow: `0 0 30px ${COLORS.tealGlow}`,
                  },
                  "&.Mui-disabled": {
                    background: isLoading
                      ? "rgba(0,255,209,0.15)"
                      : `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                    color: "#0F1117",
                  },
                }}
              >
                {success ? (
                  "ACCESS GRANTED ✓"
                ) : isLoading ? (
                  <Box display="flex" alignItems="center" gap="8px">
                    <CircularProgress size={14} sx={{ color: COLORS.teal }} />
                    <span>AUTHENTICATING...</span>
                  </Box>
                ) : (
                  "AUTHENTICATE →"
                )}
              </Button>
            </motion.div>
          </Box>

          {/* Demo credentials */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Box
              sx={{
                mt:              "1.5rem",
                p:               "0.75rem 1rem",
                borderRadius:    "8px",
                border:          `1px solid ${COLORS.glassBorder}`,
                backgroundColor: COLORS.glassSurface,
                cursor:          "pointer",
                transition:      "all 0.2s",
                "&:hover": {
                  borderColor:     COLORS.glassBorderHover,
                  backgroundColor: "rgba(255,255,255,0.05)",
                },
              }}
              onClick={() =>
                setForm({
                  email:    "admin@stratos.dev",
                  password: "Admin@12345",
                })
              }
            >
              <Typography sx={{
                fontSize:      "9px",
                color:         COLORS.textDim,
                fontFamily:    FONTS.mono,
                letterSpacing: "0.1em",
                mb:            "4px",
              }}>
                DEMO CREDENTIALS — CLICK TO FILL
              </Typography>
              <Typography sx={{
                fontSize:   "11px",
                color:      COLORS.textSecondary,
                fontFamily: FONTS.mono,
                lineHeight: 1.6,
              }}>
                admin@stratos.dev<br />Admin@12345
              </Typography>
            </Box>
          </motion.div>
              <Box textAlign="center" mt="1.5rem">
  <Typography sx={{
    fontSize: "12px",
    color:    COLORS.textSecondary,
    display:  "inline",
  }}>
    New to StratOS?{" "}
  </Typography>
  <Typography
    onClick={() => navigate("/signup")}
    sx={{
      fontSize:   "12px",
      color:      COLORS.teal,
      cursor:     "pointer",
      display:    "inline",
      fontWeight: 500,
      "&:hover":  { textDecoration: "underline" },
    }}
  >
    Create workspace →
  </Typography>
</Box>
          {/* Back to landing */}
          <Box textAlign="center" mt="1.5rem">
            <Typography
              onClick={() => navigate("/")}
              sx={{
                fontSize:  "11px",
                color:     COLORS.textDim,
                cursor:    "pointer",
                fontFamily: FONTS.mono,
                letterSpacing: "0.06em",
                "&:hover": { color: COLORS.teal },
                transition: "color 0.2s",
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

export default Login;
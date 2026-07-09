import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Typography, Grid } from "@mui/material";
import { motion, useInView } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { COLORS, FONTS, MOTION } from "theme/constants";

// ─────────────────────────────────────────────────────────────────────────────
// Particle canvas
// ─────────────────────────────────────────────────────────────────────────────
const ParticleCanvas = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas  = canvasRef.current;
    if (!canvas) return;
    const ctx     = canvas.getContext("2d");
    const W       = canvas.width  = window.innerWidth;
    const H       = canvas.height = window.innerHeight;

    const PARTICLES = Array.from({ length: 60 }, () => ({
      x:   Math.random() * W,
      y:   Math.random() * H,
      vx:  (Math.random() - 0.5) * 0.3,
      vy:  (Math.random() - 0.5) * 0.3,
      r:   Math.random() * 1.5 + 0.5,
      a:   Math.random() * 0.4 + 0.1,
    }));

    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      PARTICLES.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,255,209,${p.a})`;
        ctx.fill();
      });
      // Connection lines
      PARTICLES.forEach((a, i) => {
        PARTICLES.slice(i + 1).forEach(b => {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(0,255,209,${0.06 * (1 - d / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas ref={canvasRef} style={{
      position: "absolute", inset: 0,
      width: "100%", height: "100%",
      pointerEvents: "none",
    }} />
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Rotating word carousel
// ─────────────────────────────────────────────────────────────────────────────
const WORDS = ["Vendors", "Clients", "Departments", "Competitors", "Markets", "Partners"];
const RotatingWord = () => {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx(i => (i + 1) % WORDS.length);
        setVisible(true);
      }, 300);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <Box component="span" sx={{
      display: "inline-block",
      color:   COLORS.teal,
      textShadow: `0 0 40px ${COLORS.teal}55`,
      transition: "opacity 0.3s, transform 0.3s",
      opacity:   visible ? 1 : 0,
      transform: visible ? "translateY(0)" : "translateY(-8px)",
    }}>
      {WORDS[idx]}
    </Box>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Feature card
// ─────────────────────────────────────────────────────────────────────────────
const FeatureCard = ({ icon, title, desc, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    whileHover={{ y: -3 }}
  >
    <Box sx={{
      p: "1.75rem",
      borderRadius: "14px",
      border: `1px solid ${COLORS.glassBorder}`,
      backgroundColor: "rgba(19,19,26,0.7)",
      backdropFilter: "blur(12px)",
      height: "100%",
      transition: "border-color 0.2s, box-shadow 0.2s",
      "&:hover": {
        borderColor: `${color}33`,
        boxShadow: `0 0 30px ${color}08`,
      },
    }}>
      <Box sx={{
        width: 44, height: 44, borderRadius: "10px",
        border: `1px solid ${color}22`,
        backgroundColor: `${color}0D`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "22px", mb: "1rem",
      }}>
        {icon}
      </Box>
      <Typography sx={{
        fontFamily:    FONTS.display,
        fontSize:      "1rem",
        fontWeight:    700,
        letterSpacing: "-0.02em",
        color:         "#fff",
        mb:            "0.5rem",
      }}>
        {title}
      </Typography>
      <Typography sx={{
        fontFamily: FONTS.sans,
        fontSize:   "13px",
        color:      COLORS.textSecondary,
        lineHeight: 1.65,
      }}>
        {desc}
      </Typography>
    </Box>
  </motion.div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Landing Page
// ─────────────────────────────────────────────────────────────────────────────
const Landing = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: "⬡", color: COLORS.teal,   delay: 0,
      title: "Assess",
      desc:  "Submit any entity — vendor, client, or department — through SWOT, PESTEL, Porter, or a custom audit framework.",
    },
    {
      icon: "◈", color: COLORS.purple, delay: 0.08,
      title: "Predict",
      desc:  "3-period moving average detects deterioration trends. Non-linear loss extrapolation quantifies financial exposure.",
    },
    {
      icon: "⊕", color: COLORS.amber,  delay: 0.16,
      title: "Recommend",
      desc:  "Auto-generated audit blueprints with ROI projections. Recovery velocity tracked across every resolved intervention.",
    },
    {
      icon: "◎", color: COLORS.blue,   delay: 0.24,
      title: "Intelligence",
      desc:  "AI-powered insights via Gemini, Claude, or GPT-4o. Portfolio-level pattern detection across all entities.",
    },
  ];

  const metrics = [
    { value: "3-period", label: "Moving average",       color: COLORS.teal   },
    { value: "2×",       label: "Loss multiplier <20",  color: COLORS.red    },
    { value: "4 tags",   label: "RTK cache invalidated",color: COLORS.purple },
    { value: "5",        label: "Security layers",      color: COLORS.amber  },
  ];

  return (
    <Box sx={{
      minHeight: "100vh",
      backgroundColor: COLORS.bg,
      overflowX: "hidden",
    }}>
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <Box sx={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        backgroundColor: "rgba(15,17,23,0.85)",
        backdropFilter: "blur(20px)",
        borderBottom: `1px solid ${COLORS.glassBorder}`,
        px: { xs: "1.5rem", md: "3rem" },
        py: "1rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <Typography sx={{
          fontFamily:    FONTS.display,
          fontSize:      "1.2rem",
          fontWeight:    800,
          letterSpacing: "-0.03em",
          color:         "#fff",
        }}>
          Strat<span style={{ color: COLORS.teal }}>OS</span>
        </Typography>

        <Box display="flex" gap="0.75rem" alignItems="center">
          <Button onClick={() => navigate("/login")}
            sx={{
              fontFamily: FONTS.sans, fontSize: "13px", fontWeight: 500,
              color: COLORS.textSecondary, textTransform: "none",
              "&:hover": { color: "#fff" },
            }}>
            Sign in
          </Button>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button onClick={() => navigate("/signup")}
              sx={{
                fontFamily: FONTS.sans, fontSize: "13px", fontWeight: 600,
                background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                color: "#0F1117", borderRadius: "8px", px: "1.2rem", py: "0.45rem",
                textTransform: "none", boxShadow: `0 0 16px ${COLORS.tealGlow}`,
              }}>
              Get started
            </Button>
          </motion.div>
        </Box>
      </Box>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <Box sx={{
        minHeight: "100vh",
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative",
        pt: "80px",
        px: { xs: "1.5rem", md: "3rem" },
      }}
        className="bg-mesh"
      >
        <ParticleCanvas />

        <Box sx={{
          position: "relative", zIndex: 1,
          textAlign: "center", maxWidth: "820px",
        }}>
          {/* Badge */}
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Box sx={{
              display: "inline-flex", alignItems: "center", gap: "7px",
              px: "12px", py: "5px", borderRadius: "20px",
              border: `1px solid ${COLORS.tealBorder}`,
              backgroundColor: COLORS.tealDim, mb: "2rem",
            }}>
              <Box sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: COLORS.teal, boxShadow: `0 0 6px ${COLORS.teal}` }} />
              <Typography sx={{ fontFamily: FONTS.mono, fontSize: "10px", fontWeight: 600, color: COLORS.teal, letterSpacing: "0.1em" }}>
                APR FRAMEWORK ENGINE
              </Typography>
            </Box>
          </motion.div>

          {/* Main heading — Sora, big */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
            <Typography sx={{
              fontFamily:    FONTS.display,
              fontSize:      { xs: "2.4rem", sm: "3.2rem", md: "4rem" },
              fontWeight:    800,
              letterSpacing: "-0.04em",
              lineHeight:    1.06,
              color:         "#fff",
              mb:            "1rem",
            }}>
              Diagnose your{" "}
              <RotatingWord />
              <br />
              before they fail.
            </Typography>
          </motion.div>

          {/* Subheading — Inter */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.22 }}>
            <Typography sx={{
              fontFamily: FONTS.sans,
              fontSize:   { xs: "1rem", md: "1.15rem" },
              color:      COLORS.textSecondary,
              lineHeight: 1.65,
              mb:         "2.5rem",
              maxWidth:   "560px",
              mx:         "auto",
              fontWeight: 400,
            }}>
              StratOS automates the Assess → Predict → Recommend cycle.
              Moving average deterioration detection. Real-time audit resolution.
              Financial loss extrapolation.
            </Typography>
          </motion.div>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32 }}
            style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}
          >
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Button onClick={() => navigate("/signup")}
                sx={{
                  fontFamily: FONTS.sans, fontSize: "14px", fontWeight: 700,
                  background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
                  color: "#0B0D12", borderRadius: "10px",
                  px: "1.8rem", py: "0.75rem", textTransform: "none",
                  boxShadow: `0 0 30px ${COLORS.tealGlow}`,
                  "&:hover": { boxShadow: `0 0 40px ${COLORS.tealGlow}` },
                }}>
                Start for free →
              </Button>
            </motion.div>
            <Button onClick={() => navigate("/login")}
              sx={{
                fontFamily: FONTS.sans, fontSize: "14px", fontWeight: 500,
                color: COLORS.textSecondary,
                border: `1px solid ${COLORS.glassBorder}`,
                borderRadius: "10px", px: "1.8rem", py: "0.75rem", textTransform: "none",
                "&:hover": { borderColor: COLORS.glassBorderHover, color: "#fff" },
              }}>
              Sign in
            </Button>
          </motion.div>

          {/* Demo hint */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            <Typography sx={{ fontFamily: FONTS.mono, fontSize: "10px", color: COLORS.textDim, mt: "1.5rem", letterSpacing: "0.08em" }}>
              demo: admin@stratos.dev / Admin@12345
            </Typography>
          </motion.div>
        </Box>
      </Box>

      {/* ── Live metrics strip ─────────────────────────────────────────────── */}
      <Box sx={{
        py: "2.5rem", px: { xs: "1.5rem", md: "3rem" },
        borderTop: `1px solid ${COLORS.glassBorder}`,
        borderBottom: `1px solid ${COLORS.glassBorder}`,
        backgroundColor: "rgba(255,255,255,0.012)",
      }}>
        <Box display="flex" justifyContent="center" gap={{ xs: "2rem", md: "5rem" }} flexWrap="wrap">
          {metrics.map(({ value, label, color }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
            >
              <Box textAlign="center">
                <Typography sx={{
                  fontFamily:    FONTS.display,
                  fontSize:      "2rem",
                  fontWeight:    800,
                  color,
                  letterSpacing: "-0.03em",
                  textShadow:    `0 0 20px ${color}55`,
                  lineHeight:    1,
                  mb:            "4px",
                }}>
                  {value}
                </Typography>
                <Typography sx={{
                  fontFamily: FONTS.sans,
                  fontSize:   "12px",
                  color:      COLORS.textDim,
                }}>
                  {label}
                </Typography>
              </Box>
            </motion.div>
          ))}
        </Box>
      </Box>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <Box sx={{ px: { xs: "1.5rem", md: "3rem" }, py: "5rem", maxWidth: "1100px", mx: "auto" }}>
        <Box textAlign="center" mb="3.5rem">
          <Typography sx={{
            fontFamily:    FONTS.display,
            fontSize:      { xs: "1.8rem", md: "2.5rem" },
            fontWeight:    700,
            letterSpacing: "-0.03em",
            color:         "#fff",
            mb:            "0.75rem",
          }}>
            Everything a consultant needs.
            <br />
            <span style={{ color: COLORS.teal }}>Nothing they don't.</span>
          </Typography>
          <Typography sx={{
            fontFamily: FONTS.sans, fontSize: "14px",
            color: COLORS.textSecondary, maxWidth: "480px", mx: "auto", lineHeight: 1.65,
          }}>
            The APR framework digitised — from first assessment to resolved intervention.
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {features.map(f => (
            <Grid item xs={12} sm={6} key={f.title}>
              <FeatureCard {...f} />
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* ── Bottom CTA ────────────────────────────────────────────────────── */}
      <Box sx={{
        py: "5rem", px: { xs: "1.5rem", md: "3rem" },
        textAlign: "center",
        borderTop: `1px solid ${COLORS.glassBorder}`,
        background: `radial-gradient(ellipse 60% 40% at 50% 100%, ${COLORS.tealDim}, transparent)`,
      }}>
        <Typography sx={{
          fontFamily:    FONTS.display,
          fontSize:      { xs: "1.8rem", md: "2.6rem" },
          fontWeight:    800,
          letterSpacing: "-0.035em",
          color:         "#fff",
          mb:            "1rem",
        }}>
          Start diagnosing today.
        </Typography>
        <Typography sx={{
          fontFamily: FONTS.sans, fontSize: "14px",
          color: COLORS.textSecondary, mb: "2rem",
        }}>
          Free to use. No credit card required.
        </Typography>
        <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
          style={{ display: "inline-block" }}>
          <Button onClick={() => navigate("/signup")}
            sx={{
              fontFamily: FONTS.sans, fontSize: "15px", fontWeight: 700,
              background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
              color: "#0B0D12", borderRadius: "10px",
              px: "2.2rem", py: "0.85rem", textTransform: "none",
              boxShadow: `0 0 40px ${COLORS.tealGlow}`,
            }}>
            Get started for free →
          </Button>
        </motion.div>
      </Box>
    </Box>
  );
};

export default Landing;
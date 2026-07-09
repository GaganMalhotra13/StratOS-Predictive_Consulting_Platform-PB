// ─────────────────────────────────────────────────────────────────────────────
// StratOS  —  client/src/theme.js
//
// TYPE HIERARCHY:
//   Sora           → page titles, hero headings, KPI numbers, modal titles
//   Inter          → all body copy, descriptions, labels, buttons, nav
//   JetBrains Mono → health scores, timestamps, status codes, badges, mono data
//
// RULE: If a human reads it to understand something → Inter
//       If it's a data value, code, or status → Mono
//       If it's a headline that earns attention → Sora
// ─────────────────────────────────────────────────────────────────────────────

export const tokens = (mode) => ({
  grey: {
    0:   "#ffffff",
    10:  "#f6f6f6",
    50:  "#f0f0f0",
    100: "#e0e0e0",
    200: "#c2c2c2",
    300: "#a3a3a3",
    400: "#858585",
    500: "#666666",
    600: "#525252",
    700: "#3d3d3d",
    800: "#292929",
    900: "#141414",
    1000:"#000000",
  },
  primary: {
    100: "#d5d5de",
    200: "#ababbe",
    300: "#82829d",
    400: "#58587d",
    500: "#2e2e5c",
    600: "#252549",
    700: "#1c1c37",
    800: "#131325",
    900: "#0a0a12",
  },
  secondary: {
    50:  "#f0fdf9",
    100: "#ccfbef",
    200: "#99f6e0",
    300: "#5eead4",
    400: "#2dd4bf",
    500: "#00FFD1",
    600: "#0d9488",
    700: "#0f766e",
    800: "#115e59",
    900: "#134e4a",
  },
});

export const themeSettings = (mode) => {
  const colors = tokens(mode);

  return {
    palette: {
      mode,
      ...(mode === "dark"
        ? {
          primary:   { main: colors.primary[500] },
          secondary: { main: colors.secondary[500] },
          neutral: {
            dark:   colors.grey[700],
            main:   colors.grey[500],
            light:  colors.grey[100],
          },
          background: { default: "#0F1117", alt: "#13131A" },
        }
        : {
          primary:   { main: colors.primary[800] },
          secondary: { main: colors.secondary[500] },
          neutral: {
            dark:   colors.grey[700],
            main:   colors.grey[500],
            light:  colors.grey[100],
          },
          background: { default: "#0F1117", alt: "#13131A" },
        }
      ),
    },

    // ── Typography ──────────────────────────────────────────────────────────
    typography: {
      // Default: Inter for everything readable
      fontFamily: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"].join(","),
      fontSize: 13,

      // h1 — hero sections, landing page only
      h1: {
        fontFamily:    "Sora, Inter, sans-serif",
        fontSize:      "clamp(2.4rem, 5vw, 4rem)",
        fontWeight:    800,
        letterSpacing: "-0.04em",
        lineHeight:    1.08,
      },
      // h2 — page section headlines, feature headings
      h2: {
        fontFamily:    "Sora, Inter, sans-serif",
        fontSize:      "clamp(1.8rem, 3vw, 2.6rem)",
        fontWeight:    700,
        letterSpacing: "-0.03em",
        lineHeight:    1.15,
      },
      // h3 — modal titles, card group headers
      h3: {
        fontFamily:    "Sora, Inter, sans-serif",
        fontSize:      "1.4rem",
        fontWeight:    600,
        letterSpacing: "-0.025em",
        lineHeight:    1.25,
      },
      // h4 — section labels with weight
      h4: {
        fontFamily:    "Sora, Inter, sans-serif",
        fontSize:      "1.1rem",
        fontWeight:    600,
        letterSpacing: "-0.02em",
        lineHeight:    1.3,
      },
      // h5 — card titles, list group labels
      h5: {
        fontFamily: "Inter, sans-serif",
        fontSize:   "0.95rem",
        fontWeight: 600,
        lineHeight: 1.4,
      },
      // h6 — small card titles, subtitles
      h6: {
        fontFamily: "Inter, sans-serif",
        fontSize:   "0.85rem",
        fontWeight: 500,
        lineHeight: 1.4,
      },
      // Body — readable prose
      body1: {
        fontFamily:    "Inter, sans-serif",
        fontSize:      "0.875rem",
        lineHeight:    1.65,
        letterSpacing: "0.005em",
      },
      body2: {
        fontFamily: "Inter, sans-serif",
        fontSize:   "0.8125rem",
        lineHeight: 1.55,
      },
      // Caption — small labels, helper text
      caption: {
        fontFamily:    "Inter, sans-serif",
        fontSize:      "0.7rem",
        letterSpacing: "0.02em",
        lineHeight:    1.4,
      },
      // Overline — MONO status labels, section codes
      // e.g. "SYSTEM LIVE", "MA ACTIVE", "CORRUPT"
      overline: {
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      "0.6rem",
        fontWeight:    700,
        letterSpacing: "0.14em",
        lineHeight:    1.2,
        textTransform: "uppercase",
      },
      // Button
      button: {
        fontFamily:    "Inter, sans-serif",
        fontWeight:    600,
        letterSpacing: "0.01em",
        textTransform: "none",
      },
    },

    // ── Component overrides ─────────────────────────────────────────────────
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: "#0F1117",
            color: "#EBEBEB",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            fontFamily:    "Inter, sans-serif",
            fontWeight:    600,
            textTransform: "none",
            borderRadius:  "8px",
            letterSpacing: "0.01em",
          },
        },
      },
      MuiTypography: {
        defaultProps: { variantMapping: { h1: "h1", h2: "h2", h3: "h3" } },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: "12px" },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: { fontFamily: "Inter, sans-serif", textTransform: "none", fontWeight: 500 },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontFamily:    "Inter, sans-serif",
            fontSize:      "11px",
            fontWeight:    600,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color:         "rgba(255,255,255,0.35)",
          },
          body: { fontFamily: "Inter, sans-serif", fontSize: "13px" },
        },
      },
    },
  };
};
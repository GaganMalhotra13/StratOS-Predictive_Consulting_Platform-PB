// client/src/scenes/ledger/index.jsx
// Diagnostic Ledger — DataGrid with:
//   - Client-side quick filter (entity name, category, framework)
//   - Column sort (health score, loss, urgency)
//   - Proper loading skeletons + error state
//   - Drill-down modal on row click
//   - "Initiate audit →" routes to /audits with preselected node

import React, { useState, useMemo } from "react";
import {
  Box, Typography, InputAdornment, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Chip, LinearProgress,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { DataGrid } from "@mui/x-data-grid";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useGetAssessmentsQuery } from "state/api";
import Header       from "components/Header";
import FlexBetween  from "components/FlexBetween";
import HealthScoreBar  from "components/HealthScoreBar";
import CorruptionChip  from "components/CorruptionChip";
import { PageLoader, ErrorState } from "components/ErrorState";
import {
  COLORS, FONTS, HEALTH, MOTION,
  FRAMEWORK_COLORS, FRAMEWORK_OPTIONS, CATEGORY_OPTIONS,
} from "theme/constants";

// ─────────────────────────────────────────────────────────────────────────────
// Drill-down modal
// ─────────────────────────────────────────────────────────────────────────────
const DrillDownModal = ({ node, open, onClose }) => {
  const navigate = useNavigate();
  if (!node) return null;

  const color = HEALTH.getColor(node.healthScore);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth
      PaperProps={{ sx: {
        backgroundColor: COLORS.bgCard,
        border: `1px solid ${node.isCorruptFlag ? COLORS.redBorder : COLORS.glassBorder}`,
        borderRadius: "16px", backgroundImage: "none",
      }}}>
      <DialogTitle sx={{ pb: "0.5rem" }}>
        <Box sx={{
          height: "2px",
          background: `linear-gradient(90deg, ${color}, transparent)`,
          mb: "1rem", borderRadius: "1px", boxShadow: `0 0 8px ${color}`,
        }} />
        <FlexBetween>
          <Box>
            <Typography sx={{
              fontFamily: FONTS.display, fontSize: "1.15rem",
              fontWeight: 700, color: "#fff", letterSpacing: "-0.02em",
            }}>
              {node.targetEntity}
            </Typography>
            <Box display="flex" gap="6px" mt="4px" alignItems="center">
              <Box sx={{
                px: "7px", py: "2px", borderRadius: "4px",
                border: `1px solid ${(FRAMEWORK_COLORS[node.frameworkType] || COLORS.teal) + "44"}`,
                backgroundColor: `${(FRAMEWORK_COLORS[node.frameworkType] || COLORS.teal)}10`,
              }}>
                <Typography sx={{
                  fontSize: "9px", fontWeight: 700,
                  color: FRAMEWORK_COLORS[node.frameworkType] || COLORS.teal,
                  fontFamily: FONTS.mono, letterSpacing: "0.06em",
                }}>
                  {node.frameworkType}
                </Typography>
              </Box>
              <Typography sx={{ fontSize: "11px", color: COLORS.textDim }}>
                {node.category}
              </Typography>
            </Box>
          </Box>
          <CorruptionChip isCorrupt={node.isCorruptFlag} />
        </FlexBetween>
      </DialogTitle>

      <DialogContent>
        {/* Health score bar */}
        <Box mb="1.2rem">
          <FlexBetween mb="6px">
            <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary, fontFamily: FONTS.sans }}>
              Health score
            </Typography>
            <Typography sx={{
              fontFamily: FONTS.mono, fontSize: "18px", fontWeight: 700,
              color, textShadow: `0 0 12px ${color}55`,
            }}>
              {node.healthScore}<span style={{ fontSize: "10px", opacity: 0.5 }}>/100</span>
            </Typography>
          </FlexBetween>
          <HealthScoreBar score={node.healthScore} />
        </Box>

        {/* Dimensions */}
        {node.dimensions?.length > 0 && (
          <Box mb="1.2rem">
            <Typography sx={{
              fontSize: "9px", fontWeight: 700, letterSpacing: "0.1em",
              color: COLORS.textDim, textTransform: "uppercase",
              fontFamily: FONTS.sans, mb: "0.6rem",
            }}>
              Framework dimensions
            </Typography>
            {node.dimensions.map((d, i) => (
              <Box key={i} mb="0.5rem">
                <FlexBetween mb="2px">
                  <Typography sx={{ fontSize: "11px", color: COLORS.textSecondary }}>
                    {d.name}
                    <span style={{ fontSize: "9px", color: COLORS.textDim, marginLeft: "4px", fontFamily: FONTS.mono }}>
                      {Math.round(d.weight * 100)}%
                    </span>
                  </Typography>
                  <Typography sx={{ fontSize: "11px", fontWeight: 600, color: HEALTH.getColor(d.score), fontFamily: FONTS.mono }}>
                    {d.score}
                  </Typography>
                </FlexBetween>
                <HealthScoreBar score={d.score} showLabel={false} />
              </Box>
            ))}
          </Box>
        )}

        {/* Key metrics */}
        <Box display="flex" gap="1rem" flexWrap="wrap" mb="1rem">
          {[
            { label: "Urgency",      value: node.urgencyScore,       color: COLORS.amber  },
            { label: "Impact",       value: node.impactScore,        color: COLORS.purple },
            { label: "vs Benchmark", value: node.benchmarkDeviation > 0
                ? `+${node.benchmarkDeviation}` : node.benchmarkDeviation,
              color: (node.benchmarkDeviation ?? 0) >= 0 ? COLORS.teal : COLORS.red },
          ].map(({ label, value, color }) => (
            <Box key={label} sx={{
              flex: 1, minWidth: "80px",
              p: "0.65rem", borderRadius: "8px",
              border: `1px solid ${COLORS.glassBorder}`,
              backgroundColor: COLORS.glassSurface,
              textAlign: "center",
            }}>
              <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.sans, mb: "3px" }}>
                {label}
              </Typography>
              <Typography sx={{ fontSize: "18px", fontWeight: 700, color, fontFamily: FONTS.mono }}>
                {value ?? "—"}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Loss */}
        {(node.extrapolatedLoss ?? 0) > 0 && (
          <Box sx={{
            p: "0.75rem", borderRadius: "8px",
            border: `1px solid ${COLORS.redBorder}`,
            backgroundColor: COLORS.redDim, mb: "1rem",
          }}>
            <Typography sx={{ fontSize: "11px", color: COLORS.red, fontFamily: FONTS.mono, fontWeight: 600 }}>
              ₹{node.extrapolatedLoss.toLocaleString("en-IN")} extrapolated loss at risk
            </Typography>
          </Box>
        )}

        {/* Root cause */}
        {node.weaknessReasoning && (
          <Box>
            <Typography sx={{
              fontSize: "9px", fontWeight: 700, letterSpacing: "0.1em",
              color: COLORS.textDim, textTransform: "uppercase",
              fontFamily: FONTS.sans, mb: "4px",
            }}>
              Root cause
            </Typography>
            <Box sx={{
              p: "0.6rem 0.75rem", borderRadius: "6px",
              border: `1px solid ${COLORS.redBorder}`, backgroundColor: COLORS.redDim,
            }}>
              <Typography sx={{ fontSize: "12px", color: COLORS.textSecondary, lineHeight: 1.6 }}>
                {node.weaknessReasoning}
              </Typography>
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: "1.5rem", pb: "1.2rem", gap: "0.5rem" }}>
        <Button onClick={onClose}
          sx={{ color: COLORS.textSecondary, textTransform: "none", fontSize: "12px" }}>
          Close
        </Button>
        {node.isCorruptFlag && (
          <Button
            onClick={() => {
              onClose();
              navigate("/audits", { state: { preselectedNode: node } });
            }}
            sx={{
              background: `linear-gradient(135deg, ${COLORS.red}, #cc3333)`,
              color: "#fff", fontWeight: 700, fontSize: "12px",
              textTransform: "none", fontFamily: FONTS.mono,
              borderRadius: "8px", px: "1.2rem",
              boxShadow: `0 0 16px ${COLORS.redGlow}`,
            }}
          >
            Initiate audit →
          </Button>
        )}
        <Button
          onClick={() => { onClose(); navigate("/nodes"); }}
          sx={{
            background: `linear-gradient(135deg, ${COLORS.teal}, #00b894)`,
            color: "#0B0D12", fontWeight: 700, fontSize: "12px",
            textTransform: "none", fontFamily: FONTS.mono,
            borderRadius: "8px", px: "1.2rem",
            boxShadow: `0 0 16px ${COLORS.tealGlow}`,
          }}
        >
          Go to Nodes →
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
const DiagnosticLedger = () => {
  const [search,       setSearch]       = useState("");
  const [filterFw,     setFilterFw]     = useState("all");
  const [filterCat,    setFilterCat]    = useState("all");
  const [selectedNode, setSelectedNode] = useState(null);

  const { data: nodes = [], isLoading, isError, refetch } = useGetAssessmentsQuery();

  // Client-side filtering + search
  const filtered = useMemo(() => {
    let result = nodes;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(n =>
        n.targetEntity?.toLowerCase().includes(q) ||
        n.category?.toLowerCase().includes(q) ||
        n.frameworkType?.toLowerCase().includes(q) ||
        n.location?.toLowerCase().includes(q)
      );
    }
    if (filterFw  !== "all") result = result.filter(n => n.frameworkType === filterFw);
    if (filterCat !== "all") result = result.filter(n => n.category === filterCat);
    return result;
  }, [nodes, search, filterFw, filterCat]);

  const columns = [
    {
      field: "targetEntity", headerName: "Entity", flex: 1.3,
      renderCell: ({ value, row }) => (
        <Box>
          <Typography sx={{ fontWeight: 500, fontSize: "12px", color: "#fff" }}>
            {value}
          </Typography>
          <Typography sx={{ fontSize: "9px", color: COLORS.textDim }}>
            {row.category} · {row.location || "—"}
          </Typography>
        </Box>
      ),
    },
    {
      field: "frameworkType", headerName: "Framework", flex: 0.85,
      renderCell: ({ value }) => {
        const color = FRAMEWORK_COLORS[value] || COLORS.teal;
        return (
          <Box sx={{
            px: "8px", py: "3px", borderRadius: "5px",
            backgroundColor: `${color}10`,
            border: `1px solid ${color}33`,
          }}>
            <Typography sx={{ fontSize: "9px", fontWeight: 700, color, fontFamily: FONTS.mono, letterSpacing: "0.06em" }}>
              {value}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "healthScore", headerName: "Health", flex: 1.1,
      renderCell: ({ value }) => (
        <Box sx={{ width: "88%", pt: "14px" }}>
          <HealthScoreBar score={value} />
        </Box>
      ),
    },
    {
      field: "isCorruptFlag", headerName: "Status", flex: 0.85,
      renderCell: ({ value }) => <CorruptionChip isCorrupt={value} />,
    },
    {
      field: "extrapolatedLoss", headerName: "Loss at Risk", flex: 0.95,
      renderCell: ({ value }) => (
        <Typography sx={{
          fontSize: "12px", fontFamily: FONTS.mono, fontWeight: 600,
          color: value > 0 ? COLORS.red : COLORS.textDim,
          textShadow: value > 0 ? `0 0 6px ${COLORS.redGlow}` : "none",
        }}>
          {value > 0 ? `₹${value.toLocaleString("en-IN")}` : "—"}
        </Typography>
      ),
    },
    {
      field: "benchmarkDeviation", headerName: "vs Sector", flex: 0.8,
      renderCell: ({ value }) => {
        if (!value && value !== 0) return <Typography sx={{ fontSize: "11px", color: COLORS.textDim, fontFamily: FONTS.mono }}>—</Typography>;
        const color = value >= 0 ? COLORS.teal : COLORS.red;
        return (
          <Typography sx={{ fontSize: "12px", fontWeight: 600, color, fontFamily: FONTS.mono }}>
            {value > 0 ? "+" : ""}{value}
          </Typography>
        );
      },
    },
    {
      field: "urgencyScore", headerName: "Urgency", flex: 0.7,
      renderCell: ({ value }) => (
        <Typography sx={{
          fontSize: "13px", fontWeight: 700, fontFamily: FONTS.mono,
          color: value >= 70 ? COLORS.red : value >= 40 ? COLORS.amber : COLORS.teal,
        }}>
          {value ?? "—"}
        </Typography>
      ),
    },
  ];

  if (isLoading) return <PageLoader />;
  if (isError)   return <ErrorState message="Failed to load assessment data." onRetry={refetch} />;

  return (
    <Box m="1.5rem 2rem">
      <FlexBetween mb="1.5rem">
        <Header
          title="DIAGNOSTIC LEDGER"
          subtitle={`${nodes.length} entities · ${filtered.length} shown`}
        />
      </FlexBetween>

      {/* Search + filter row */}
      <Box display="flex" gap="0.75rem" mb="1.25rem" flexWrap="wrap" alignItems="center">
        {/* Search */}
        <TextField
          size="small"
          placeholder="Search entities, frameworks, locations…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 16, color: COLORS.textDim }} />
              </InputAdornment>
            ),
          }}
          sx={{
            minWidth: "260px",
            "& input": { fontSize: "12px", color: "#fff" },
          }}
        />

        {/* Framework filter */}
        <Box display="flex" gap="5px">
          {["all", ...FRAMEWORK_OPTIONS].map(fw => {
            const active = filterFw === fw;
            const color  = fw === "all" ? COLORS.teal : (FRAMEWORK_COLORS[fw] || COLORS.teal);
            return (
              <Box key={fw} onClick={() => setFilterFw(fw)} sx={{
                px: "10px", py: "4px", borderRadius: "6px", cursor: "pointer",
                border: `1px solid ${active ? color + "55" : COLORS.glassBorder}`,
                backgroundColor: active ? `${color}10` : COLORS.glassSurface,
                transition: "all 0.15s",
              }}>
                <Typography sx={{
                  fontSize: "10px",
                  color: active ? color : COLORS.textSecondary,
                  fontWeight: active ? 600 : 400,
                  fontFamily: fw === "all" ? FONTS.sans : FONTS.mono,
                  letterSpacing: fw === "all" ? "0" : "0.04em",
                }}>
                  {fw === "all" ? "All" : fw}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* DataGrid */}
      <Box sx={{
        borderRadius: "12px",
        border: `1px solid ${COLORS.glassBorder}`,
        overflow: "hidden",
        "& .corrupt-row": {
          backgroundColor: "rgba(255,68,68,0.025) !important",
        },
        "& .corrupt-row:hover": {
          backgroundColor: "rgba(255,68,68,0.05) !important",
        },
      }}>
        <DataGrid
          rows={filtered}
          columns={columns}
          getRowId={row => row._id}
          autoHeight
          pageSize={15}
          rowsPerPageOptions={[10, 15, 25, 50]}
          disableSelectionOnClick
          onRowClick={({ row }) => setSelectedNode(row)}
          getRowClassName={({ row }) => row.isCorruptFlag ? "corrupt-row" : ""}
          sx={{
            border: "none",
            cursor: "pointer",
            "& .MuiDataGrid-virtualScroller": { minHeight: "200px" },
          }}
        />
      </Box>

      {/* Summary chips */}
      <Box display="flex" gap="0.75rem" mt="0.75rem" flexWrap="wrap">
        {[
          { label: `${nodes.filter(n => n.isCorruptFlag).length} corrupt`,      color: COLORS.red    },
          { label: `${nodes.filter(n => n.healthScore >= 70).length} nominal`,   color: COLORS.teal   },
          { label: `${nodes.filter(n => n.extrapolatedLoss > 0).length} at risk`,color: COLORS.amber  },
        ].map(({ label, color }) => (
          <Box key={label} sx={{
            px: "10px", py: "3px", borderRadius: "5px",
            border: `1px solid ${color}22`, backgroundColor: `${color}07`,
          }}>
            <Typography sx={{ fontSize: "10px", color, fontFamily: FONTS.mono, fontWeight: 600 }}>
              {label}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* Drill-down modal */}
      <DrillDownModal
        node={selectedNode}
        open={!!selectedNode}
        onClose={() => setSelectedNode(null)}
      />
    </Box>
  );
};

export default DiagnosticLedger;
import React, { useState, useMemo } from "react";
import { Box, Grid, Typography, CircularProgress } from "@mui/material";
import { motion } from "framer-motion";
import { useGetAssessmentsQuery } from "state/api";
import Header      from "components/Header";
import FlexBetween from "components/FlexBetween";
import { COLORS, FONTS, HEALTH, MOTION } from "theme/constants";
import { ReactComponent as IndiaMap } from "../../../assets/maps/India_map.svg";
import { useRef, useEffect } from "react";

// viewBox 0 0 600 560 — portrait, India fills it properly

// India boundary — simplified from real GeoJSON, normalized to 600x560
const INDIA_MAIN = `M 285 22 L 305 18 L 328 22 L 352 30 L 375 25 L 398 32
  L 415 45 L 425 58 L 432 72 L 428 88 L 420 98
  L 435 108 L 448 118 L 455 132 L 450 148
  L 462 158 L 470 172 L 465 188 L 455 198
  L 468 212 L 475 228 L 478 245 L 472 262
  L 480 278 L 482 295 L 478 312 L 470 328
  L 462 345 L 450 362 L 438 378 L 422 395
  L 408 412 L 392 428 L 378 442 L 362 455
  L 348 465 L 335 475 L 322 482 L 310 488
  L 298 482 L 285 472 L 272 460 L 258 445
  L 245 428 L 232 410 L 220 392 L 210 372
  L 202 352 L 196 332 L 192 312 L 188 292
  L 185 272 L 182 252 L 180 232 L 178 212
  L 175 192 L 172 172 L 168 152 L 165 132
  L 162 112 L 158 92 L 155 72 L 152 55
  L 160 42 L 172 35 L 188 28 L 205 22
  L 222 18 L 242 15 L 262 18 L 278 20 Z`;

const GUJARAT_PEN = `M 168 152 L 155 162 L 148 178 L 142 195
  L 148 210 L 158 222 L 170 228 L 178 212 L 175 192 L 172 172 Z`;

const SRI_LANKA = `M 318 510 L 328 505 L 336 515 L 335 530 L 325 538 L 315 530 L 312 518 Z`;

// Neighbour outlines
const PAKISTAN = `M 148 55 L 135 48 L 118 52 L 105 65 L 98 85
  L 102 108 L 112 128 L 125 142 L 138 148
  L 148 138 L 155 122 L 158 105 L 158 88 L 155 72 L 152 55 Z`;

const NEPAL = `M 278 20 L 285 12 L 308 8 L 332 10
  L 355 14 L 372 20 L 375 25 L 352 30 L 328 22 L 305 18 L 285 22 Z`;

const BHUTAN = `M 375 25 L 385 18 L 402 20 L 408 28 L 405 35 L 395 38 L 382 35 L 375 28 Z`;

const BANGLADESH = `M 415 148 L 428 142 L 440 148 L 445 162
  L 442 178 L 432 185 L 420 180 L 412 168 L 410 155 Z`;

// Location coordinates calibrated to this viewBox
const LOC = {
  Maharashtra: { x: 245, y: 295 }, Karnataka:   { x: 252, y: 355 },
  "Tamil Nadu":{ x: 278, y: 415 }, Delhi:       { x: 278, y: 138 },
  "West Bengal":{ x: 398, y: 205 },Gujarat:     { x: 178, y: 215 },
  Rajasthan:   { x: 212, y: 162 }, "Uttar Pradesh":{ x: 312, y: 155 },
  "Madhya Pradesh":{ x: 268, y: 225 }, Punjab:  { x: 252, y: 105 },
  Haryana:     { x: 262, y: 122 }, Telangana:   { x: 292, y: 335 },
  "Andhra Pradesh":{ x: 308, y: 368 }, Kerala:  { x: 248, y: 435 },
  Odisha:      { x: 358, y: 262 }, Bihar:       { x: 358, y: 198 },
  Goa:         { x: 228, y: 342 }, Assam:       { x: 438, y: 178 },
  Chhattisgarh:{ x: 322, y: 268 }, Jharkhand:  { x: 368, y: 232 },
  Uttarakhand: { x: 288, y: 112 }, "Himachal Pradesh":{ x: 268, y: 88 },
  Manipur:     { x: 458, y: 215 }, Meghalaya:   { x: 435, y: 198 },
  Mumbai:      { x: 225, y: 308 }, Bangalore:   { x: 262, y: 375 },
  Hyderabad:   { x: 288, y: 335 }, Chennai:     { x: 298, y: 402 },
  Kolkata:     { x: 395, y: 218 }, Pune:        { x: 238, y: 308 },
  Ahmedabad:   { x: 192, y: 228 }, Jaipur:      { x: 228, y: 165 },
  Lucknow:     { x: 315, y: 158 }, Bhopal:      { x: 272, y: 232 },
  Surat:       { x: 202, y: 258 }, Indore:      { x: 252, y: 242 },
  Chandigarh:  { x: 258, y: 108 }, Kochi:       { x: 245, y: 452 },
  Vizag:       { x: 345, y: 322 },
};

const getCoords = (loc) => loc ? (LOC[loc.trim()] || null) : null;

const Geography = () => {
  const { data: nodes = [], isLoading } = useGetAssessmentsQuery();
  const [tooltip, setTooltip] = useState(null);
  const svgRef = useRef(null);
  const [mappedCoords, setMappedCoords] = useState({});

  const locationGroups = useMemo(() => {
    const map = {};
    nodes.forEach(node => {
      const loc = node.location?.trim();
      if (!loc) return;
      const coords = getCoords(loc);
      if (!coords) return;
      if (!map[loc]) map[loc] = { nodes: [], coords };
      map[loc].nodes.push(node);
    });
    return Object.entries(map).map(([location, { nodes: ns, coords }]) => ({
      location, coords,
      avgHealth:  Math.round(ns.reduce((s, n) => s + n.healthScore, 0) / ns.length),
      hasCorrupt: ns.some(n => n.isCorruptFlag),
      totalLoss:  ns.reduce((s, n) => s + (n.extrapolatedLoss || 0), 0),
      count:      ns.length,
    }));
  }, [nodes]);

  useEffect(() => {
    if (!svgRef.current || locationGroups.length === 0) return;
    try {
      const svgEl = svgRef.current;
      // SVG imported via SVGR renders an <svg> as the root; its viewBox is 0 0 1000 1000
      const viewBox = svgEl.viewBox && svgEl.viewBox.baseVal ? svgEl.viewBox.baseVal : { width: 1000, height: 1000 };
      const scaleX = 600 / viewBox.width;
      const scaleY = 560 / viewBox.height;

      const next = {};
      locationGroups.forEach(lg => {
        const name = lg.location;
        // match by name attribute or id fallback
        let path = svgEl.querySelector(`[name="${name}"]`) || svgEl.querySelector(`#${name.replace(/\s+/g, '')}`) || svgEl.querySelector(`[id^="IN"][name*="${name.split(' ')[0]}"]`);
        if (!path) {
          // try lowercase contains
          path = Array.from(svgEl.querySelectorAll('path')).find(p => (p.getAttribute('name') || '').toLowerCase().includes(name.toLowerCase().split(' ')[0]));
        }
        if (path && typeof path.getBBox === 'function') {
          const bb = path.getBBox();
          const cx = bb.x + bb.width / 2;
          const cy = bb.y + bb.height / 2;
          next[name] = { x: cx * scaleX, y: cy * scaleY };
        }
      });
      setMappedCoords(next);
    } catch (e) {
      // ignore
    }
  }, [svgRef.current, locationGroups]);

  const unmapped  = nodes.filter(n => n.location && !getCoords(n.location));
  const avgAll    = locationGroups.length
    ? Math.round(locationGroups.reduce((s, l) => s + l.avgHealth, 0) / locationGroups.length) : 0;
  const critCount = locationGroups.filter(l => l.avgHealth < 40).length;

  return (
    <Box m="1.5rem 2rem">
      <Header title="GEOGRAPHY" subtitle="Entity health intensity across India" />

      <Box display="flex" gap="0.75rem" mt="1rem" mb="1.5rem" flexWrap="wrap">
        {[
          { label: "Locations mapped",  value: locationGroups.length, color: COLORS.teal },
          { label: "Avg health",         value: avgAll,               color: HEALTH.getColor(avgAll) },
          { label: "Critical locations", value: critCount,            color: COLORS.red  },
        ].map(({ label, value, color }, i) => (
          <motion.div key={label} initial={MOTION.fadeUp.initial} animate={MOTION.fadeUp.animate} transition={MOTION.stagger(i)}>
            <Box sx={{ px: "1.2rem", py: "0.65rem", borderRadius: "8px", border: `1px solid ${color}22`, backgroundColor: `${color}07`, minWidth: "140px" }}>
              <Typography sx={{ fontSize: "9px", color: COLORS.textDim, fontFamily: FONTS.mono, letterSpacing: "0.1em", textTransform: "uppercase", mb: "3px" }}>{label}</Typography>
              <Typography sx={{ fontSize: "22px", fontWeight: 700, color, fontFamily: FONTS.mono, textShadow: `0 0 12px ${color}55` }}>{value}</Typography>
            </Box>
          </motion.div>
        ))}
      </Box>

      {isLoading ? (
        <Box display="flex" justifyContent="center" mt="4rem"><CircularProgress sx={{ color: COLORS.teal }} /></Box>
      ) : (
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <Box sx={{ borderRadius: "12px", border: `1px solid ${COLORS.glassBorder}`, backgroundColor: COLORS.bgCardAlt, backdropFilter: "blur(10px)", p: "1.4rem", position: "relative" }}>
              <Typography sx={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.12em", color: COLORS.textDim, fontFamily: FONTS.mono, textTransform: "uppercase", mb: "0.75rem" }}>
                Health intensity map — India
              </Typography>

              <Box sx={{ position: "relative" }}>
                <Box sx={{ position: 'relative', width: '100%' }}>
                  <svg viewBox="0 0 600 560" width="100%" style={{ display: "block", borderRadius: "6px" }}>
                  <rect width="600" height="560" fill="rgba(0,255,209,0.008)" rx="6" />

                  {/* Grid lines */}
                  <g opacity="0.4">
                    {[8,15,20,25,30,35].map(lat => {
                      const y = 480 - ((lat-8)/(35-8))*(480-55);
                      return <g key={lat}><line x1="80" y1={y} x2="520" y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" strokeDasharray="2 8"/><text x="68" y={y+3} fill="rgba(255,255,255,0.15)" fontSize="7" fontFamily="JetBrains Mono,monospace" textAnchor="end">{lat}°</text></g>;
                    })}
                    {[68,75,80,85,90,97].map(lng => {
                      const x = 148 + ((lng-68)/(97-68))*(462-148);
                      return <g key={lng}><line x1={x} y1="30" x2={x} y2="510" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" strokeDasharray="2 8"/><text x={x} y="525" fill="rgba(255,255,255,0.15)" fontSize="7" fontFamily="JetBrains Mono,monospace" textAnchor="middle">{lng}°E</text></g>;
                    })}
                  </g>

                  {/* Neighbours */}
                  <g opacity="0.35">
                    {[PAKISTAN, NEPAL, BHUTAN, BANGLADESH].map((d, i) => (
                      <path key={i} d={d} fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.07)" strokeWidth="0.8"/>
                    ))}
                  </g>

                  {/* Use the detailed SVG map for accurate India boundaries (inline) */}
                  <g>
                    <IndiaMap ref={svgRef} width={600} height={560} preserveAspectRatio="none" />
                  </g>

                  {/* Entity dots */}
                  {locationGroups.map(loc => {
                    const color = HEALTH.getColor(loc.avgHealth);
                    const dynamic = mappedCoords[loc.location];
                    const { x, y } = dynamic || loc.coords;
                    return (
                      <g key={loc.location}>
                        {loc.hasCorrupt && (
                          <circle cx={x} cy={y} r="12" fill="none" stroke={COLORS.red} strokeWidth="1" opacity="0.2">
                            <animate attributeName="r" from="8" to="24" dur="2s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" from="0.5" to="0" dur="2s" repeatCount="indefinite"/>
                          </circle>
                        )}
                        <circle cx={x} cy={y} r="11" fill={`${color}08`} stroke={`${color}28`} strokeWidth="1"/>
                        <circle cx={x} cy={y} r="7" fill={`${color}1c`} stroke={color} strokeWidth="1.8"
                          style={{ cursor: "pointer", filter: `drop-shadow(0 0 7px ${color}cc)` }}
                          onMouseEnter={e => setTooltip({ loc, clientX: e.clientX, clientY: e.clientY })}
                          onMouseLeave={() => setTooltip(null)}/>
                        <circle cx={x} cy={y} r="2.5" fill={color} style={{ pointerEvents: "none" }}/>
                        <text x={x} y={y+3.5} fill="#0B0D12" fontSize="5.5" fontFamily="JetBrains Mono,monospace" fontWeight="700" textAnchor="middle" style={{ pointerEvents: "none" }}>{loc.avgHealth}</text>
                        <text x={x+12} y={y-10} fill={color} fontSize="8.5" fontFamily="JetBrains Mono,monospace" fontWeight="600" style={{ pointerEvents: "none", filter: `drop-shadow(0 0 4px ${color})` }}>
                          {loc.location.length > 11 ? loc.location.slice(0,11)+"\\u2026" : loc.location}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                  </Box>

                  {tooltip && (
                  <Box sx={{ position: "fixed", top: Math.min(tooltip.clientY-130, window.innerHeight-170), left: Math.min(tooltip.clientX+16, window.innerWidth-210), backgroundColor: COLORS.bgOverlay, border: `1px solid ${HEALTH.getColor(tooltip.loc.avgHealth)}44`, borderRadius: "8px", p: "0.75rem 1rem", backdropFilter: "blur(14px)", pointerEvents: "none", zIndex: 9999, minWidth: "170px" }}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#fff", mb: "5px" }}>{tooltip.loc.location}</Typography>
                    {[
                      { label: "Avg health", value: tooltip.loc.avgHealth, color: HEALTH.getColor(tooltip.loc.avgHealth) },
                      { label: "Entities",   value: tooltip.loc.count,     color: COLORS.teal },
                      ...(tooltip.loc.totalLoss > 0 ? [{ label: "Loss at risk", value: `\\u20b9${tooltip.loc.totalLoss.toLocaleString("en-IN")}`, color: COLORS.red }] : []),
                    ].map(({ label, value, color }) => (
                      <FlexBetween key={label} gap="1.2rem">
                        <Typography sx={{ fontSize: "10px", color: COLORS.textSecondary }}>{label}</Typography>
                        <Typography sx={{ fontSize: "11px", fontWeight: 600, color, fontFamily: FONTS.mono }}>{value}</Typography>
                      </FlexBetween>
                    ))}
                  </Box>
                )}
              </Box>

              <Box display="flex" gap="1.5rem" mt="0.75rem" flexWrap="wrap">
                {[{ label:"Nominal (70+)", color:COLORS.teal },{ label:"Watch (40–70)", color:COLORS.amber },{ label:"Critical (<40)", color:COLORS.red }].map(({ label, color }) => (
                  <Box key={label} display="flex" alignItems="center" gap="6px">
                    <Box sx={{ width:7, height:7, borderRadius:"50%", backgroundColor:color, boxShadow:`0 0 4px ${color}` }}/>
                    <Typography sx={{ fontSize:"10px", color:COLORS.textSecondary, fontFamily:FONTS.mono }}>{label}</Typography>
                  </Box>
                ))}
              </Box>
              {unmapped.length > 0 && (
                <Typography sx={{ fontSize:"10px", color:COLORS.textDim, mt:"0.5rem", fontFamily:FONTS.mono }}>
                  {unmapped.length} {unmapped.length>1?"entities":"entity"} not shown — use an Indian state or city name.
                </Typography>
              )}
            </Box>
          </Grid>

          <Grid item xs={12} md={4}>
            <Box sx={{ borderRadius:"12px", border:`1px solid ${COLORS.glassBorder}`, backgroundColor:COLORS.bgCardAlt, backdropFilter:"blur(10px)", p:"1.4rem", height:"100%", overflowY:"auto" }}>
              <Typography sx={{ fontSize:"11px", fontWeight:700, letterSpacing:"0.12em", color:COLORS.textDim, fontFamily:FONTS.mono, textTransform:"uppercase", mb:"1rem" }}>Location index</Typography>
              {locationGroups.length === 0 ? (
                <Box>
                  <Typography sx={{ fontSize:"12px", color:COLORS.textSecondary, mb:"0.5rem", lineHeight:1.6 }}>No location data yet.</Typography>
                  <Typography sx={{ fontSize:"11px", color:COLORS.textDim, fontFamily:FONTS.mono, lineHeight:1.7 }}>Add a location when creating an assessment — e.g. "Maharashtra", "Delhi".</Typography>
                </Box>
              ) : (
                [...locationGroups].sort((a,b) => a.avgHealth - b.avgHealth).map((loc,i) => {
                  const color = HEALTH.getColor(loc.avgHealth);
                  return (
                    <motion.div key={loc.location} initial={MOTION.fadeUp.initial} animate={MOTION.fadeUp.animate} transition={MOTION.stagger(i)}>
                      <FlexBetween sx={{ py:"0.65rem", borderBottom:`1px solid ${COLORS.glassBorder}`, "&:last-child":{ borderBottom:"none" } }}>
                        <Box display="flex" alignItems="center" gap="8px">
                          <Box sx={{ width:7, height:7, borderRadius:"50%", backgroundColor:color, boxShadow:`0 0 4px ${color}`, flexShrink:0, animation:loc.hasCorrupt?"lp 1.5s infinite":"none", "@keyframes lp":{"0%,100%":{opacity:1},"50%":{opacity:0.3}} }}/>
                          <Box>
                            <Typography sx={{ fontSize:"12px", color:"#fff", fontWeight:500 }}>{loc.location}</Typography>
                            {loc.hasCorrupt && <Typography sx={{ fontSize:"9px", color:COLORS.red, fontFamily:FONTS.mono, letterSpacing:"0.06em" }}>CORRUPT</Typography>}
                            <Typography sx={{ fontSize:"9px", color:COLORS.textDim }}>{loc.count} {loc.count>1?"entities":"entity"}</Typography>
                          </Box>
                        </Box>
                        <Typography sx={{ fontSize:"16px", fontWeight:700, color, fontFamily:FONTS.mono, textShadow:`0 0 8px ${color}55` }}>{loc.avgHealth}</Typography>
                      </FlexBetween>
                    </motion.div>
                  );
                })
              )}
            </Box>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default Geography;
// client/src/components/ValidatedTextField.jsx
// Drop-in replacement for MUI TextField with inline validation error display.
// Works with useFormValidation hook.
//
// Usage:
//   <ValidatedTextField
//     label="Entity name"
//     value={form.targetEntity}
//     onChange={e => { setForm(...); clearError("targetEntity"); }}
//     error={errors.targetEntity}
//     required
//   />

import React from "react";
import { Box, TextField, Typography } from "@mui/material";
import { COLORS, FONTS } from "theme/constants";

const ValidatedTextField = ({
  error,
  helperText,
  sx,
  ...props
}) => {
  const hasError = Boolean(error);

  return (
    <Box sx={sx}>
      <TextField
        {...props}
        error={hasError}
        helperText={undefined}  // We render our own
        sx={{
          width: "100%",
          "& .MuiOutlinedInput-root.Mui-error .MuiOutlinedInput-notchedOutline": {
            borderColor: `${COLORS.red} !important`,
            boxShadow:   `0 0 0 3px ${COLORS.redDim} !important`,
          },
          "& .MuiInputLabel-root.Mui-error": {
            color: `${COLORS.red} !important`,
          },
        }}
      />
      {/* Error or helper text */}
      {(hasError || helperText) && (
        <Typography sx={{
          fontFamily:  FONTS.sans,
          fontSize:    "11px",
          mt:          "4px",
          ml:          "2px",
          color:       hasError ? COLORS.red : COLORS.textDim,
          lineHeight:  1.4,
          transition:  "color 0.18s",
        }}>
          {hasError ? error : helperText}
        </Typography>
      )}
    </Box>
  );
};

export default ValidatedTextField;
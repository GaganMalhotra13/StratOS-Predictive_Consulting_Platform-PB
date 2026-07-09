import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  mode:   "dark",
  token:  localStorage.getItem("stratos_token") || null,
  user:   JSON.parse(localStorage.getItem("stratos_user") || "null"),
  orgId:  localStorage.getItem("stratos_orgId") || null,
};

export const globalSlice = createSlice({
  name: "global",
  initialState,
  reducers: {
    setMode: (state) => {
      state.mode = state.mode === "light" ? "dark" : "light";
    },
    setCredentials: (state, action) => {
      const { token, user } = action.payload;
      state.token = token;
      state.user  = user;
      state.orgId = user?.orgId || null;
      localStorage.setItem("stratos_token",  token);
      localStorage.setItem("stratos_user",   JSON.stringify(user));
      localStorage.setItem("stratos_orgId",  user?.orgId || "");
    },
    clearCredentials: (state) => {
      state.token = null;
      state.user  = null;
      state.orgId = null;
      localStorage.removeItem("stratos_token");
      localStorage.removeItem("stratos_user");
      localStorage.removeItem("stratos_orgId");
    },
  },
});

export const { setMode, setCredentials, clearCredentials } = globalSlice.actions;
export default globalSlice.reducer;
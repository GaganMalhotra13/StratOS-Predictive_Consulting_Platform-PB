import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import globalReducer from "state/globalSlice";
import { api } from "state/api";
import { setupListeners } from "@reduxjs/toolkit/query";
import { Toaster } from "react-hot-toast";


const store = configureStore({
  reducer: {
    global: globalReducer,
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefault) =>
    getDefault().concat(api.middleware),
});

setupListeners(store.dispatch);

const root = ReactDOM.createRoot(document.getElementById("root"));
// INSIDE the render, wrap with Toaster:
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: {
            background:  "#13131a",
            color:       "#e8e8e8",
            border:      "1px solid rgba(255,255,255,0.08)",
            borderRadius: "10px",
            fontSize:    "12px",
            fontFamily:  "'Inter', sans-serif",
            backdropFilter: "blur(10px)",
          },
          success: {
            iconTheme: {
              primary:    "#00FFD1",
              secondary:  "#0F1117",
            },
            style: {
              border: "1px solid rgba(0,255,209,0.2)",
            },
          },
          error: {
            iconTheme: {
              primary:    "#FF4444",
              secondary:  "#0F1117",
            },
            style: {
              border: "1px solid rgba(255,68,68,0.2)",
            },
          },
        }}
      />
    </Provider>
  </React.StrictMode>
);
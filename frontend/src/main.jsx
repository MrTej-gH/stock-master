// frontend/src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Get root DOM node
const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("❌ Root element #root not found in index.html");
}

// Create React root
ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import CursorParticles from "./CursorParticles.jsx";
import "./style.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CursorParticles />
    <App />
  </StrictMode>,
);
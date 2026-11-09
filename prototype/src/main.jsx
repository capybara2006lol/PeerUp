import { migrateLegacyRoute } from './router.js';
import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";
import "./sidebar.css";
import "./books.css";
import "./knowledge.css";
import "./home.css";
import "./auth.css";
import "./admin.css";
import "./topnav.css";
import "./mobile-redesign.css";
import "./site-footer.css";

migrateLegacyRoute();
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

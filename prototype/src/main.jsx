import { migrateLegacyRoute, routeNow } from './router.js';
import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { statisticsBook } from "./api.js";
import { savedToken } from "./authStorage.js";
import { App } from "./App.jsx";
import "./styles.css";
import "./books.css";
import "./knowledge.css";
import "./home.css";
import { getLanguage, loadTranslations } from "./i18n.js";
import "./topnav.css";
import "./mobile-redesign.css";
import "./site-footer.css";
import "./sidebar.css";
import "./logo.css";
import "./dark-theme.css";
import "./mobile-navigation.css";

migrateLegacyRoute();
function render() {
  const root = document.getElementById("root");
  if (root.dataset.prerenderRoute === routeNow() && getLanguage() === "ru" && !savedToken()) {
    hydrateRoot(root, <App publicBooks={[statisticsBook]} />);
    return;
  }
  createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

if (getLanguage() === "ru") render();
else loadTranslations().then(render, render);

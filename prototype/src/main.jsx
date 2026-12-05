import { migrateLegacyRoute, routeNow } from './router.js';
import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { builtInBooks } from "./api.js";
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
import "./reveal.css";
import "./assistant.css";

migrateLegacyRoute();
function render() {
  const root = document.getElementById("root");
  const restoredCatalog = routeNow() === '/topics' && (history.state?.topicQuery ||
    (history.state?.topicOpenId !== undefined && history.state.topicOpenId !== 1));
  if (!restoredCatalog && root.dataset.prerenderRoute === routeNow() && getLanguage() === "ru" && !savedToken()) {
    hydrateRoot(root, <App publicBooks={builtInBooks} />);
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

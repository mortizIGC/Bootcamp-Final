import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App";
import { LogbookProvider } from "./context/LogbookContext";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "material-symbols/outlined.css";
import "./styles.css";

// HashRouter keeps the routes working on any static host (URLs look like /#/review)
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HashRouter>
      <LogbookProvider>
        <App />
      </LogbookProvider>
    </HashRouter>
  </React.StrictMode>
);

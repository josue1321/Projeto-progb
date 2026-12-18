import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/base.css";
import "./styles/header.css";
import "./styles/components.css";
import "./styles/features.css";
import "./styles/auth.css";
import "./styles/responsive.css";

createRoot(document.getElementById("root")!).render(<App />);

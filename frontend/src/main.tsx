import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";
import { XcTopAverage } from "./pages/TopFiveAverage.tsx";
import { Athlete } from "./pages/Athlete.tsx";
import { HeadToHead } from "./pages/HeadToHead.tsx";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/fastestAvg" element={<XcTopAverage />} />
      <Route path="/headToHead" element={<HeadToHead />} />
      <Route path="/:athleteId" element={<Athlete />} />
    </Routes>
  </BrowserRouter>,
);

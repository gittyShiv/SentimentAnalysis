import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import FetchForm from "./pages/FetchForm";
import SentimentResults from "./pages/SentimentResults";
import RiskResults from "./pages/RiskResults";
import GeoResults from "./pages/GeoResults";
import Header from "./components/Header";
import Footer from "./components/Footer";

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <main className="app-container">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/fetch" element={<FetchForm />} />
          <Route path="/sentiment" element={<SentimentResults />} />
          <Route path="/risk" element={<RiskResults />} />
          <Route path="/geo" element={<GeoResults />} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
}
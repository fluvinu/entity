import { Routes, Route } from "react-router";
import BuilderPage from "./pages/BuilderPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<BuilderPage />} />
    </Routes>
  );
}

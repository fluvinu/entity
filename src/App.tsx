import { Routes, Route } from "react-router";
import PageRenderer from "./pages/PageRenderer";
import EntityEditor from "./pages/EntityEditor";
import EntityDetail from "./pages/EntityDetail";

export default function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Routes>
        <Route path="/entities/new" element={<div className="p-6"><EntityEditor /></div>} />
        <Route path="/entities/:id" element={<div className="p-6"><EntityDetail /></div>} />
        <Route path="/entities/:id/edit" element={<div className="p-6"><EntityEditor /></div>} />

        {/* Everything else goes to the dynamic page renderer */}
        <Route path="*" element={<PageRenderer />} />
      </Routes>
    </div>
  );
}

import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import MovieDetail from "./pages/MovieDetail";

export default function App() {
  return (
    <BrowserRouter>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movie/:id" element={<MovieDetail />} />
          <Route
            path="*"
            element={
              <h1 className="text-white text-center mt-15 text-4xl">
                404 Not Found
              </h1>
            }
          />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.js';
import Create from './pages/Create.js';
import Results from './pages/Results.js';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/" className="text-xl font-bold text-white">
            ClearBox
          </Link>
          <span className="text-sm text-gray-400">Transparent AI Judging</span>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<Create />} />
          <Route path="/competition/:id" element={<Results />} />
        </Routes>
      </main>
    </div>
  );
}

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import AdminGate from './components/AdminGate.jsx';
import StudentPanel from './panels/StudentPanel.jsx';
import ParentPanel from './panels/ParentPanel.jsx';
import Landing from './pages/Landing.jsx';

export default function App() {
  return (
    <Router>
      <div className="app-page px-4 sm:px-6 flex justify-center items-start pt-8 sm:pt-12 pb-12">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/admin" element={<AdminGate />} />
          <Route path="/student" element={<StudentPanel />} />
          <Route path="/parent" element={<ParentPanel />} />
        </Routes>
      </div>
    </Router>
  );
}

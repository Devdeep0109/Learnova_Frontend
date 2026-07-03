import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import TakeTest from './components/TakeTest';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/join/:token" element={<TakeTest />} />
        <Route path="/join/*" element={<TakeTest />} />
        <Route path="/test/:testId/attempt" element={<TakeTest />} />
      </Routes>
    </Router>
  );
}

export default App;

import { Navigate, Route, Routes } from "react-router-dom";
import Landing from "./pages/Landing";
import { Login, Register } from "./pages/AuthPages";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loader">Preparing your secure workspace…</div>;
  return user ? <Navigate to="/dashboard" replace/> : children;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<PublicOnly><Login/></PublicOnly>}/>
    <Route path="/register" element={<PublicOnly><Register/></PublicOnly>}/>
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/>
    <Route path="/documents" element={<ProtectedRoute><Dashboard activePage="documents"/></ProtectedRoute>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}

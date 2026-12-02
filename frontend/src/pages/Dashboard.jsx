import { useState } from "react";
import { ArrowUpRight, FilePlus2, Files, History, LayoutDashboard, LogOut, ShieldCheck, UserRound, FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Brand from "../components/Brand";
import Documents from "./Documents";

export default function Dashboard({ activePage = "overview" }) {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  async function signOut() { setBusy(true); try { await logout(); window.location.href = "/"; } finally { setBusy(false); } }
  return <div className="app-shell">
    <aside className="sidebar"><Brand/><div className="sidebar-label">WORKSPACE</div>
      <Link to="/dashboard" className={`side-item ${activePage === "overview" ? "side-active" : ""}`}><LayoutDashboard size={18}/> Overview</Link>
      <Link to="/documents" className={`side-item ${activePage === "documents" ? "side-active" : ""}`}><FolderOpen size={18}/> Documents</Link>
      <div className="side-item side-muted"><FilePlus2 size={18}/> New review <span className="coming-soon">NEXT</span></div>
      <div className="side-item side-muted"><History size={18}/> Review history</div>
      <div className="sidebar-bottom"><div className="side-item"><ShieldCheck size={17}/> Secure workspace</div><button className="side-item logout-button" onClick={signOut} disabled={busy}><LogOut size={17}/> {busy?"Signing out…":"Sign out"}</button></div>
    </aside>
    <main className="dashboard-main">
      <header className="dashboard-header"><div><span className="breadcrumb">Workspace / {activePage === "documents" ? "Documents" : "Overview"}</span><h1>{activePage === "documents" ? "Documents" : "Overview"}</h1></div><div className="user-chip"><span className="avatar"><UserRound size={17}/></span><div><strong>{user?.full_name}</strong><small>{user?.email}</small></div></div></header>
      {activePage === "documents" ? <Documents/> : <>
        <section className="welcome-card"><div><div className="eyebrow">YOUR ACADEMIC WORKSPACE</div><h2>Welcome, {user?.full_name?.split(" ")[0] || "Reviewer"}.</h2><p>Your workspace is ready. Upload proposals and institutional templates to prepare them for structured academic review.</p><Link className="button button-primary button-small dashboard-cta" to="/documents">Manage documents <ArrowUpRight size={15}/></Link></div><div className="welcome-art"><Files size={42}/></div></section>
        <div className="dashboard-section-heading"><div><h2>Review workspace</h2><p>Your academic assessment activity will appear here.</p></div></div>
        <div className="stat-grid"><article className="stat-card"><span className="stat-icon"><Files size={19}/></span><span className="stat-label">Documents</span><strong>—</strong><small>Manage uploaded files</small></article><article className="stat-card"><span className="stat-icon"><FilePlus2 size={19}/></span><span className="stat-label">In progress</span><strong>0</strong><small>Active assessments</small></article><article className="stat-card"><span className="stat-icon"><History size={19}/></span><span className="stat-label">Completed</span><strong>0</strong><small>Finalised feedback</small></article></div>
        <section className="empty-state"><div className="empty-icon"><FolderOpen size={25}/></div><h3>Start by adding your documents</h3><p>Upload a student proposal and its institutional reviewer template. ScholarReview will validate the files and prepare their text for rubric-based assessment.</p><Link to="/documents" className="button button-primary button-small dashboard-cta">Open document management <ArrowUpRight size={15}/></Link></section>
      </>}
      <footer className="dashboard-footer">ScholarReview <span>Secure academic review workspace</span></footer>
    </main>
  </div>;
}

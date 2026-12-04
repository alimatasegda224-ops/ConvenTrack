
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import {
  LayoutDashboard, Handshake, FileText, CalendarClock,
  ChartNoAxesCombined, Users, Settings, Bell, Search
} from "lucide-react";
import "./App.css";

const menu = [
  { label: "Tableau de bord", path: "/", icon: LayoutDashboard },
  { label: "Partenaires", path: "/partenaires", icon: Handshake },
  { label: "Conventions", path: "/conventions", icon: FileText },
  { label: "Documents", path: "/documents", icon: FileText },
  { label: "Échéances", path: "/echeances", icon: CalendarClock },
  { label: "Suivi", path: "/suivi", icon: ChartNoAxesCombined },
  { label: "Utilisateurs", path: "/utilisateurs", icon: Users },
];

function Dashboard() {
  return (
    <>
      <h1>Tableau de bord</h1>
      <p className="subtitle">Vue générale de vos conventions et partenariats.</p>

      <div className="stats">
        {[
          ["Partenaires", "24"],
          ["Conventions", "38"],
          ["En cours", "16"],
          ["À échéance", "05"],
        ].map(([label, value]) => (
          <div className="stat-card" key={label}>
            <p>{label}</p>
            <h2>{value}</h2>
          </div>
        ))}
      </div>

      <section className="panel">
        <h2>Bienvenue sur ConvenTrack</h2>
        <p>
          Votre plateforme de gestion et de suivi des conventions
          et des partenariats.
        </p>
      </section>
    </>
  );
}

function Placeholder({ title }: { title: string }) {
  return (
    <section>
      <h1>{title}</h1>
      <p className="subtitle">Ce module sera développé progressivement.</p>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <aside className="sidebar">
          <h2 className="logo">ConvenTrack</h2>
          <p className="brand-caption">Gestion des partenariats</p>

          <nav>
            {menu.map(({ label, path, icon: Icon }) => (
              <NavLink to={path} end={path === "/"} key={path}>
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="main">
          <header className="topbar">
            <div className="search">
              <Search size={18} />
              <span>Rechercher...</span>
            </div>
            <Bell />
          </header>

          <div className="content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/partenaires" element={<Placeholder title="Partenaires" />} />
              <Route path="/conventions" element={<Placeholder title="Conventions" />} />
              <Route path="/documents" element={<Placeholder title="Documents" />} />
              <Route path="/echeances" element={<Placeholder title="Échéances" />} />
              <Route path="/suivi" element={<Placeholder title="Suivi" />} />
              <Route path="/utilisateurs" element={<Placeholder title="Utilisateurs" />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;

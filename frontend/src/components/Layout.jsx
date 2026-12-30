import { useTheme } from "../context/ThemeContext";
import Icon from "./Icon";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/students", label: "Students", icon: "students" },
  { to: "/houses", label: "Houses", icon: "houses" },
  { to: "/events", label: "Events", icon: "events" },
  { to: "/event-participants", label: "Players", icon: "participants" },
  { to: "/results", label: "Results", icon: "results" },
  { to: "/leaderboard", label: "Leaderboard", icon: "leaderboard" },
  { to: "/users", label: "Users", icon: "users" },
  { to: "/admin", label: "Admin", icon: "admin" }
];

export default function Layout() {
  const { logout, admin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const closeMobileNav = () => setMobileNavOpen(false);

  const handleLogout = async () => {
    await logout();
    closeMobileNav();
    navigate("/login");
  };

  const runSearch = (e) => {
    e.preventDefault();
    closeMobileNav();
    navigate(`/student-profile?q=${encodeURIComponent(search)}`);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="icon-btn mobile-nav-toggle"
          onClick={() => setMobileNavOpen((open) => !open)}
          aria-label="Toggle navigation"
          aria-expanded={mobileNavOpen}
        >
          <Icon name="menu" />
        </button>

        <form className="top-search" role="search" onSubmit={runSearch}>
          <Icon name="search" />
          <input
            aria-label="Search student"
            placeholder="Search student (ID / name)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <div className="topbar-actions">
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} title="Light / dark theme">
            <Icon name="theme" />
          </button>
          <div className="admin-badge" title={admin?.email || "Admin"}>
            {(admin?.fullName || admin?.email || "A").charAt(0).toUpperCase()}
          </div>
        </div>
      </header>

      <div
        className={`sidebar-overlay${mobileNavOpen ? " active" : ""}`}
        onClick={closeMobileNav}
        aria-hidden="true"
      />

      <aside className={`sidebar${mobileNavOpen ? " mobile-open" : ""}`}>
        <div className="sidebar-mobile-head">
          <button type="button" className="mobile-nav-close" onClick={closeMobileNav}>Close</button>
        </div>

        <div className="sidebar-brand">
          <img src="/assets/logo.png.jpg" alt="Vavuniya Vipulanantha College logo" />
          <div>
            <strong>Vavuniya Vipulanantha College</strong>
            <span>Sports Meet Manager</span>
          </div>
        </div>

        <nav>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              onClick={closeMobileNav}
              className={({ isActive }) => `sidebar-item${isActive ? " active" : ""}`}
            >
              <Icon name={link.icon} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="btn danger" onClick={handleLogout}>Logout</button>
      </aside>

      <main className="content" onClick={closeMobileNav}>
        <Outlet />
      </main>
    </div>
  );
}

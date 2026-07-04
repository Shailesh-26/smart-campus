import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useEffect, useState } from "react";
import { authFetch } from "../services/api";
import Avatar from "../components/Avatar";
import NotificationBell from "../components/NotificationBell";

const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: "⊞", roles: ["ADMIN", "STUDENT", "TEACHER"] },
  { path: "/rooms", label: "Rooms", icon: "🏫", roles: ["ADMIN", "STUDENT", "TEACHER"] },
  { path: "/bookings", label: "Bookings", icon: "📅", roles: ["ADMIN", "STUDENT", "TEACHER"] },
  { path: "/my-bookings", label: "My Bookings", icon: "🔖", roles: ["ADMIN", "STUDENT", "TEACHER"] },
  { path: "/admin-bookings", label: "All Bookings", icon: "📋", roles: ["ADMIN"] },
  { path: "/admin/waitlist", label: "Waitlist", icon: "⏳", roles: ["ADMIN"] },
  { path: "/admin/audit-log", label: "Audit Log", icon: "📜", roles: ["ADMIN"] },
  { path: "/users", label: "Users", icon: "👥", roles: ["ADMIN"] },
];

function SunIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  );
}

function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [pendingCount, setPendingCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.role === "ADMIN") loadPendingCount();
    loadUserInfo();
  }, [user]);

    // ✅ NEW (#3): poll the pending-booking count every 30s for admins, so the
  // sidebar badge reflects new bookings without needing a manual refresh —
  // same pattern already used by NotificationBell.
  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    const id = setInterval(loadPendingCount, 30000);
    return () => clearInterval(id);
  }, [user]);

  const loadPendingCount = async () => {
    try {
      const bookings = await authFetch("/bookings");
      setPendingCount(bookings.filter((b) => b.status === "PENDING").length);
    } catch {
      setPendingCount(0);
    }
  };

  const loadUserInfo = async () => {
    try {
      setUserInfo(await authFetch("/users/me"));
    } catch {
      setUserInfo(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const filteredNav = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const getBreadcrumb = () => {
    const map = {
      "/": "Dashboard",
      "/rooms": "Rooms",
      "/bookings": "Bookings",
      "/my-bookings": "My Bookings",
      "/admin-bookings": "All Bookings",
      "/admin/waitlist": "Waitlist",
      "/admin/audit-log": "Audit Log",
      "/users": "Users",
      "/profile": "Profile",
    };
    return map[location.pathname] || "Dashboard";
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-300">

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-30 dark:bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30
        w-64 h-screen flex flex-col
        bg-white dark:bg-slate-900
        border-r border-slate-100 dark:border-slate-800
        transform transition-transform duration-200 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            <button onClick={() => navigate("/")}>SC</button>
          </div>
          <div>
            <p className="font-bold text-sm leading-tight text-slate-900 dark:text-white">
              <button onClick={() => navigate("/")}>Smart Campus</button>
            </p>
            <p className="text-xs leading-tight text-slate-400 dark:text-slate-500">
              Room Booking System
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="text-xs font-semibold uppercase tracking-wider px-3 mb-3
            text-slate-400 dark:text-slate-600">
            Navigation
          </p>

          {filteredNav.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                transition-all duration-150
                ${isActive(item.path)
                  ? "bg-brand-50 dark:bg-brand-600/10 text-brand-700 dark:text-brand-400 font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                }
              `}
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
              {item.path === "/admin-bookings" && pendingCount > 0 && (
                <span className="ml-auto bg-brand-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {pendingCount}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-slate-100 dark:border-slate-800">
          <Link
            to="/profile"
            className="flex items-center gap-3 px-3 py-2 rounded-lg transition
              hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Avatar name={userInfo?.name} email={user?.email} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-slate-900 dark:text-white">
                {userInfo?.name || user?.email}
              </p>
              <p className="text-xs truncate text-slate-400 dark:text-slate-500">
                {user?.role}
              </p>
            </div>
          </Link>

          <button
            onClick={() => setLogoutConfirmOpen(true)}
            className="mt-2 w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition
              text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
          >
            <span>→</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">

        <header className="h-14 flex items-center justify-between px-6 flex-shrink-0
          bg-white dark:bg-slate-900
          border-b border-slate-100 dark:border-slate-800
          transition-colors duration-300">

          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden transition text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              ☰
            </button>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-400 dark:text-slate-500">Smart Campus</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {getBreadcrumb()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">

            {/* ✅ CHANGED (notification feature): real bell, every role, not just admin */}
            <NotificationBell />

            <button
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-lg transition-all duration-200
                text-slate-500 dark:text-slate-400
                hover:text-brand-600 dark:hover:text-brand-400
                hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>

            <div className="relative pl-1">
              <button
                onClick={() => setProfileMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition
                  hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Avatar name={userInfo?.name} email={user?.email} size="sm" />
                <span className="text-sm font-medium hidden sm:block text-slate-700 dark:text-slate-200">
                  {userInfo?.name || user?.email}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {profileMenuOpen ? "▲" : "▼"}
                </span>
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute top-full right-0 mt-2 w-56 z-50 rounded-xl shadow-2xl overflow-hidden
                    bg-white dark:bg-slate-900
                    border border-slate-100 dark:border-slate-800
                    animate-fade-in">

                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                      <Avatar name={userInfo?.name} email={user?.email} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate text-slate-900 dark:text-white">
                          {userInfo?.name || user?.email}
                        </p>
                        <p className="text-xs truncate text-slate-400 dark:text-slate-500">
                          {user?.email}
                        </p>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition
                          text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span>👤</span> Edit Profile
                      </Link>
                      <Link
                        to="/my-bookings"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition
                          text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span>🔖</span> My Bookings
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 py-1">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setLogoutConfirmOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition text-left
                          text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <span>→</span> Logout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-6 py-8 page-transition">
            {children}
          </div>

          <footer className="border-t mt-8 transition-colors duration-300
            bg-white dark:bg-slate-900
            border-slate-100 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
              <p className="text-xs text-slate-400 dark:text-slate-600">
                © 2026 Smart Campus Room Booking System
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-600">
                v1.0.0 · Built with React & Spring Boot
              </p>
            </div>
          </footer>
        </main>
      </div>

      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4
          bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800
            rounded-2xl shadow-2xl p-6 w-full max-w-sm animate-fade-in text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center
              bg-red-50 dark:bg-red-500/10 text-2xl">
              🚪
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Log out?
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Are you sure you want to log out?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setLogoutConfirmOpen(false)}
                className="btn-secondary flex-1"
              >
                Stay
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-sm font-medium transition"
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Database, LogOut, Menu, X } from "lucide-react";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const token = localStorage.getItem("token");

  useEffect(() => {
    setIsLoggedIn(!!token);

    const listener = () => {
      setIsLoggedIn(!!localStorage.getItem("token"));
    };

    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, [token]);

  const logout = () => {
    localStorage.removeItem("token");
    setIsLoggedIn(false);
    navigate("/login");
  };

  const navItems = [
    { name: "Dashboard", to: "/dashboard" },
    { name: "Jobs", to: "/jobs" },
    { name: "Activity", to: "/activity" },
    { name: "Agents", to: "/downloads" },
    { name: "Settings", to: "/settings" },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="w-full fixed top-0 left-0 z-50 bg-slate-900/70 backdrop-blur-xl border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-5 py-3 flex items-center justify-between">
        {/* BRAND */}
        <Link to="/" className="flex items-center gap-3">
          <Database className="text-emerald-400 w-7 h-7" />
          <div className="leading-tight">
            <h1 className="text-xl font-bold text-gray-100 tracking-tight">
              GitDB
            </h1>
            <p className="text-[11px] text-gray-400 tracking-widest uppercase">
              Git for Databases
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {!isLoggedIn && (
            <>
              <Link
                to="/"
                className={`${
                  isActive("/") ? "text-emerald-400" : "text-gray-300"
                } hover:text-emerald-400 transition`}
              >
                Home
              </Link>

              <Link
                to="/login"
                className={`${
                  isActive("/login") ? "text-emerald-400" : "text-gray-300"
                } hover:text-emerald-400 transition`}
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="px-4 py-2 rounded-full bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition"
              >
                Get Started
              </Link>
            </>
          )}

          {isLoggedIn && (
            <>
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`${
                    isActive(item.to)
                      ? "text-emerald-400 font-medium"
                      : "text-gray-300"
                  } hover:text-emerald-300 transition`}
                >
                  {item.name}
                </Link>
              ))}

              <button
                onClick={logout}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 transition"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden text-gray-200"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? (
            <X className="w-7 h-7" />
          ) : (
            <Menu className="w-7 h-7" />
          )}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-slate-900/90 border-b border-slate-800 px-5 py-4 space-y-4 animate-slideDown">
          {!isLoggedIn && (
            <>
              <Link
                to="/"
                className="block text-gray-300 hover:text-emerald-400"
                onClick={() => setMobileOpen(false)}
              >
                Home
              </Link>
              <Link
                to="/login"
                className="block text-gray-300 hover:text-emerald-400"
                onClick={() => setMobileOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="block bg-emerald-500 text-black text-center py-2 rounded-lg"
                onClick={() => setMobileOpen(false)}
              >
                Get Started
              </Link>
            </>
          )}

          {isLoggedIn && (
            <>
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`block ${
                    isActive(item.to)
                      ? "text-emerald-400 font-medium"
                      : "text-gray-300"
                  } hover:text-emerald-300`}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.name}
                </Link>
              ))}

              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 bg-red-500 text-white py-2 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}

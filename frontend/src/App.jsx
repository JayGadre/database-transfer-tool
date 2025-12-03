import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import TransferWizard from "./pages/TransferWizard";
import Downloads from "./pages/Downloads";

import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";

import { Button } from "./components/ui/button";
import { Database, LogOut } from "lucide-react";

function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <header className="w-full shadow-md bg-white/70 backdrop-blur-sm fixed top-0 left-0 z-50">
      <div className="max-w-6xl mx-auto flex items-center justify-between py-4 px-6">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <Database className="w-7 h-7 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            Database Transfer Tool
          </h1>
        </div>

        {/* Nav Links */}
        <div className="flex gap-4 items-center">
          {!isLoggedIn && (
            <>
              <Link
                to="/"
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Signup
              </Link>
            </>
          )}

          {isLoggedIn && (
            <>
              <Link
                to="/dashboard"
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Dashboard
              </Link>

              <Link
                to="/downloads"
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Downloads
              </Link>

              <Button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <Router>
      <Navbar />

      <div className="pt-28 max-w-5xl mx-auto px-4 pb-10">
        <div className="shadow-xl bg-white/80 backdrop-blur-xl rounded-2xl">
          <div className="p-6">
            <Routes>
              {/* PUBLIC ROUTES */}
              <Route
                path="/"
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                }
              />

              <Route
                path="/signup"
                element={
                  <PublicRoute>
                    <Signup />
                  </PublicRoute>
                }
              />

              {/* PROTECTED ROUTES */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/transfer/new"
                element={
                  <ProtectedRoute>
                    <TransferWizard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/downloads"
                element={
                  <ProtectedRoute>
                    <Downloads />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </div>
      </div>
    </Router>
  );
}

// frontend/src/App.jsx
import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import API from "./api";

// Pages / components
import Sidebar from "./components/Sidebar"; // update if your Sidebar path differs
import Dashboard from "./pages/Dashboard";
import ProductList from "./pages/ProductList";
import Receipts from "./pages/Receipts";
import Adjustments from "./pages/Adjustments";
import Warehouse from "./pages/Warehouse";
import Admin from "./pages/Admin";
import Auth from "./pages/Auth";

function LoadingScreen({ message = "Loading…" }) {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="mb-2 animate-pulse text-gray-600">{message}</div>
      </div>
    </div>
  );
}

/**
 * ProtectedRoute
 * - If user is not logged in => redirect to /login
 * - If `adminOnly` is true, ensure user.role === 'admin'
 */
function ProtectedRoute({ user, adminOnly = false, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && (user.role || "").toLowerCase() !== "admin") {
    return <div className="p-6 text-center">Access denied — admins only.</div>;
  }
  return children;
}

export default function App() {
  const [user, setUser] = useState(null); // current user object or null
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState("");

  // Attempt to initialize auth from stored token on app start
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      setBooting(true);
      setBootError("");

      try {
        const token = localStorage.getItem("token");
        if (token) {
          // if API has setToken helper use it; otherwise make sure axios interceptor reads localStorage
          if (typeof API.setToken === "function") {
            API.setToken(token);
          } else {
            // ensure axios default header updated (fallback)
            API.defaults.headers.common.Authorization = `Bearer ${token}`;
          }

          // fetch current user
          const me = await API.getCurrentUser();
          if (!mounted) return;
          const userObj = me?.data || me;
          setUser(userObj);
        } else {
          setUser(null);
        }
      } catch (err) {
        // token might be invalid — clear it and continue
        console.error("Auth bootstrap failed:", err);
        localStorage.removeItem("token");
        if (typeof API.setToken === "function") API.setToken(null);
        setBootError("Failed to verify session; please sign in.");
        setUser(null);
      } finally {
        if (mounted) setBooting(false);
      }
    }

    bootstrap();

    return () => {
      mounted = false;
    };
  }, []);

  function handleLogout() {
    // central logout helper — clears token and user state
    if (typeof API.logout === "function") {
      API.logout({ redirect: false });
    } else {
      localStorage.removeItem("token");
      if (API.defaults && API.defaults.headers && API.defaults.headers.common) {
        delete API.defaults.headers.common.Authorization;
      }
    }
    setUser(null);
  }

  if (booting) {
    return <LoadingScreen message="Checking authentication…" />;
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <div className="flex">
          {/* Sidebar */}
          <aside className="hidden md:block">
            <Sidebar user={user} />
          </aside>

          {/* Mobile top bar */}
          <div className="md:hidden w-full bg-white border-b p-3 flex items-center justify-between">
            <div className="text-lg font-semibold">IMS</div>
            <div className="flex items-center space-x-3">
              {user ? (
                <>
                  <div className="text-sm">{user.email}</div>
                  <button
                    className="text-sm text-red-600"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <a href="/login" className="text-sm text-blue-600">
                  Login
                </a>
              )}
            </div>
          </div>

          {/* Main content */}
          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto">
              {bootError && (
                <div className="mb-4 p-2 bg-yellow-50 text-yellow-800 border border-yellow-100 rounded">
                  {bootError}
                </div>
              )}

              <Routes>
                {/* Public / auth */}
                <Route
                  path="/login"
                  element={<Auth setUser={(u) => setUser(u)} />}
                />

                {/* Protected routes (require auth) */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute user={user}>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/products"
                  element={
                    <ProtectedRoute user={user}>
                      <ProductList />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/receipts"
                  element={
                    <ProtectedRoute user={user}>
                      <Receipts />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/adjustments"
                  element={
                    <ProtectedRoute user={user}>
                      <Adjustments />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/warehouses"
                  element={
                    <ProtectedRoute user={user}>
                      <Warehouse />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute user={user} adminOnly={true}>
                      <Admin />
                    </ProtectedRoute>
                  }
                />

                {/* fallback: unknown route */}
                <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
              </Routes>
            </div>

            {/* top-right user info & logout on larger screens */}
            <div className="fixed right-6 top-6 hidden md:flex items-center space-x-3">
              {user ? (
                <>
                  <div className="text-sm text-gray-700">{user.email}</div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1 rounded border text-sm text-red-600"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <a href="/login" className="text-sm text-blue-600">Login</a>
              )}
            </div>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

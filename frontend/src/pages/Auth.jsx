// frontend/src/pages/Auth.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";

export default function Auth({ setUser }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  // helper: safely extract token from different shapes
  function extractToken(resp) {
    if (!resp) return null;
    // common shapes: resp.data.token, resp.token, resp.data?.accessToken, resp.accessToken
    return (
      resp.data?.token ||
      resp.data?.accessToken ||
      resp.token ||
      resp.accessToken ||
      null
    );
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await API.login(email.trim(), password);
      const token = extractToken(res);

      if (!token) {
        // sometimes API returns the token inside res.data or as plain object
        console.error("Login response (no token):", res);
        setError("Login failed — token not returned by server.");
        setLoading(false);
        return;
      }

      // persist token (your API layer likely reads this)
      localStorage.setItem("token", token);

      // Optional: if your API needs Authorization header to be set immediately,
      // ensure API client reads localStorage or expose API.setToken(token).
      if (typeof API.setToken === "function") {
        API.setToken(token);
      }

      // fetch current user
      const me = await API.getCurrentUser();
      const userObj = me?.data || me;
      setUser(userObj);

      // navigate to dashboard
      nav("/");
    } catch (err) {
      console.error("Login error:", err);
      // prefer server-provided message, fallback to generic
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4 text-center">Sign in to IMS</h2>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-100 p-2 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4" aria-live="polite">
          <label className="block">
            <span className="text-sm text-gray-700">Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-200"
              placeholder="you@example.com"
              disabled={loading}
            />
          </label>

          <label className="block">
            <span className="text-sm text-gray-700">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-200"
              placeholder="••••••••"
              disabled={loading}
            />
          </label>

          <div className="flex items-center justify-between">
            <Link to="/forgot" className="text-sm text-blue-600 hover:underline">
              Forgot password?
            </Link>
            <Link to="/signup" className="text-sm text-gray-600 hover:underline">
              Sign up
            </Link>
          </div>

          <div>
            <button
              type="submit"
              className={`w-full py-2 rounded text-white ${
                loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
              }`}
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

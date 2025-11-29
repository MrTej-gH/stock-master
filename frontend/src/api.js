import axios from "axios";

const API = axios.create({
  // base should be server root (no trailing /api)
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
});

// ---------------------------------------------------
// Attach JWT token to every request
// ---------------------------------------------------
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ---------------------------------------------------
// Optional: Response Error Interceptor
// (Auto logout on 401, unified error messages)
// ---------------------------------------------------
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      console.warn("Unauthorized — logging out.");
      localStorage.removeItem("token");
      window.location.href = "/login"; // optional
    }
    return Promise.reject(err);
  }
);

// ---------------------------------------------------
// AUTH MODULE (note the /api prefix in paths)
// ---------------------------------------------------
API.login = (email, password) =>
  API.post("/api/auth/login", { email, password });

API.signup = (email, password, name) =>
  API.post("/api/auth/signup", { name, email, password });

API.sendOTP = (email) =>
  API.post("/api/auth/send-otp", { email });

API.verifyOTP = (email, otp, newPassword) =>
  API.post("/api/auth/verify-otp", { email, otp, newPassword });

API.getCurrentUser = () => API.get("/api/auth/me");

// ---------------------------------------------------
// ADMIN MODULE
// ---------------------------------------------------
API.getUsers = () => API.get("/api/admin/users");
API.updateUserRole = (id, role) =>
  API.put(`/api/admin/users/${id}/role`, { role });
API.deleteUser = (id) => API.delete(`/api/admin/users/${id}`);

// ---------------------------------------------------
// PRODUCT MODULE
// ---------------------------------------------------
API.getProducts = () => API.get("/api/products");
API.createProduct = (data) => API.post("/api/products", data);
API.updateProduct = (id, data) => API.put(`/api/products/${id}`, data);
API.deleteProduct = (id) => API.delete(`/api/products/${id}`);

// ---------------------------------------------------
// WAREHOUSE MODULE
// ---------------------------------------------------
API.getWarehouses = () => API.get("/api/warehouses");
API.createWarehouse = (data) => API.post("/api/warehouses", data);
API.addLocation = (id, location) =>
  API.post(`/api/warehouses/${id}/add-location`, { location });
API.removeLocation = (id, location) =>
  API.post(`/api/warehouses/${id}/remove-location`, { location });

// ---------------------------------------------------
// RECEIPTS & DELIVERY MODULE
// ---------------------------------------------------
API.createReceipt = (data) => API.post("/api/receipts", data);
API.createDelivery = (data) => API.post("/api/deliveries", data);

API.getRecentMoves = () => API.get("/api/stock/recent");
API.getKPIs = () => API.get("/api/stock/kpis");

export default API;

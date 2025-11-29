// frontend/src/pages/ProductList.jsx
import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";

const API = axios.create({ baseURL: "/api" }); // keep outside component

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ name: "", sku: "", category: "" });
  const [editing, setEditing] = useState(null); // product id when editing
  const [loading, setLoading] = useState(false);
  const [rowBusy, setRowBusy] = useState({}); // { [id]: true }
  const [error, setError] = useState("");

  const setBusy = useCallback((id, val) => {
    setRowBusy((prev) => ({ ...prev, [id]: val }));
  }, []);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchProducts() {
    setLoading(true);
    setError("");
    try {
      const res = await API.get("/products");
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("fetchProducts error", err);
      setError("Failed to load products — showing empty list.");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function startEdit(p) {
    setEditing(p._id);
    setForm({ name: p.name || "", sku: p.sku || "", category: p.category || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditing(null);
    setForm({ name: "", sku: "", category: "" });
  }

  // Basic client-side validation
  function validateForm() {
    const name = (form.name || "").trim();
    const sku = (form.sku || "").trim();
    if (!name) return "Name is required";
    if (!sku) return "SKU is required";
    // optionally check SKU uniqueness client-side (best-effort)
    const conflict = products.find((p) => p.sku === sku && p._id !== editing);
    if (conflict) return "SKU already used by another product";
    return null;
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    const v = validateForm();
    if (v) {
      setError(v);
      return;
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category.trim(),
    };

    try {
      if (editing) {
        setBusy(editing, true);
        // update
        const res = await API.put(`/products/${editing}`, payload);
        const updated = res.data || res;
        setProducts((prev) => prev.map((p) => (p._id === editing ? updated : p)));
        cancelEdit();
      } else {
        // create
        setLoading(true);
        const res = await API.post("/products", payload);
        const created = res.data || res;
        // optimistic: put new product at top
        setProducts((prev) => [created, ...prev]);
        setForm({ name: "", sku: "", category: "" });
      }
    } catch (err) {
      console.error("save product failed", err);
      const msg = err?.response?.data?.error || err?.message || "Operation failed";
      setError(msg);
    } finally {
      setBusy(editing || "new", false);
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!id) return;
    if (!window.confirm("Delete this product? This cannot be undone.")) return;

    // optimistic remove with backup
    const backup = products;
    setProducts((prev) => prev.filter((p) => p._id !== id));
    setBusy(id, true);

    try {
      await API.delete(`/products/${id}`);
    } catch (err) {
      console.error("delete failed", err);
      setError("Delete failed — reverting changes.");
      setProducts(backup); // revert
    } finally {
      setBusy(id, false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Products</h1>

      <form onSubmit={handleCreate} className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-2">
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Name"
          className="border p-2 rounded"
          required
        />
        <input
          name="sku"
          value={form.sku}
          onChange={handleChange}
          placeholder="SKU"
          className="border p-2 rounded"
          required
        />
        <input
          name="category"
          value={form.category}
          onChange={handleChange}
          placeholder="Category"
          className="border p-2 rounded"
        />

        <div className="col-span-1 md:col-span-3 flex gap-2 mt-2">
          <button
            className={`bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-60`}
            type="submit"
            disabled={loading || Object.values(rowBusy).some(Boolean)}
          >
            {editing ? "Update Product" : loading ? "Creating…" : "Create Product"}
          </button>

          {editing && (
            <button
              type="button"
              onClick={cancelEdit}
              className="px-4 py-2 border rounded bg-white"
              disabled={loading}
            >
              Cancel
            </button>
          )}

          <div className="ml-auto text-sm text-red-600">{error}</div>
        </div>
      </form>

      {loading && products.length === 0 ? (
        <div>Loading...</div>
      ) : (
        <div className="bg-white rounded shadow overflow-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="p-2 text-left">Name</th>
                <th className="p-2">SKU</th>
                <th className="p-2">Category</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-600">
                    No products found
                  </td>
                </tr>
              )}

              {products.map((p) => {
                const busy = !!rowBusy[p._id];
                return (
                  <tr key={p._id || p.sku || Math.random()} className="border-b hover:bg-gray-50">
                    <td className="p-2">{p.name}</td>
                    <td className="p-2">{p.sku}</td>
                    <td className="p-2">{p.category || "—"}</td>
                    <td className="p-2">
                      <button
                        onClick={() => startEdit(p)}
                        className={`mr-2 text-sm text-blue-600 ${busy ? "opacity-50 cursor-not-allowed" : ""}`}
                        disabled={busy}
                        aria-disabled={busy}
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(p._id)}
                        className={`text-sm text-red-600 ${busy ? "opacity-50 cursor-not-allowed" : ""}`}
                        disabled={busy}
                        aria-disabled={busy}
                      >
                        {busy ? "Deleting…" : "Delete"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

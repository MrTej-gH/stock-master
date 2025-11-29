import React, { useEffect, useState } from "react";
import axios from "axios";

const API = axios.create({ baseURL: "/api" });

export default function Warehouse() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // New warehouse form
  const [newWh, setNewWh] = useState({ name: "" });

  // Add location form per warehouse
  const [locationInput, setLocationInput] = useState({}); // { whId: "loc-name" }

  async function fetchWarehouses() {
    setLoading(true);
    setErr("");
    try {
      const r = await API.get("/warehouses");
      setWarehouses(r.data);
    } catch (e) {
      console.error(e);
      setErr("Failed to load warehouses — showing sample data.");
      setWarehouses([
        { _id: 1, name: "Main Warehouse", locations: ["A1", "A2"] },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWarehouses();
  }, []);

  // ------------------------------
  // CREATE NEW WAREHOUSE
  // ------------------------------
  async function createWarehouse(e) {
    e.preventDefault();
    setErr("");

    const name = newWh.name.trim();
    if (!name) return setErr("Warehouse name is required.");

    try {
      const r = await API.post("/warehouses", { name });
      setWarehouses([r.data, ...warehouses]);
      setNewWh({ name: "" });
    } catch (e) {
      console.error(e);
      setErr("Failed to create warehouse.");
    }
  }

  // ------------------------------
  // ADD LOCATION TO A WAREHOUSE
  // ------------------------------
  async function addLocation(wh) {
    const loc = locationInput[wh._id]?.trim();
    if (!loc) return;

    try {
      // backend: POST /warehouses/:id/location
      const r = await API.post(`/warehouses/${wh._id}/add-location`, {
        location: loc,
      });

      // update UI
      setWarehouses((prev) =>
        prev.map((w) =>
          w._id === wh._id ? { ...w, locations: r.data.locations } : w
        )
      );

      setLocationInput((p) => ({ ...p, [wh._id]: "" }));
    } catch (e) {
      console.error(e);
      setErr("Failed to add location.");
    }
  }

  // OPTIONAL: DELETE WAREHOUSE
  /*
  async function deleteWarehouse(id) {
    if (!window.confirm("Delete warehouse?")) return;
    try {
      await API.delete(`/warehouses/${id}`);
      setWarehouses(warehouses.filter((w) => w._id !== id));
    } catch (e) {
      setErr("Delete failed.");
    }
  }
  */

  // OPTIONAL: DELETE LOCATION
  /*
  async function deleteLocation(wh, loc) {
    try {
      const r = await API.post(`/warehouses/${wh._id}/remove-location`, {
        location: loc,
      });
      setWarehouses(prev =>
        prev.map(w =>
          w._id === wh._id ? { ...w, locations: r.data.locations } : w
        )
      );
    } catch (e) {
      setErr("Remove failed.");
    }
  }
  */

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Warehouses & Locations</h1>

      {err && (
        <div className="mb-4 p-2 bg-red-100 border border-red-300 text-red-700 rounded">
          {err}
        </div>
      )}

      {/* CREATE NEW WAREHOUSE */}
      <form
        onSubmit={createWarehouse}
        className="bg-white p-4 rounded shadow mb-6 max-w-md"
      >
        <h2 className="font-semibold mb-2">Add New Warehouse</h2>
        <div className="flex gap-2">
          <input
            className="border p-2 rounded w-full"
            placeholder="Warehouse name"
            value={newWh.name}
            onChange={(e) => setNewWh({ name: e.target.value })}
          />
          <button className="bg-blue-600 text-white px-4 py-2 rounded">
            Add
          </button>
        </div>
      </form>

      {/* MAIN LIST */}
      {loading ? (
        <div>Loading Warehouses...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {warehouses.map((w) => (
            <div key={w._id} className="bg-white p-4 rounded shadow">
              <div className="flex items-center justify-between">
                <div className="font-medium">{w.name}</div>

                {/* OPTIONAL DELETE */}
                {/* 
                <button
                  onClick={() => deleteWarehouse(w._id)}
                  className="text-red-600 text-sm"
                >
                  Delete
                </button>
                */}
              </div>

              <div className="text-sm text-gray-600 mt-2">Locations</div>
              <ul className="mt-2 space-y-1 text-sm">
                {(w.locations || []).map((loc) => (
                  <li key={loc} className="flex items-center justify-between">
                    {loc}

                    {/* Optional delete */}
                    {/* 
                    <button
                      onClick={() => deleteLocation(w, loc)}
                      className="text-red-600 text-xs"
                    >
                      x
                    </button>
                    */}
                  </li>
                ))}
              </ul>

              {/* ADD LOCATION INPUT */}
              <div className="mt-3 flex gap-2">
                <input
                  className="border p-2 rounded w-full"
                  placeholder="New location"
                  value={locationInput[w._id] || ""}
                  onChange={(e) =>
                    setLocationInput((p) => ({
                      ...p,
                      [w._id]: e.target.value,
                    }))
                  }
                />
                <button
                  onClick={() => addLocation(w)}
                  className="bg-green-600 text-white px-3 py-2 rounded"
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

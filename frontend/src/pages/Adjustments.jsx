import React, { useState } from 'react';

export default function Adjustments() {
  const [form, setForm] = useState({
    sku: "",
    quantity: "",
    reason: ""
  });

  const [history, setHistory] = useState([
    { date: "2025-11-01", type: "Receipt", product: "Widget A", qty: "+50" },
    { date: "2025-11-02", type: "Delivery", product: "Gizmo B", qty: "-10" },
  ]);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!form.sku || !form.quantity || !form.reason) {
      alert("Please fill all fields!");
      return;
    }

    // Add to history (Temporary until backend is added)
    setHistory([
      {
        date: new Date().toISOString().split("T")[0],
        type: "Adjustment",
        product: form.sku,
        qty: form.quantity
      },
      ...history
    ]);

    // Reset form
    setForm({ sku: "", quantity: "", reason: "" });
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Inventory Adjustments & Move History</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* LEFT: Adjustment Form */}
        <div className="bg-white p-5 rounded-xl shadow">
          <h2 className="font-medium text-lg mb-3">Make Adjustment</h2>

          <form onSubmit={handleSubmit} className="space-y-3">

            <input
              name="sku"
              value={form.sku}
              onChange={handleChange}
              className="border p-2 w-full rounded"
              placeholder="Product SKU"
            />

            <input
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              className="border p-2 w-full rounded"
              placeholder="New Quantity"
              type="number"
            />

            <textarea
              name="reason"
              value={form.reason}
              onChange={handleChange}
              className="border p-2 w-full rounded"
              placeholder="Reason"
              rows={3}
            />

            <button
              type="submit"
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition"
            >
              Submit Adjustment
            </button>
          </form>
        </div>

        {/* RIGHT: Move History */}
        <div className="bg-white p-5 rounded-xl shadow">
          <h2 className="font-medium text-lg mb-3">Move History</h2>
          <div className="text-sm text-gray-600">Recent stock adjustments & moves</div>

          <ul className="mt-4 space-y-2">
            {history.map((item, index) => (
              <li key={index} className="border p-3 rounded text-sm">
                <span className="font-medium">[{item.date}]</span> {item.type} — {item.product} — <span className="font-semibold">{item.qty}</span>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
}

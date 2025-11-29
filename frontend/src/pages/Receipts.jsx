import React, { useState } from "react";
import axios from "axios";

const API = axios.create({ baseURL: "/api" });

export default function Receipts() {
  // Receipt form state
  const [receipt, setReceipt] = useState({
    supplier: "",
    sku: "",
    qty: "",
  });

  // Delivery form state
  const [delivery, setDelivery] = useState({
    customer: "",
    sku: "",
    qty: "",
  });

  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [loadingDelivery, setLoadingDelivery] = useState(false);

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function handleChangeReceipt(e) {
    setReceipt({ ...receipt, [e.target.name]: e.target.value });
  }

  function handleChangeDelivery(e) {
    setDelivery({ ...delivery, [e.target.name]: e.target.value });
  }

  async function submitReceipt(e) {
    e.preventDefault();
    setMsg("");
    setErr("");

    if (!receipt.supplier || !receipt.sku || !receipt.qty) {
      setErr("All receipt fields are required.");
      return;
    }

    try {
      setLoadingReceipt(true);

      // POST /receipts
      await API.post("/receipts", {
        supplier: receipt.supplier.trim(),
        sku: receipt.sku.trim(),
        qty: Number(receipt.qty),
      });

      setMsg("Receipt created successfully!");
      setReceipt({ supplier: "", sku: "", qty: "" });
    } catch (error) {
      setErr(error?.response?.data?.error || "Failed to create receipt.");
    } finally {
      setLoadingReceipt(false);
    }
  }

  async function submitDelivery(e) {
    e.preventDefault();
    setMsg("");
    setErr("");

    if (!delivery.customer || !delivery.sku || !delivery.qty) {
      setErr("All delivery fields are required.");
      return;
    }

    try {
      setLoadingDelivery(true);

      // POST /deliveries
      await API.post("/deliveries", {
        customer: delivery.customer.trim(),
        sku: delivery.sku.trim(),
        qty: Number(delivery.qty),
      });

      setMsg("Delivery created successfully!");
      setDelivery({ customer: "", sku: "", qty: "" });
    } catch (error) {
      setErr(error?.response?.data?.error || "Failed to create delivery order.");
    } finally {
      setLoadingDelivery(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Receipts / Delivery Orders</h1>

      {/* Global feedback messages */}
      {msg && (
        <div className="mb-4 p-2 bg-green-100 border border-green-300 text-green-700 rounded">
          {msg}
        </div>
      )}
      {err && (
        <div className="mb-4 p-2 bg-red-100 border border-red-300 text-red-700 rounded">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* RECEIPT FORM */}
        <section className="bg-white p-4 rounded shadow">
          <h2 className="font-medium mb-2">Create Receipt</h2>

          <form className="space-y-2" onSubmit={submitReceipt}>
            <input
              name="supplier"
              className="border p-2 w-full rounded"
              placeholder="Supplier / Source"
              value={receipt.supplier}
              onChange={handleChangeReceipt}
            />

            <input
              name="sku"
              className="border p-2 w-full rounded"
              placeholder="Product SKU"
              value={receipt.sku}
              onChange={handleChangeReceipt}
            />

            <input
              name="qty"
              type="number"
              className="border p-2 w-full rounded"
              placeholder="Quantity"
              value={receipt.qty}
              onChange={handleChangeReceipt}
            />

            <button
              disabled={loadingReceipt}
              className={`bg-green-600 text-white px-4 py-2 rounded w-full ${
                loadingReceipt ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              {loadingReceipt ? "Creating..." : "Create Receipt"}
            </button>
          </form>
        </section>

        {/* DELIVERY FORM */}
        <section className="bg-white p-4 rounded shadow">
          <h2 className="font-medium mb-2">Create Delivery Order</h2>

          <form className="space-y-2" onSubmit={submitDelivery}>
            <input
              name="customer"
              className="border p-2 w-full rounded"
              placeholder="Customer / Destination"
              value={delivery.customer}
              onChange={handleChangeDelivery}
            />

            <input
              name="sku"
              className="border p-2 w-full rounded"
              placeholder="Product SKU"
              value={delivery.sku}
              onChange={handleChangeDelivery}
            />

            <input
              name="qty"
              type="number"
              className="border p-2 w-full rounded"
              placeholder="Quantity"
              value={delivery.qty}
              onChange={handleChangeDelivery}
            />

            <button
              disabled={loadingDelivery}
              className={`bg-orange-600 text-white px-4 py-2 rounded w-full ${
                loadingDelivery ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              {loadingDelivery ? "Creating..." : "Create Delivery"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

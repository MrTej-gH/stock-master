import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import API from '../api';

export default function Dashboard() {
  const [kpis, setKpis] = useState({
    totalProducts: 0,
    lowStock: 0,
    pendingReceipts: 0,
    pendingDeliveries: 0,
    trend: [] // optional time-series for charting
  });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchData() {
    setLoading(true);
    setError('');

    try {
      // Prefer API client; fall back to axios if your app uses that.
      if (API && typeof API.getKPIs === 'function') {
        const res = await API.getKPIs();
        const data = res?.data || res;
        setKpis(prev => ({ ...prev, ...data }));
      } else {
        // fallback: call REST endpoint directly
        const res = await fetch('/api/stock/kpis');
        if (!res.ok) throw new Error('Network error');
        const data = await res.json();
        setKpis(prev => ({ ...prev, ...data }));
      }

      // optional: fetch recent movements if API exposes it
      if (API && typeof API.getRecentMoves === 'function') {
        const r = await API.getRecentMoves();
        setRecent(r?.data || r || []);
      } else {
        // sample fallback data
        setRecent([
          { id: 1, date: '2025-11-01', type: 'Receipt', product: 'Widget A', qty: 50, status: 'Done' },
          { id: 2, date: '2025-11-02', type: 'Delivery', product: 'Gizmo B', qty: 10, status: 'Ready' }
        ]);
      }
    } catch (err) {
      console.error('Failed to load KPIs', err);
      setError('Failed to load dashboard data — showing sample values');
      // safe sample values so UI still looks good
      setKpis({ totalProducts: 124, lowStock: 7, pendingReceipts: 2, pendingDeliveries: 3, trend: [
        { day: 'Mon', value: 120 },
        { day: 'Tue', value: 122 },
        { day: 'Wed', value: 125 },
        { day: 'Thu', value: 123 },
        { day: 'Fri', value: 124 }
      ]});
      setRecent([
        { id: 1, date: '2025-11-01', type: 'Receipt', product: 'Widget A', qty: 50, status: 'Done' },
        { id: 2, date: '2025-11-02', type: 'Delivery', product: 'Gizmo B', qty: 10, status: 'Ready' }
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function fmt(n) {
    if (n == null) return '—';
    return n.toLocaleString();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Inventory Dashboard</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className={`px-3 py-1 rounded border ${loading ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-100'}`}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-yellow-800 bg-yellow-50 border border-yellow-100 p-2 rounded">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 bg-white rounded shadow">
          <div className="text-sm text-gray-500">Total Products</div>
          <div className="text-2xl font-semibold">{fmt(kpis.totalProducts)}</div>
        </div>

        <div className="p-4 bg-white rounded shadow">
          <div className="text-sm text-gray-500">Low / Out of Stock</div>
          <div className="text-2xl font-semibold">{fmt(kpis.lowStock)}</div>
        </div>

        <div className="p-4 bg-white rounded shadow">
          <div className="text-sm text-gray-500">Pending Receipts</div>
          <div className="text-2xl font-semibold">{fmt(kpis.pendingReceipts)}</div>
        </div>

        <div className="p-4 bg-white rounded shadow">
          <div className="text-sm text-gray-500">Pending Deliveries</div>
          <div className="text-2xl font-semibold">{fmt(kpis.pendingDeliveries)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="col-span-2 bg-white p-4 rounded shadow">
          <h2 className="font-medium mb-2">Stock Level (Sample trend)</h2>
          <div className="text-sm text-gray-600 mb-3">Shows recent inventory count trend</div>

          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={kpis.trend || []} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white p-4 rounded shadow">
          <h2 className="font-medium mb-2">Recent Movements</h2>
          <div className="text-sm text-gray-600 mb-3">Latest stock receipts and deliveries</div>

          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b"><th className="p-2">Date</th><th className="p-2">Type</th><th className="p-2">Product</th><th className="p-2">Qty</th><th className="p-2">Status</th></tr>
              </thead>
              <tbody>
                {recent.map(r => (
                  <tr key={r.id} className="border-b hover:bg-gray-50">
                    <td className="p-2">{r.date}</td>
                    <td className="p-2">{r.type}</td>
                    <td className="p-2">{r.product}</td>
                    <td className="p-2">{r.qty}</td>
                    <td className="p-2">{r.status}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr><td colSpan={5} className="p-4 text-center text-gray-500">No recent movements</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

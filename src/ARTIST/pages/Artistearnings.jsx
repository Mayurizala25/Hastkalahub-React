import React, { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { artistAPI } from "../../api";
import "../style/ArtistEarnings.css";

const badgeClassMap = {
  approved: "badge-success",
  pending: "badge-warning",
  rejected: "badge-error",
};

const makeMonthlySeries = (products = []) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const totals = months.map((month) => ({ month, products: 0, value: 0 }));

  products.forEach((product, index) => {
    const bucket = totals[index % totals.length];
    bucket.products += 1;
    bucket.value += Number(product.price || 0);
  });

  return totals;
};

export default function ArtistEarnings() {
  const [artist, setArtist] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await artistAPI.getMe();
        setArtist(response.data?.data?.artist || null);
        setProducts(response.data?.data?.recentProducts || []);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const metrics = useMemo(() => {
    const approvedProducts = products.filter((product) => (product.approvalStatus || "").toLowerCase() === "approved");
    const pendingProducts = products.filter((product) => (product.approvalStatus || "").toLowerCase() === "pending");
    const totalValue = products.reduce((sum, product) => sum + Number(product.price || 0), 0);

    return {
      approvedCount: approvedProducts.length,
      pendingCount: pendingProducts.length,
      totalValue,
      averageValue: products.length ? totalValue / products.length : 0,
      estimatedPayout: approvedProducts.reduce((sum, product) => sum + Number(product.price || 0), 0) * 0.95,
    };
  }, [products]);

  const monthlyData = useMemo(() => makeMonthlySeries(products), [products]);

  const recentEntries = useMemo(() => products.map((product) => ({
    id: product._id,
    title: product.title,
    amount: Number(product.price || 0),
    status: (product.approvalStatus || "pending").toLowerCase(),
    date: product.createdAt ? new Date(product.createdAt).toLocaleDateString("en-IN") : "Recent",
  })), [products]);

  return (
    <>
      <div className="page-header">
        <div className="page-header-text">
          <span className="page-eyebrow">Finance</span>
          <h1 className="page-title">Store Value</h1>
          <p className="page-subtitle">
            Live summary from your artist profile and product catalog.
          </p>
        </div>
      </div>

      <div className="ae-summary-grid">
        {[
          { label: "Products Listed", value: products.length, sub: "From MongoDB", color: "ae-card-green", icon: "🧵" },
          { label: "Approved Items", value: metrics.approvedCount, sub: "Ready for sale", color: "ae-card-orange", icon: "✅" },
          { label: "Pending Review", value: metrics.pendingCount, sub: "Awaiting admin action", color: "ae-card-teal", icon: "⏳" },
          { label: "Catalog Value", value: `₹${metrics.totalValue.toLocaleString()}`, sub: "Sum of listed prices", color: "ae-card-purple", icon: "₹" },
        ].map((card) => (
          <div key={card.label} className={`ae-summary-card ${card.color}`}>
            <div className="ae-card-icon">{card.icon}</div>
            <div className="ae-card-label">{card.label}</div>
            <div className="ae-card-value">{card.value}</div>
            <div className="ae-card-sub">{card.sub}</div>
          </div>
        ))}
      </div>

      <div className="panel ae-chart-panel">
        <div className="panel-header">
          <span className="panel-title">Product Value Trend</span>
        </div>
        <div className="panel-body">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthlyData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c8763a" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#c8763a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e0d0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#7a6f62" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#7a6f62" }} axisLine={false} tickLine={false} tickFormatter={(value) => `₹${value.toLocaleString()}`} />
              <Tooltip />
              <Area type="monotone" dataKey="value" name="value" stroke="#c8763a" strokeWidth={2.5} fill="url(#earningsGrad)" dot={{ fill: "#c8763a", r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 24 }}>
        <div className="panel ae-chart-panel">
          <div className="panel-header">
            <span className="panel-title">Recent Catalog Items</span>
          </div>
          <div className="panel-body">
            <div style={{ display: "grid", gap: 12 }}>
              {recentEntries.length === 0 && !loading && <div>No products found yet.</div>}
              {recentEntries.map((entry) => (
                <div key={entry.id} className="ae-bank-card">
                  <div>
                    <div className="ae-bank-name">{entry.title}</div>
                    <div className="ae-bank-num">{entry.date}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700 }}>₹{entry.amount.toLocaleString()}</div>
                    <span className={`badge ${badgeClassMap[entry.status] || "badge-warning"}`}>{entry.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Payout Snapshot</span>
          </div>
          <div className="panel-body">
            <div className="ae-payout-rows">
              {[
                { label: "Estimated Payout", value: `₹${metrics.estimatedPayout.toLocaleString()}`, highlight: true },
                { label: "Average Listing Price", value: `₹${Math.round(metrics.averageValue || 0).toLocaleString()}` },
                { label: "Artist Name", value: artist?.name || "Artist" },
                { label: "Craft Category", value: artist?.craftCategory || "Not set" },
              ].map((row) => (
                <div key={row.label} className="ae-payout-row">
                  <span>{row.label}</span>
                  <span className={row.highlight ? "ae-highlight" : ""}>{row.value}</span>
                </div>
              ))}
            </div>
            <button className="ae-request-btn">Refresh Live Data</button>
          </div>
        </div>
      </div>
    </>
  );
}

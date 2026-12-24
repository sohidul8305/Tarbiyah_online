import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "https://api.tarbiyahonline.com";

export default function Employee_dashboard() {
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [stats, setStats] = useState(null);
  const [todayAtt, setTodayAtt] = useState(null);
  const [history, setHistory] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [leaveForm, setLeaveForm] = useState({
    type: "Casual",
    fromDate: "",
    toDate: "",
    reason: "",
  });

  const token = localStorage.getItem("employeeToken");

  const logout = () => {
    localStorage.removeItem("employeeToken");
    navigate("/employee-login", { replace: true });
  };

  const apiFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(`${API}${url}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      if (res.status === 401) {
        logout();
        throw new Error("Session expired");
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Request failed");
      return data;
    },
    [token],
  );

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const month = new Date().toISOString().slice(0, 7);
      const [meRes, statsRes, todayRes, histRes, leaveRes] = await Promise.all([
        apiFetch("/api/employee/me"),
        apiFetch("/api/employee/dashboard/stats"),
        apiFetch("/api/employee/attendance/today"),
        apiFetch(`/api/employee/attendance/history?month=${month}`),
        apiFetch("/api/employee/leave/my"),
      ]);
      setEmployee(meRes.employee);
      setStats(statsRes);
      setTodayAtt(todayRes.attendance);
      setHistory(histRes.attendance || []);
      setLeaves(leaveRes.leaves || []);
    } catch (e) {
      if (e.message !== "Session expired") setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!token) {
      navigate("/employee-login", { replace: true });
      return;
    }
    loadAll();
  }, [token, navigate, loadAll]);

  const handleCheckIn = async () => {
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/attendance/check-in", {
        method: "POST",
        body: JSON.stringify({}),
      });
      showToast("✅ Check-in সফল হয়েছে!");
      await loadAll();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/attendance/check-out", {
        method: "POST",
        body: JSON.stringify({}),
      });
      showToast("✅ Check-out সফল হয়েছে!");
      await loadAll();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/leave/request", {
        method: "POST",
        body: JSON.stringify(leaveForm),
      });
      showToast("✅ ছুটির আবেদন জমা হয়েছে!");
      setLeaveForm({ type: "Casual", fromDate: "", toDate: "", reason: "" });
      await loadAll();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  // ---------- Loading / Error ----------
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">লোড হচ্ছে...</p>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="bg-white rounded-lg shadow p-8 text-center max-w-md">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={loadAll}
            className="bg-teal-700 text-white px-4 py-2 rounded"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    );

  if (!employee) return null;

  const statusColors = {
    Present: "bg-green-100 text-green-700",
    Late: "bg-yellow-100 text-yellow-700",
    Absent: "bg-red-100 text-red-700",
    Leave: "bg-blue-100 text-blue-700",
    Pending: "bg-yellow-100 text-yellow-700",
    Approved: "bg-green-100 text-green-700",
    Rejected: "bg-red-100 text-red-700",
  };

  const checkedIn = !!todayAtt?.checkIn;
  const checkedOut = !!todayAtt?.checkOut;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg shadow-lg text-white ${
            toast.type === "error" ? "bg-red-600" : "bg-green-600"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <header className="bg-[#004d5a] text-white px-4 sm:px-6 py-4 shadow-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold">
              {employee.name?.[0] || "E"}
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">
                {employee.name}
              </h1>
              <p className="text-xs text-teal-100">
                {employee.designation} • {employee.employeeId}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            লগআউট
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-6">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 bg-white rounded-lg p-1 shadow-sm w-fit">
          {[
            { id: "overview", label: "📊 Overview" },
            { id: "attendance", label: "🕐 Attendance" },
            { id: "leave", label: "📅 Leave" },
            { id: "profile", label: "👤 Profile" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                tab === t.id
                  ? "bg-[#004d5a] text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ========== OVERVIEW TAB ========== */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Today's Attendance Hero Card */}
            <div className="bg-white rounded-2xl shadow-sm p-6 border-l-4 border-[#004d5a]">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">আজকের হাজিরা</p>
                  <h2 className="text-2xl font-bold text-gray-800">
                    {new Date().toLocaleDateString("bn-BD", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </h2>
                  {todayAtt ? (
                    <div className="mt-3 flex flex-wrap gap-3 text-sm">
                      <span
                        className={`px-3 py-1 rounded-full font-medium ${
                          statusColors[todayAtt.status] || "bg-gray-100"
                        }`}
                      >
                        {todayAtt.status === "Present"
                          ? "✅ উপস্থিত"
                          : todayAtt.status === "Late"
                            ? "⏰ দেরিতে"
                            : todayAtt.status === "Leave"
                              ? "🏖 ছুটি"
                              : "❌ অনুপস্থিত"}
                      </span>
                      {todayAtt.checkIn && (
                        <span className="text-gray-600">
                          Check-in: <b>{todayAtt.checkIn}</b>
                        </span>
                      )}
                      {todayAtt.checkOut && (
                        <span className="text-gray-600">
                          Check-out: <b>{todayAtt.checkOut}</b>
                        </span>
                      )}
                      {todayAtt.workingHours > 0 && (
                        <span className="text-gray-600">
                          কাজ: <b>{todayAtt.workingHours} ঘণ্টা</b>
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-500 mt-2">
                      এখনো Check-in করা হয়নি
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  {!checkedIn && (
                    <button
                      onClick={handleCheckIn}
                      disabled={actionLoading}
                      className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-3 rounded-lg shadow-md transition disabled:opacity-50"
                    >
                      {actionLoading ? "..." : "🟢 Check-in"}
                    </button>
                  )}
                  {checkedIn && !checkedOut && (
                    <button
                      onClick={handleCheckOut}
                      disabled={actionLoading}
                      className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-3 rounded-lg shadow-md transition disabled:opacity-50"
                    >
                      {actionLoading ? "..." : "🔴 Check-out"}
                    </button>
                  )}
                  {checkedIn && checkedOut && (
                    <span className="px-4 py-3 bg-green-50 text-green-700 rounded-lg font-medium">
                      ✅ আজকের কাজ সম্পন্ন
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                icon="✅"
                label="উপস্থিত (এই মাসে)"
                value={stats?.monthly.present ?? 0}
                color="green"
              />
              <StatCard
                icon="⏰"
                label="দেরিতে"
                value={stats?.monthly.late ?? 0}
                color="yellow"
              />
              <StatCard
                icon="🏖"
                label="ছুটি"
                value={stats?.monthly.leave ?? 0}
                color="blue"
              />
              <StatCard
                icon="⏱"
                label="কাজের ঘণ্টা"
                value={stats?.monthly.totalHours ?? 0}
                color="teal"
              />
            </div>

            {/* Leave Balance */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                📅 ছুটির ব্যালেন্স
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-gray-50 rounded-xl">
                  <p className="text-3xl font-bold text-gray-800">
                    {stats?.leaves.balance ?? 20}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">অবশিষ্ট</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-xl">
                  <p className="text-3xl font-bold text-yellow-700">
                    {stats?.leaves.pending ?? 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Pending</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <p className="text-3xl font-bold text-green-700">
                    {stats?.leaves.approved ?? 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Approved</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========== ATTENDANCE TAB ========== */}
        {tab === "attendance" && (
          <div className="space-y-6">
            {/* Quick action */}
            <div className="bg-white rounded-2xl shadow-sm p-5 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div>
                <h3 className="font-bold text-gray-800">আজকের হাজিরা</h3>
                <p className="text-sm text-gray-500">
                  {todayAtt
                    ? `Check-in: ${todayAtt.checkIn || "—"} | Check-out: ${todayAtt.checkOut || "—"}`
                    : "এখনো Check-in করা হয়নি"}
                </p>
              </div>
              <div className="flex gap-2">
                {!checkedIn && (
                  <button
                    onClick={handleCheckIn}
                    disabled={actionLoading}
                    className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-medium"
                  >
                    🟢 Check-in
                  </button>
                )}
                {checkedIn && !checkedOut && (
                  <button
                    onClick={handleCheckOut}
                    disabled={actionLoading}
                    className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-medium"
                  >
                    🔴 Check-out
                  </button>
                )}
              </div>
            </div>

            {/* History Table */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b">
                <h3 className="font-bold text-gray-800">📋 এই মাসের হাজিরা</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-3 text-left">তারিখ</th>
                      <th className="px-4 py-3 text-left">Check-in</th>
                      <th className="px-4 py-3 text-left">Check-out</th>
                      <th className="px-4 py-3 text-left">ঘণ্টা</th>
                      <th className="px-4 py-3 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-gray-400"
                        >
                          এই মাসে কোনো হাজিরা রেকর্ড নেই
                        </td>
                      </tr>
                    )}
                    {history.map((h) => (
                      <tr key={h._id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{h.date}</td>
                        <td className="px-4 py-3">{h.checkIn || "—"}</td>
                        <td className="px-4 py-3">{h.checkOut || "—"}</td>
                        <td className="px-4 py-3">{h.workingHours || 0}h</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                              statusColors[h.status] || "bg-gray-100"
                            }`}
                          >
                            {h.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========= LEAVE TAB ========== */}
        {tab === "leave" && (
          <div className="grid md:grid-cols-2 gap-6">
            {/* Apply form */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                📝 নতুন ছুটির আবেদন
              </h3>
              <form onSubmit={handleLeaveSubmit} className="space-y-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    ছুটির ধরন
                  </label>
                  <select
                    value={leaveForm.type}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, type: e.target.value })
                    }
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option>Casual</option>
                    <option>Sick</option>
                    <option>Annual</option>
                    <option>Unpaid</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">
                      শুরু
                    </label>
                    <input
                      type="date"
                      value={leaveForm.fromDate}
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, fromDate: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">
                      শেষ
                    </label>
                    <input
                      type="date"
                      value={leaveForm.toDate}
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, toDate: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    কারণ
                  </label>
                  <textarea
                    value={leaveForm.reason}
                    rows={3}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, reason: e.target.value })
                    }
                    className="w-full border rounded-lg px-3 py-2"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full bg-[#004d5a] text-white font-semibold py-2.5 rounded-lg hover:bg-[#003a45] transition disabled:opacity-50"
                >
                  {actionLoading ? "জমা হচ্ছে..." : "আবেদন জমা দিন"}
                </button>
              </form>
            </div>

            {/* My leaves */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                📅 আমার ছুটির তালিকা
              </h3>
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {leaves.length === 0 && (
                  <p className="text-gray-400 text-center py-8">
                    কোনো ছুটির আবেদন নেই
                  </p>
                )}
                {leaves.map((l) => (
                  <div key={l._id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold text-gray-800">
                          {l.type} • {l.days} দিন
                        </p>
                        <p className="text-xs text-gray-500">
                          {l.fromDate} → {l.toDate}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          statusColors[l.status]
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{l.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========== PROFILE TAB ========== */}
        {tab === "profile" && (
          <div className="bg-white rounded-2xl shadow-sm p-6 max-w-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-20 h-20 bg-[#004d5a] text-white rounded-full flex items-center justify-center text-3xl font-bold">
                {employee.name?.[0] || "E"}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  {employee.name}
                </h2>
                <p className="text-gray-500">{employee.designation}</p>
                <p className="text-sm text-gray-400">{employee.department}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoRow label="Employee ID" value={employee.employeeId} />
              <InfoRow label="Email" value={employee.email} />
              <InfoRow label="Phone" value={employee.phone} />
              <InfoRow label="Join Date" value={employee.joinDate} />
              <InfoRow label="Salary" value={`৳ ${employee.salary}`} />
              <InfoRow label="Status" value={employee.status} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = {
    green: "bg-green-50 text-green-700 border-green-200",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    teal: "bg-teal-50 text-teal-700 border-teal-200",
  };
  return (
    <div className={`rounded-2xl p-4 border ${colors[color] || "bg-gray-50"}`}>
      <div className="text-2xl mb-1">{icon}</div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="border-b pb-2">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-medium text-gray-800 mt-0.5">{value || "—"}</p>
    </div>
  );
}

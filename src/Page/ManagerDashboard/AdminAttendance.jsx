import { useState } from "react";

const API = "https://api.tarbiyahonline.com/api/admin-attendance";

const today = () =>
  new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

const to24 = (s) => {
  const m = String(s || "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return "";
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};

const STATUSES = [
  ["Present", "✓ উপস্থিত", "#059669"],
  ["Late", "⏰ দেরিতে", "#f59e0b"],
  ["Absent", "✕ অনুপস্থিত", "#ef4444"],
  ["Leave", "🏖 ছুটি", "#3b82f6"],
];

const input =
  "w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white text-gray-800";

export default function AdminAttendance({ email, name, department }) {
  const [form, setForm] = useState(null); // null মানে ফর্ম বন্ধ
  const [busy, setBusy] = useState(false);

  const request = async (path, options) => {
    const res = await fetch(API + path, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    return data;
  };

  // ওই তারিখে আগে হাজিরা থাকলে ফর্মে দেখাবে
  const open = async (date) => {
    setBusy(true);
    try {
      const { attendance: a } = await request(
        `/record?email=${encodeURIComponent(email)}&date=${date}`,
      );
      setForm({
        date,
        exists: !!a,
        status: a?.status || "Present",
        checkIn: a ? to24(a.checkIn) : "09:00",
        checkOut: to24(a?.checkOut),
        notes: a?.notes || "",
      });
    } catch (e) {
      alert("লোড হয়নি: " + e.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await request("/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email, name, department }),
      });
      setForm(null);
      alert("✅ হাজিরা সেভ হয়েছে");
    } catch (err) {
      alert("সেভ হয়নি: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const working = form && ["Present", "Late"].includes(form.status);

  return (
    <>
      <button
        type="button"
        disabled={busy || !email}
        onClick={() => open(today())}
        className="text-white text-xs px-3 py-1.5 rounded-lg font-bold disabled:opacity-50"
        style={{ background: "#16a34a" }}
      >
        হাজিরা দিন
      </button>

      {form && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={save}
            className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-4 text-left"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-gray-800">
                {form.exists ? "✏️ হাজিরা এডিট" : "➕ নতুন হাজিরা"}
              </h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="text-gray-500 text-xl"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-sm text-gray-700 mb-1">অবস্থা</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STATUSES.map(([value, label, color]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm({ ...form, status: value })}
                    className="py-2.5 rounded-xl border-2 text-sm font-medium"
                    style={
                      form.status === value
                        ? {
                            background: color,
                            borderColor: color,
                            color: "#fff",
                          }
                        : { borderColor: "#e5e7eb", color: "#4b5563" }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-sm text-gray-700">
              তারিখ *
              <input
                type="date"
                required
                max={today()}
                value={form.date}
                className={input}
                onChange={(e) => e.target.value && open(e.target.value)}
              />
            </label>

            {working && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm text-gray-700">
                  Check-in *
                  <input
                    type="time"
                    required
                    value={form.checkIn}
                    onChange={set("checkIn")}
                    className={input}
                  />
                </label>
                <label className="block text-sm text-gray-700">
                  Check-out
                  <input
                    type="time"
                    value={form.checkOut}
                    onChange={set("checkOut")}
                    className={input}
                  />
                </label>
              </div>
            )}

            <label className="block text-sm text-gray-700">
              নোট (ঐচ্ছিক)
              <textarea
                rows={2}
                value={form.notes}
                onChange={set("notes")}
                placeholder="কোনো অতিরিক্ত তথ্য..."
                className={input}
              />
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="flex-1 py-2.5 rounded-xl border text-gray-700"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-2.5 rounded-xl text-white font-semibold disabled:opacity-50"
                style={{ background: "#0d9488" }}
              >
                {busy
                  ? "অপেক্ষা করুন..."
                  : form.exists
                    ? "আপডেট করুন"
                    : "যোগ করুন"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

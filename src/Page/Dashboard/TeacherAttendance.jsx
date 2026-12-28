// src/Page/Teacher/TeacherAttendance.jsx
import React, { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";

const API = `${import.meta.env?.VITE_API_URL || "https://api.tarbiyahonline.com"}/api/manager/teacher-attendance`;

const STATUSES = [
  ["Present", "✓ উপস্থিত", "bg-emerald-600"],
  ["Late", "⏰ দেরিতে", "bg-amber-500"],
  ["Absent", "✕ অনুপস্থিত", "bg-red-500"],
  ["Leave", "🏖 ছুটি", "bg-blue-500"],
];

// বাংলাদেশের আজকের তারিখ (YYYY-MM-DD)
const todayBD = () =>
  new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

// "09:00 PM" -> "21:00" (time input এর জন্য)
const to24 = (t) => {
  const m = /^(\d{2}):(\d{2}) (AM|PM)$/.exec(t || "");
  if (!m) return "";
  const h = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};

const emptyForm = (date) => ({
  status: "Present",
  date,
  checkIn: "09:00",
  checkOut: "",
  note: "",
});

const request = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("teacherToken") || ""}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Server error (${res.status})`);
  return data;
};

const inputCls =
  "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-teal-500";

// email না দিলে নিজের হাজিরা; দিলে ওই প্রোফাইলের হাজিরা
const TeacherAttendance = ({ email = "", name = "" }) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => emptyForm(todayBD()));
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const needsTime = form.status === "Present" || form.status === "Late";

  // ওই তারিখে আগে হাজিরা থাকলে ফর্মে দেখায় (পরে check-out দেওয়া যায়)
  const load = useCallback(
    async (date) => {
      setForm(emptyForm(date));
      setExists(false);
      setError("");
      setBusy(true);
      try {
        const { record } = await request(
          `${API}?date=${date}&email=${encodeURIComponent(email)}`,
        );
        if (record) {
          setExists(true);
          setForm({
            status: record.status,
            date,
            checkIn: to24(record.checkIn),
            checkOut: to24(record.checkOut),
            note: record.note || "",
          });
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
    },
    [email],
  );

  useEffect(() => {
    if (open) load(todayBD());
  }, [open, load]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (needsTime && !form.checkIn) return setError("Check-in সময় দিন");
    setBusy(true);
    try {
      await request(API, {
        method: "POST",
        body: JSON.stringify({ ...form, email }),
      });
      setOpen(false);
      Swal.fire({
        icon: "success",
        title: "হাজিরা সেভ হয়েছে",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-xs px-4 py-2 rounded-lg font-bold"
      >
        ➕ হাজিরা দিন
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto text-left"
          >
            <div className="flex justify-between items-center px-6 py-5 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-800">
                ➕ {exists ? "হাজিরা আপডেট" : "নতুন হাজিরা"}
                {name && ` — ${name}`}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-2xl text-gray-500"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm text-gray-700 mb-2">অবস্থা</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STATUSES.map(([key, label, color]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => set("status", key)}
                      className={`py-3 rounded-xl text-sm font-semibold border ${
                        form.status === key
                          ? `${color} text-white border-transparent shadow-lg`
                          : "border-gray-200 text-gray-700 hover:bg-gray-50"
                      }`}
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
                  max={todayBD()}
                  value={form.date}
                  onChange={(e) => e.target.value && load(e.target.value)}
                  className={`${inputCls} mt-1`}
                />
                <span className="text-xs text-gray-500">
                  ভবিষ্যতের তারিখ নির্বাচন করা যাবে না
                </span>
              </label>

              {needsTime && (
                <div className="grid grid-cols-2 gap-4">
                  <label className="block text-sm text-gray-700">
                    Check-in *
                    <input
                      type="time"
                      required
                      value={form.checkIn}
                      onChange={(e) => set("checkIn", e.target.value)}
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                  <label className="block text-sm text-gray-700">
                    Check-out
                    <input
                      type="time"
                      value={form.checkOut}
                      onChange={(e) => set("checkOut", e.target.value)}
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                </div>
              )}

              <label className="block text-sm text-gray-700">
                নোট (ঐচ্ছিক)
                <textarea
                  rows={3}
                  value={form.note}
                  onChange={(e) => set("note", e.target.value)}
                  placeholder="কোনো অতিরিক্ত তথ্য..."
                  className={`${inputCls} mt-1`}
                />
              </label>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="py-3 rounded-xl border border-gray-200 text-gray-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="py-3 rounded-xl font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-600 disabled:opacity-50"
                >
                  {busy
                    ? "অপেক্ষা করুন..."
                    : exists
                      ? "আপডেট করুন"
                      : "যোগ করুন"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default TeacherAttendance;

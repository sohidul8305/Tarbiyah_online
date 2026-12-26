import { useCallback, useEffect, useState } from "react";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const BN = {
  Sat: "শনি",
  Sun: "রবি",
  Mon: "সোম",
  Tue: "মঙ্গল",
  Wed: "বুধ",
  Thu: "বৃহঃ",
  Fri: "শুক্র",
};
const bn = (v) => String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const t12 = (t) => {
  const [h, m] = t.split(":").map(Number);
  return `${bn(h % 12 || 12)}:${bn(String(m).padStart(2, "0"))} ${h < 12 ? "AM" : "PM"}`;
};
const t24 = (s) => {
  const m = String(s || "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return "";
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};
const dur = (n) =>
  [
    [Math.floor(n / 1440), "দিন"],
    [Math.floor((n % 1440) / 60), "ঘণ্টা"],
    [n % 60, "মিনিট"],
  ]
    .filter(([v]) => v)
    .map(([v, l]) => `${bn(v)} ${l}`)
    .join(" ");

const box = "bg-white border border-[#dcdfec] rounded-xl p-3";
const btn = "px-3 py-2 rounded-lg border border-[#dcdfec] bg-white text-sm";
const primary =
  "px-3 py-2 rounded-lg bg-[#211f6b] text-white text-sm disabled:opacity-50";
const field = "border border-[#dcdfec] rounded-lg px-2 py-1.5 text-sm bg-white";

export default function DutyBoard({ api }) {
  const [data, setData] = useState({
    employees: [],
    shifts: [],
    attendance: [],
  });
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [edit, setEdit] = useState(null); // schedule editor
  const [att, setAtt] = useState(null); // attendance time editor
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    try {
      const d = await api("/duty");
      if (d) setData(d);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [api]);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      load();
      tick((n) => n + 1);
    }, 15000);
    return () => clearInterval(id);
  }, [load]);

  const send = async (path, method, body) => {
    setBusy(true);
    try {
      await api(path, { method, body: body && JSON.stringify(body) });
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  // ঢাকার বর্তমান সময়
  const bd = new Date(Date.now() + 6 * 3600000);
  const today = bd.getUTCDay(); // 0 = Sun
  const todayKey = DAYS[(today + 1) % 7];
  const nowM = bd.getUTCHours() * 60 + bd.getUTCMinutes();

  const { employees, shifts, attendance } = data;
  const byId = Object.fromEntries(employees.map((e) => [e._id, e]));
  const record = Object.fromEntries(attendance.map((a) => [a.employeeDbId, a]));
  const shiftsOf = (id, day) =>
    shifts
      .filter((s) => s.employeeDbId === id && s.day === day)
      .sort((a, b) => a.time.localeCompare(b.time));

  const active = [];
  const upcoming = [];
  for (let offset = 0; offset < 7; offset++) {
    const day = DAYS[(today + 1 + offset) % 7];
    shifts
      .filter((s) => s.day === day && byId[s.employeeDbId])
      .forEach((s) => {
        const start = offset * 1440 + mins(s.time);
        const end = offset * 1440 + mins(s.endTime);
        if (start <= nowM && nowM < end)
          active.push({ ...s, left: end - nowM });
        else if (start > nowM) upcoming.push({ ...s, wait: start - nowM });
      });
  }
  upcoming.sort((a, b) => a.wait - b.wait);

  const roles = [...new Set(employees.map((e) => e.role).filter(Boolean))];
  const hasShift = (id) => shifts.some((s) => s.employeeDbId === id);
  const list = employees.filter(
    (e) =>
      hasShift(e._id) &&
      (!role || e.role === role) &&
      e.name.toLowerCase().includes(q.toLowerCase()),
  );

  const openEditor = (id) =>
    setEdit({
      id,
      dutyTitle: byId[id]?.dutyTitle || "",
      shifts: shifts
        .filter((s) => s.employeeDbId === id)
        .map(({ day, time, endTime }) => ({ day, time, endTime })),
    });

  const changeShift = (i, patch) =>
    setEdit((f) => ({
      ...f,
      shifts: f.shifts.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    }));

  const saveSchedule = async () => {
    const { id, dutyTitle, shifts: rows } = edit;
    if (await send(`/duty/schedule/${id}`, "PUT", { dutyTitle, shifts: rows }))
      setEdit(null);
  };

  const backup = () => {
    const rows = employees
      .filter((e) => hasShift(e._id))
      .map((e) => ({
        id: e._id,
        name: e.name,
        dutyTitle: e.dutyTitle,
        shifts: shifts
          .filter((s) => s.employeeDbId === e._id)
          .map(({ day, time, endTime }) => ({ day, time, endTime })),
      }));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
    );
    a.download = `duty-backup-${bd.toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const restore = async (file) => {
    if (!file) return;
    try {
      const rows = JSON.parse(await file.text());
      if (
        !Array.isArray(rows) ||
        !rows.every((r) => r.id && Array.isArray(r.shifts))
      )
        throw new Error("এই ব্যাকআপ ফাইলের ফরম্যাট মিলছে না");
      if (
        !window.confirm(`${rows.length} জনের শিডিউল বদলে যাবে। চালিয়ে যাবেন?`)
      )
        return;
      setNote("");
      for (const r of rows)
        if (!(await send(`/duty/schedule/${r.id}`, "PUT", r))) return;
      setNote(`${bn(rows.length)} জন স্টাফের তথ্য ফিরে এসেছে।`);
    } catch (e) {
      setError(e.message);
    }
  };

  const Name = ({ id }) => (
    <p>
      <b className="text-[#14123f]">{byId[id]?.name}</b>{" "}
      <span className="text-sm text-gray-500">{byId[id]?.role}</span>
    </p>
  );

  const badge = (id) => {
    const r = record[id];
    if (!r?.checkIn)
      return (
        <button
          className={btn}
          disabled={busy}
          onClick={() => send(`/duty/attendance/${id}`, "POST")}
        >
          হাজিরা দিন
        </button>
      );
    return (
      <span className="px-3 py-2 rounded-lg bg-[#2457a8] text-white text-sm text-center">
        {r.checkOut ? `চলে গেছেন ${r.checkOut}` : `✓ উপস্থিত`}
      </span>
    );
  };

  return (
    <div
      className="max-w-4xl mx-auto space-y-3 mb-8 p-3 sm:p-4 rounded-2xl bg-[#f4f5fb]"
      style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
    >
      <div className="flex items-center gap-4 bg-white rounded-2xl border-b-4 border-[#b01e28] px-5 py-4">
        <img src={logo} alt="" className="h-20 w-auto" />
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#211f6b]">
            তারবিয়াহ অনলাইন মাদ্রাসা
          </h2>
          <p className="text-gray-600">
            {bd.toLocaleDateString("bn-BD", {
              weekday: "long",
              timeZone: "UTC",
            })}
            , {t12(bd.toISOString().slice(11, 16))} (ঢাকা)
          </p>
        </div>
      </div>
      <p className="text-sm text-gray-600">
        তথ্য সার্ভারে সেভ হয়। নিয়মিত ব্যাকআপ নিন।
      </p>
      {error && (
        <p className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{error}</p>
      )}

      <h3 className="font-bold text-lg">
        এখন ডিউটি চলছে ({bn(active.length)} জন)
      </h3>
      {!active.length && (
        <p className="text-sm text-gray-500">এখন কারো ডিউটি নেই।</p>
      )}
      {active.map((s) => (
        <div
          key={s._id}
          className={`${box} border-l-4 !border-l-[#2457a8] flex justify-between items-center gap-3`}
        >
          <div>
            <Name id={s.employeeDbId} />
            <p className="text-sm text-gray-600">
              {t12(s.time)} – {t12(s.endTime)} · শেষ হতে {dur(s.left)}
            </p>
          </div>
          {badge(s.employeeDbId)}
        </div>
      ))}

      <h3 className="font-bold text-lg pt-3">পরবর্তী ডিউটি</h3>
      {upcoming.slice(0, 5).map((s) => (
        <div key={s._id} className={`${box} border-l-4 !border-l-[#b01e28]`}>
          <Name id={s.employeeDbId} />
          <p className="text-sm text-gray-600">
            {t12(s.time)} – {t12(s.endTime)} · {dur(s.wait)} পর শুরু
          </p>
        </div>
      ))}

      {attendance.length > 0 && (
        <h3 className="font-bold text-lg pt-3">আজকের হাজিরা</h3>
      )}
      {attendance.map((a) => (
        <div
          key={a._id}
          className={`${box} flex flex-wrap justify-between items-center gap-2`}
        >
          <div className="text-sm">
            <b>{a.name || byId[a.employeeDbId]?.name}</b>
            <p className="text-gray-600">
              প্রবেশ: {a.checkIn || "—"}, প্রস্থান: {a.checkOut || "—"} (
              {a.status})
            </p>
          </div>
          {att?._id === a._id ? (
            <div className="flex flex-wrap gap-2 items-center">
              {["checkIn", "checkOut"].map((k) => (
                <input
                  key={k}
                  type="time"
                  aria-label={k}
                  className={field}
                  value={att[k]}
                  onChange={(e) => setAtt({ ...att, [k]: e.target.value })}
                />
              ))}
              <button
                className={primary}
                disabled={busy}
                onClick={async () =>
                  (await send(`/duty/attendance/${a._id}`, "PUT", att)) &&
                  setAtt(null)
                }
              >
                সেভ
              </button>
              <button className={btn} onClick={() => setAtt(null)}>
                বাতিল
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                className={btn}
                onClick={() =>
                  setAtt({
                    _id: a._id,
                    checkIn: t24(a.checkIn),
                    checkOut: t24(a.checkOut),
                  })
                }
              >
                সম্পাদনা
              </button>
              <button
                className={`${btn} text-red-600`}
                onClick={() =>
                  window.confirm("হাজিরা মুছে ফেলবেন?") &&
                  send(`/duty/attendance/${a._id}`, "DELETE")
                }
              >
                মুছুন
              </button>
            </div>
          )}
        </div>
      ))}

      <h3 className="font-bold text-lg pt-3">ডেটা ব্যাকআপ</h3>
      <div className={`${box} flex flex-wrap gap-2`}>
        <p className="w-full text-sm text-gray-600">
          নতুন তথ্য যোগ বা পরিবর্তনের পর ব্যাকআপ নিন। ফাইলটি Google Drive-এ
          রাখুন।
        </p>
        <button className={primary} onClick={backup}>
          ব্যাকআপ ডাউনলোড
        </button>
        <label className={`${btn} cursor-pointer`}>
          ব্যাকআপ ফিরিয়ে আনুন
          <input
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              restore(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {note && <p className="w-full text-sm text-gray-600">{note}</p>}
      </div>

      <div className="flex justify-between items-center gap-2 pt-3">
        <h3 className="font-bold text-lg">সকল স্টাফ</h3>
        <select
          className={primary}
          value=""
          onChange={(e) => e.target.value && openEditor(e.target.value)}
        >
          <option value="">+ নতুন যোগ করুন</option>
          {employees
            .filter((e) => !hasShift(e._id))
            .map((e) => (
              <option key={e._id} value={e._id}>
                {e.name}
              </option>
            ))}
        </select>
      </div>
      <div className="flex gap-2">
        <input
          className={`${field} flex-1 min-w-0`}
          placeholder="নাম খুঁজুন"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className={field}
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="">সব বিভাগ</option>
          {roles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>

      {list.map((e) => (
        <div key={e._id} className={box}>
          <div className="flex justify-between gap-2">
            <Name id={e._id} />
            <button className={btn} onClick={() => openEditor(e._id)}>
              সম্পাদনা
            </button>
          </div>
          <p className="text-sm my-1">{e.dutyTitle}</p>
          {DAYS.map((d) => (
            <p
              key={d}
              className={`text-xs text-gray-600 px-1 py-0.5 ${d === todayKey ? "bg-[#f4f5fb] font-semibold" : ""}`}
            >
              <b>{BN[d]}</b>{" "}
              {shiftsOf(e._id, d)
                .map((s) => `${t12(s.time)} – ${t12(s.endTime)}`)
                .join(", ") || "বন্ধ"}
            </p>
          ))}
          <div className="relative h-2 mt-2 rounded bg-[#dcdfec]">
            {shiftsOf(e._id, todayKey).map((s) => (
              <span
                key={s._id}
                className="absolute h-full bg-[#2457a8]"
                style={{
                  left: `${mins(s.time) / 14.4}%`,
                  width: `${(mins(s.endTime) - mins(s.time)) / 14.4}%`,
                }}
              />
            ))}
            <span
              className="absolute h-full w-0.5 bg-[#b01e28]"
              style={{ left: `${nowM / 14.4}%` }}
            />
          </div>
        </div>
      ))}

      {edit && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-4 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3">
            <h3 className="font-bold">{byId[edit.id]?.name} এর শিডিউল</h3>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <input
              className={`${field} w-full`}
              placeholder="কাজের বিবরণ"
              value={edit.dutyTitle}
              onChange={(e) => setEdit({ ...edit, dutyTitle: e.target.value })}
            />
            {edit.shifts.map((s, i) => (
              <div key={i} className="flex flex-wrap gap-2 items-center">
                <select
                  className={field}
                  value={s.day}
                  onChange={(e) => changeShift(i, { day: e.target.value })}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {BN[d]}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  className={field}
                  value={s.time}
                  onChange={(e) => changeShift(i, { time: e.target.value })}
                />
                <input
                  type="time"
                  className={field}
                  value={s.endTime}
                  onChange={(e) => changeShift(i, { endTime: e.target.value })}
                />
                <button
                  className="text-red-600"
                  aria-label="শিফট মুছুন"
                  onClick={() =>
                    setEdit({
                      ...edit,
                      shifts: edit.shifts.filter((_, j) => j !== i),
                    })
                  }
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              className={btn}
              onClick={() =>
                setEdit({
                  ...edit,
                  shifts: [
                    ...edit.shifts,
                    { day: todayKey, time: "09:00", endTime: "17:00" },
                  ],
                })
              }
            >
              + শিফট যোগ
            </button>
            <div className="flex gap-2">
              <button
                className={primary}
                disabled={busy}
                onClick={saveSchedule}
              >
                সেভ করুন
              </button>
              <button className={btn} onClick={() => setEdit(null)}>
                বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

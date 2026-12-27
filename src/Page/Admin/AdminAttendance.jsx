import { useEffect, useState } from "react";

const API = "https://api.tarbiyahonline.com/api/admin-attendance";

export default function AdminAttendance({ email, name, department }) {
  const [rec, setRec] = useState(null);
  const [busy, setBusy] = useState(false);

  const call = async (path, body) => {
    setBusy(true);
    try {
      const res = await fetch(
        API + path,
        body && {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setRec(data.attendance);
    } catch (e) {
      if (body) alert("হাজিরা হয়নি: " + e.message);
      else console.error(e);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (email) call(`/today?email=${encodeURIComponent(email)}`);
  }, [email]);

  const cls = "text-white text-xs px-3 py-1.5 rounded-lg font-bold";

  return (
    <div className="flex items-center gap-2 text-xs">
      {rec?.checkIn && (
        <span>
          In: {rec.checkIn} {rec.checkOut && `| Out: ${rec.checkOut}`}
        </span>
      )}
      {!rec?.checkIn && (
        <button
          disabled={busy}
          className={cls}
          style={{ background: "#16a34a" }}
          onClick={() => call("/check-in", { email, name, department })}
        >
          হাজিরা দিন
        </button>
      )}
      {rec?.checkIn && !rec.checkOut && (
        <button
          disabled={busy}
          className={cls}
          style={{ background: "#ea580c" }}
          onClick={() => call("/check-out", { email })}
        >
          Check-out
        </button>
      )}
    </div>
  );
}

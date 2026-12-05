import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

// VITE_API_URL না থাকলে লোকাল ব্যাকএন্ডে (পোর্ট 5000) রিকোয়েস্ট যাবে
const API = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(
  /\/+$/,
  "",
);

// ---------- টোকেন (ManagerLogin.jsx এর সাথে একই key) ----------
const TOKEN_KEY = "manager_token";
const getManagerToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
const clearManagerToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
};

const MENU = [
  { key: "overview", label: "Overview" },
  { key: "manager", label: "Manager Profile" },
  { key: "chairman", label: "Chairman Profile" },
  { key: "teacher", label: "Teacher Salary" },
  { key: "employee", label: "Employee Salary" },
];

const taka = (n) => `৳ ${Number(n || 0).toLocaleString("en-BD")}`;
const net = (s) =>
  Number(s.amount || 0) + Number(s.bonus || 0) - Number(s.deduction || 0);
const currentMonth = () => new Date().toISOString().slice(0, 7);

// ---------- API helper (টোকেনসহ) ----------
async function api(path, options = {}) {
  const res = await fetch(`${API}/api/manager${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getManagerToken()}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    const err = new Error("Session expired");
    err.code = 401;
    throw err;
  }
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

// ---------- ছোট UI অংশ ----------
const Stat = ({ label, value, tone = "text-[#004d5a]" }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <p className="text-sm text-gray-500">{label}</p>
    <p className={`mt-1 text-xl sm:text-2xl font-bold ${tone}`}>{value}</p>
  </div>
);

const Avatar = ({ name, photo, size = "w-24 h-24" }) =>
  photo ? (
    <img
      src={photo}
      alt={name}
      className={`${size} rounded-full object-cover`}
    />
  ) : (
    <div
      className={`${size} rounded-full bg-[#004d5a] text-white flex items-center justify-center text-3xl font-bold`}
    >
      {(name || "?").trim().charAt(0).toUpperCase()}
    </div>
  );

const ProfileCard = ({ title, person }) => {
  if (!person)
    return (
      <p className="text-gray-500">
        No {title.toLowerCase()} information found.
      </p>
    );

  const rows = [
    ["Email", person.email],
    ["Phone", person.phone],
    ["Designation", person.designation],
    ["Address", person.address],
    [
      "Joined",
      person.joinedAt && new Date(person.joinedAt).toLocaleDateString(),
    ],
  ].filter(([, v]) => v);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden max-w-3xl">
      <div className="bg-[#004d5a] h-20 sm:h-24" />
      <div className="px-4 sm:px-8 pb-8">
        <div className="-mt-12 flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="ring-4 ring-white rounded-full w-fit">
            <Avatar name={person.name} photo={person.photo} />
          </div>
          <div className="sm:pb-2">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
              {person.name}
            </h2>
            <p className="text-[#006b7a] font-medium">{title}</p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {rows.map(([k, v]) => (
            <div key={k} className="border-b border-gray-100 pb-3 min-w-0">
              <dt className="text-sm text-gray-500">{k}</dt>
              <dd className="font-medium text-gray-900 break-words">{v}</dd>
            </div>
          ))}
        </dl>

        {person.message && (
          <p className="mt-6 text-gray-600 leading-relaxed">{person.message}</p>
        )}
      </div>
    </div>
  );
};

// ---------- প্রোফাইল ফর্ম (Create / Update) ----------
const EMPTY_PROFILE = {
  name: "",
  email: "",
  phone: "",
  designation: "",
  address: "",
  photo: "",
  message: "",
  joinedAt: "",
};

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]";

const ProfileForm = ({ title, initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    ...EMPTY_PROFILE,
    ...(initial || {}),
    joinedAt: initial?.joinedAt ? String(initial.joinedAt).slice(0, 10) : "",
  }));
  const [formError, setFormError] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setFormError("Photo must be smaller than 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photo: reader.result }));
    reader.readAsDataURL(file);
  };

  const submit = (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Name is required.");
      return;
    }
    const payload = { ...form };
    delete payload._id;
    delete payload.role;
    delete payload.createdAt;
    delete payload.updatedAt;
    onSave(payload);
  };

  const fields = [
    ["name", "Full name *", "text"],
    ["email", "Email", "email"],
    ["phone", "Phone", "tel"],
    ["designation", "Designation", "text"],
    ["joinedAt", "Joined date", "date"],
    ["address", "Address", "text"],
  ];

  return (
    <form
      onSubmit={submit}
      className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 max-w-3xl space-y-5"
    >
      <h2 className="text-lg font-bold text-[#004d5a]">
        {initial ? `Edit ${title} profile` : `Create ${title} profile`}
      </h2>

      {formError && (
        <div
          role="alert"
          className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg"
        >
          {formError}
        </div>
      )}

      <div className="flex items-center gap-4">
        <Avatar name={form.name} photo={form.photo} size="w-20 h-20" />
        <div className="space-y-1">
          <label className="inline-block cursor-pointer text-sm font-semibold text-[#004d5a] hover:underline">
            Upload photo
            <input
              type="file"
              accept="image/*"
              onChange={handlePhoto}
              className="hidden"
            />
          </label>
          {form.photo && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, photo: "" }))}
              className="block text-xs text-red-600 hover:underline"
            >
              Remove photo
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map(([k, label, type]) => (
          <div key={k}>
            <label
              htmlFor={`pf-${k}`}
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              {label}
            </label>
            <input
              id={`pf-${k}`}
              type={type}
              value={form[k] || ""}
              onChange={set(k)}
              className={inputCls}
            />
          </div>
        ))}
      </div>

      <div>
        <label
          htmlFor="pf-message"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Message / Bio
        </label>
        <textarea
          id="pf-message"
          rows={4}
          value={form.message || ""}
          onChange={set("message")}
          className={inputCls}
        />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="bg-[#004d5a] text-white font-semibold px-5 py-2 rounded-lg hover:bg-[#003842] disabled:opacity-60"
        >
          {saving ? "Saving..." : initial ? "Update profile" : "Create profile"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-5 py-2 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

// ---------- প্রোফাইল সেকশন (দেখা / তৈরি / এডিট / ডিলিট) ----------
const ProfileSection = ({ role, title, person, onSave, onDelete, saving }) => {
  const [mode, setMode] = useState("view"); // view | form

  if (mode === "form") {
    return (
      <ProfileForm
        title={title}
        initial={person}
        saving={saving}
        onCancel={() => setMode("view")}
        onSave={async (data) => {
          const ok = await onSave(role, data, !!person);
          if (ok) setMode("view");
        }}
      />
    );
  }

  if (!person) {
    return (
      <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center max-w-3xl">
        <p className="text-gray-500">No {title.toLowerCase()} profile yet.</p>
        <button
          onClick={() => setMode("form")}
          className="mt-4 bg-[#004d5a] text-white font-semibold px-5 py-2 rounded-lg hover:bg-[#003842]"
        >
          + Create {title} profile
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ProfileCard title={title} person={person} />
      <div className="flex gap-3">
        <button
          onClick={() => setMode("form")}
          className="bg-[#004d5a] text-white font-semibold px-5 py-2 rounded-lg hover:bg-[#003842]"
        >
          Edit profile
        </button>
        <button
          onClick={() => onDelete(role, title)}
          disabled={saving}
          className="px-5 py-2 rounded-lg border border-red-300 text-red-700 font-semibold hover:bg-red-50 disabled:opacity-60"
        >
          {saving ? "Deleting..." : "Delete profile"}
        </button>
      </div>
    </div>
  );
};

const StatusBadge = ({ status }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      status === "paid"
        ? "bg-green-100 text-green-800"
        : "bg-amber-100 text-amber-800"
    }`}
  >
    {status === "paid" ? "Paid" : "Due"}
  </span>
);

// ---------- স্যালারি সেকশন (Teacher / Employee) ----------
const SalarySection = ({ title, rows, month, setMonth, onPay, payingId }) => {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  const list = useMemo(
    () =>
      rows.filter(
        (r) =>
          (filter === "all" || r.status === filter) &&
          `${r.name} ${r.designation || ""}`
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [rows, q, filter],
  );

  const total = rows.reduce((a, r) => a + net(r), 0);
  const paid = rows
    .filter((r) => r.status === "paid")
    .reduce((a, r) => a + net(r), 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label={`Total ${title}`} value={taka(total)} />
        <Stat label="Paid" value={taka(paid)} tone="text-green-700" />
        <Stat label="Due" value={taka(total - paid)} tone="text-amber-700" />
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          aria-label="Month"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or designation"
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Status filter"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
        >
          <option value="all">All status</option>
          <option value="paid">Paid</option>
          <option value="due">Due</option>
        </select>
      </div>

      {list.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
          No salary records for this month.
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold text-right">Salary</th>
                  <th className="px-4 py-3 font-semibold text-right">Bonus</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Deduction
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Net</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {list.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {r.name}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {r.designation || "-"}
                    </td>
                    <td className="px-4 py-3 text-right">{taka(r.amount)}</td>
                    <td className="px-4 py-3 text-right">{taka(r.bonus)}</td>
                    <td className="px-4 py-3 text-right">
                      {taka(r.deduction)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {taka(net(r))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status !== "paid" && (
                        <button
                          onClick={() => onPay(r._id)}
                          disabled={payingId === r._id}
                          className="text-[#004d5a] font-semibold hover:underline disabled:opacity-50"
                        >
                          {payingId === r._id ? "Saving..." : "Mark as paid"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {list.map((r) => (
              <div
                key={r._id}
                className="bg-white rounded-xl border border-gray-200 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {r.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {r.designation || "-"}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-gray-500">Salary</dt>
                    <dd>{taka(r.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Bonus</dt>
                    <dd>{taka(r.bonus)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Deduction</dt>
                    <dd>{taka(r.deduction)}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-center justify-between">
                  <p className="font-bold text-[#004d5a]">Net {taka(net(r))}</p>
                  {r.status !== "paid" && (
                    <button
                      onClick={() => onPay(r._id)}
                      disabled={payingId === r._id}
                      className="bg-[#004d5a] text-white text-sm font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
                    >
                      {payingId === r._id ? "Saving..." : "Mark as paid"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ---------- মূল ড্যাশবোর্ড ----------
const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profiles, setProfiles] = useState({ manager: null, chairman: null });
  const [month, setMonth] = useState(currentMonth());
  const [teachers, setTeachers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payingId, setPayingId] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [notice, setNotice] = useState("");

  // লগআউট → হোম পেজ
  const logout = useCallback(() => {
    clearManagerToken();
    navigate("/", { replace: true });
  }, [navigate]);

  // সেশন শেষ (401) → আবার লগইন পেজ
  const handleError = useCallback(
    (err) => {
      if (err.code === 401) {
        clearManagerToken();
        navigate("/manager-login", { replace: true });
      } else {
        setError(err.message);
      }
    },
    [navigate],
  );

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  // প্রোফাইল (একবার)
  useEffect(() => {
    api("/profile")
      .then((d) =>
        setProfiles({
          manager: d.manager || null,
          chairman: d.chairman || null,
        }),
      )
      .catch(handleError);
  }, [handleError]);

  // প্রোফাইল Create / Update
  const saveProfile = async (role, data, exists) => {
    setSavingProfile(true);
    setError("");
    try {
      const { profile } = await api(`/profile/${role}`, {
        method: exists ? "PUT" : "POST",
        body: JSON.stringify(data),
      });
      setProfiles((p) => ({ ...p, [role]: profile }));
      flash(exists ? "Profile updated." : "Profile created.");
      return true;
    } catch (err) {
      handleError(err);
      return false;
    } finally {
      setSavingProfile(false);
    }
  };

  // প্রোফাইল Delete
  const deleteProfile = async (role, title) => {
    if (!window.confirm(`Delete the ${title} profile? This cannot be undone.`))
      return;
    setSavingProfile(true);
    setError("");
    try {
      await api(`/profile/${role}`, { method: "DELETE" });
      setProfiles((p) => ({ ...p, [role]: null }));
      flash("Profile deleted.");
    } catch (err) {
      handleError(err);
    } finally {
      setSavingProfile(false);
    }
  };

  // স্যালারি (মাস বদলালে)
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    Promise.all([
      api(`/salaries?type=teacher&month=${month}`),
      api(`/salaries?type=employee&month=${month}`),
    ])
      .then(([t, e]) => {
        if (!alive) return;
        setTeachers(t.items || []);
        setEmployees(e.items || []);
      })
      .catch((err) => alive && handleError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month, handleError]);

  const markPaid = async (id) => {
    setPayingId(id);
    try {
      const { item } = await api(`/salaries/${id}/pay`, {
        method: "PATCH",
        body: JSON.stringify({ month }),
      });
      const upd = (list) => list.map((r) => (r._id === id ? item : r));
      setTeachers(upd);
      setEmployees(upd);
    } catch (err) {
      handleError(err);
    } finally {
      setPayingId(null);
    }
  };

  const sum = (rows, status) =>
    rows
      .filter((r) => !status || r.status === status)
      .reduce((a, r) => a + net(r), 0);

  const go = (key) => {
    setTab(key);
    setMenuOpen(false);
  };

  const current = MENU.find((m) => m.key === tab);

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      {/* Mobile overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#004d5a] text-white flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-4 border-b border-white/10">
          <Link to="/" className="inline-block bg-white rounded-md px-2 py-1">
            <img src={logo} alt="Tarbiyah logo" className="h-9 w-auto" />
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {MENU.map((m) => (
            <button
              key={m.key}
              onClick={() => go(m.key)}
              aria-current={tab === m.key ? "page" : undefined}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                tab === m.key
                  ? "bg-white text-[#004d5a]"
                  : "text-teal-50 hover:bg-white/10"
              }`}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button
            onClick={logout}
            className="w-full px-3 py-2.5 rounded-lg text-sm font-semibold bg-white/10 hover:bg-white/20 transition"
          >
            Log out
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            onClick={() => setMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-gray-100"
            aria-label="Open menu"
          >
            <svg
              className="w-6 h-6 text-[#004d5a]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <h1 className="text-lg sm:text-xl font-bold text-[#004d5a] flex-1 truncate">
            {current.label}
          </h1>
          {profiles.manager && (
            <button
              onClick={() => go("manager")}
              className="flex items-center gap-2 rounded-full hover:bg-gray-100 pr-3"
            >
              <Avatar
                name={profiles.manager.name}
                photo={profiles.manager.photo}
                size="w-9 h-9"
              />
              <span className="hidden sm:block text-sm font-medium text-gray-700">
                {profiles.manager.name}
              </span>
            </button>
          )}
        </header>

        <main className="p-4 sm:p-6 space-y-5">
          {notice && (
            <div
              role="status"
              className="text-sm text-green-800 bg-green-50 border border-green-200 px-3 py-2 rounded-lg"
            >
              {notice}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg"
            >
              {error}
            </div>
          )}

          {tab === "overview" && (
            <>
              <div className="flex items-center gap-3">
                <label htmlFor="ov-month" className="text-sm text-gray-600">
                  Month
                </label>
                <input
                  id="ov-month"
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
                />
              </div>
              {loading ? (
                <p className="text-gray-500">Loading...</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                    <Stat label="Teacher salary" value={taka(sum(teachers))} />
                    <Stat
                      label="Employee salary"
                      value={taka(sum(employees))}
                    />
                    <Stat
                      label="Total paid"
                      value={taka(
                        sum(teachers, "paid") + sum(employees, "paid"),
                      )}
                      tone="text-green-700"
                    />
                    <Stat
                      label="Total due"
                      value={taka(sum(teachers, "due") + sum(employees, "due"))}
                      tone="text-amber-700"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      onClick={() => go("teacher")}
                      className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-[#006b7a] transition"
                    >
                      <p className="font-semibold text-[#004d5a]">
                        Teacher salary
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {teachers.length} records,{" "}
                        {teachers.filter((r) => r.status !== "paid").length} due
                      </p>
                    </button>
                    <button
                      onClick={() => go("employee")}
                      className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-[#006b7a] transition"
                    >
                      <p className="font-semibold text-[#004d5a]">
                        Employee salary
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {employees.length} records,{" "}
                        {employees.filter((r) => r.status !== "paid").length}{" "}
                        due
                      </p>
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {tab === "manager" && (
            <ProfileSection
              key="manager"
              role="manager"
              title="Manager"
              person={profiles.manager}
              onSave={saveProfile}
              onDelete={deleteProfile}
              saving={savingProfile}
            />
          )}
          {tab === "chairman" && (
            <ProfileSection
              key="chairman"
              role="chairman"
              title="Chairman"
              person={profiles.chairman}
              onSave={saveProfile}
              onDelete={deleteProfile}
              saving={savingProfile}
            />
          )}

          {tab === "teacher" && (
            <SalarySection
              title="teacher salary"
              rows={teachers}
              month={month}
              setMonth={setMonth}
              onPay={markPaid}
              payingId={payingId}
            />
          )}
          {tab === "employee" && (
            <SalarySection
              title="employee salary"
              rows={employees}
              month={month}
              setMonth={setMonth}
              onPay={markPaid}
              payingId={payingId}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default ManagerDashboard;

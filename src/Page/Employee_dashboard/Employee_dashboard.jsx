import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "https://api.tarbiyahonline.com";

// ═══════════════════════════════════════════════════════════
// ICONS
// ═══════════════════════════════════════════════════════════
const Icon = ({ name, className = "w-5 h-5" }) => {
  const icons = {
    home: <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </>
    ),
    user: (
      <>
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
    menu: (
      <>
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </>
    ),
    x: (
      <>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </>
    ),
    moon: <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />,
    logout: (
      <>
        <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </>
    ),
    checkCircle: (
      <>
        <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </>
    ),
    alertCircle: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </>
    ),
    trendingUp: (
      <>
        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
        <polyline points="17 6 23 6 23 12" />
      </>
    ),
    briefcase: (
      <>
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
      </>
    ),
    coffee: (
      <>
        <path d="M18 8h1a4 4 0 010 8h-1" />
        <path d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z" />
        <line x1="6" y1="1" x2="6" y2="4" />
        <line x1="10" y1="1" x2="10" y2="4" />
        <line x1="14" y1="1" x2="14" y2="4" />
      </>
    ),
    plus: (
      <>
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </>
    ),
    trash: (
      <>
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </>
    ),
    edit: (
      <>
        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
      </>
    ),
    lock: (
      <>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0110 0v4" />
      </>
    ),
    eye: (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    eyeOff: (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ),
  };
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
};

// ═══════════════════════════════════════════════════════════
// TIME HELPERS
// ═══════════════════════════════════════════════════════════
function to24Hour(str) {
  if (!str) return "";
  const m = String(str).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return "";
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ap = m[3].toUpperCase();
  if (ap === "PM" && h !== 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${min}`;
}

function to12Hour(str) {
  if (!str) return "";
  const parts = String(str).split(":");
  if (parts.length !== 2) return "";
  let h = parseInt(parts[0], 10);
  const min = parts[1];
  if (isNaN(h)) return "";
  const ap = h >= 12 ? "PM" : "AM";
  if (h === 0) h = 12;
  else if (h > 12) h = h - 12;
  return `${String(h).padStart(2, "0")}:${min} ${ap}`;
}

// ═══════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [now, setNow] = useState(new Date());
  const [historyFilter, setHistoryFilter] = useState("All");
  const [historySearch, setHistorySearch] = useState("");
  const [leaveForm, setLeaveForm] = useState({
    type: "Casual",
    fromDate: "",
    toDate: "",
    reason: "",
  });

  // NEW: Edit states
  const [editAttendance, setEditAttendance] = useState(null);
  const [editRecord, setEditRecord] = useState(null); // সরাসরি হাজিরা যোগ/এডিট
  const [editLeave, setEditLeave] = useState(null);
  const [editProfile, setEditProfile] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [holidays, setHolidays] = useState([]);

  const token = localStorage.getItem("employeeToken");

  useEffect(() => {
    const saved = localStorage.getItem("employeeDarkMode") === "true";
    setDarkMode(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem("employeeDarkMode", darkMode);
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("employeeToken");
    navigate("/employee-login", { replace: true });
  }, [navigate]);

  const apiFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(`${API}${url}`, {
        ...options,
        headers: {
          ...(options.body instanceof FormData
            ? {}
            : { "Content-Type": "application/json" }),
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
    [token, logout],
  );

  const reloadSilently = useRef(null);
  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setError("");
        const month = new Date(Date.now() + 6 * 3600000)
          .toISOString()
          .slice(0, 7);
        const [meRes, statsRes, todayRes, histRes, leaveRes] =
          await Promise.all([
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
        // নতুন feature এর সমস্যা হলেও মূল dashboard চলবে
        apiFetch("/api/employee/x/holidays")
          .then((d) => setHolidays(d.items))
          .catch(() => {});
      } catch (e) {
        if (e.message !== "Session expired") setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [apiFetch],
  );

  reloadSilently.current = () => loadAll(true);
  const onDataChange = useCallback(() => reloadSilently.current?.(), []);

  useEffect(() => {
    if (!token) {
      navigate("/employee-login", { replace: true });
      return;
    }
    loadAll();
  }, [token, navigate, loadAll]);

  // ---------- Actions ----------
  const handleCheckIn = async () => {
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/attendance/check-in", {
        method: "POST",
        body: JSON.stringify({}),
      });
      showToast("✅ Check-in সফল হয়েছে!");
      await loadAll(true);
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
      await loadAll(true);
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
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelLeave = async (id) => {
    if (!window.confirm("এই ছুটির আবেদন মুছে ফেলতে চান?")) return;
    try {
      setActionLoading(true);
      await apiFetch(`/api/employee/leave/${id}`, { method: "DELETE" });
      showToast("🗑 ছুটির আবেদন বাতিল হয়েছে");
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  // ---------- Attendance add / edit / delete ----------
  const handleSaveRecord = async (data) => {
    try {
      setActionLoading(true);
      const id = editRecord._id;
      await apiFetch(`/api/employee/attendance${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(data),
      });
      showToast("✅ হাজিরা সেভ হয়েছে");
      setEditRecord(null);
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRecord = async (id) => {
    if (!window.confirm("এই হাজিরা মুছে ফেলবেন?")) return;
    try {
      setActionLoading(true);
      await apiFetch(`/api/employee/attendance/${id}`, { method: "DELETE" });
      showToast("🗑 হাজিরা মুছে ফেলা হয়েছে");
      setEditRecord(null);
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleImageDelete = async () => {
    if (!window.confirm("প্রোফাইল ছবি মুছে ফেলবেন?")) return;
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/profile/image", { method: "DELETE" });
      showToast("🗑 ছবি মুছে ফেলা হয়েছে");
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  // ---------- NEW: Edit Handlers ----------
  const handleSaveAttendance = async ({ checkIn, checkOut, reason }) => {
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/x/corrections", {
        method: "POST",
        body: JSON.stringify({
          date: editAttendance.date,
          checkIn,
          checkOut,
          reason,
        }),
      });
      showToast("✅ সংশোধনের অনুরোধ পাঠানো হয়েছে");
      setEditAttendance(null);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveLeave = async (updates) => {
    try {
      setActionLoading(true);
      await apiFetch(`/api/employee/leave/${editLeave._id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      });
      showToast("✅ ছুটির আবেদন আপডেট হয়েছে!");
      setEditLeave(null);
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveProfile = async (updates) => {
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/profile", {
        method: "PUT",
        body: JSON.stringify(updates),
      });
      showToast("✅ প্রোফাইল আপডেট হয়েছে!");
      setEditProfile(false);
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleChangePassword = async (currentPassword, newPassword) => {
    try {
      setActionLoading(true);
      await apiFetch("/api/employee/profile/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast("✅ পাসওয়ার্ড পরিবর্তন হয়েছে!");
      setPasswordModal(false);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024)
      return showToast("ছবি সর্বোচ্চ 2MB হতে পারবে", "error");
    try {
      setActionLoading(true);
      const body = new FormData();
      body.append("image", file);
      await apiFetch("/api/employee/profile/image", { method: "POST", body });
      showToast("✅ ছবি আপডেট হয়েছে!");
      await loadAll(true);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  // ---------- Computed ----------
  const greeting = useMemo(() => {
    const h = now.getHours();
    if (h < 12) return { en: "Good Morning", bn: "শুভ সকাল", icon: "🌅" };
    if (h < 17) return { en: "Good Afternoon", bn: "শুভ অপরাহ্ন", icon: "☀️" };
    return { en: "Good Evening", bn: "শুভ সন্ধ্যা", icon: "🌙" };
  }, [now]);

  const checkedIn = !!todayAtt?.checkIn;
  const checkedOut = !!todayAtt?.checkOut;

  const filteredHistory = useMemo(() => {
    let list = [...history];
    if (historyFilter !== "All")
      list = list.filter((h) => h.status === historyFilter);
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      list = list.filter(
        (h) =>
          (h.date || "").toLowerCase().includes(q) ||
          (h.status || "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [history, historyFilter, historySearch]);

  const weeklyData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const rec = history.find((h) => h.date === dateStr);
      days.push({
        date: d,
        dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: d.getDate(),
        record: rec,
        isToday: i === 0,
      });
    }
    return days;
  }, [history]);

  if (loading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Icon name="alertCircle" className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
            সমস্যা হয়েছে
          </h2>
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => loadAll()}
            className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2.5 rounded-lg font-medium transition"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    );
  }

  if (!employee) return null;

  const statusColors = {
    Present: {
      bg: "bg-green-100 dark:bg-green-900/30",
      text: "text-green-700 dark:text-green-400",
    },
    Late: {
      bg: "bg-yellow-100 dark:bg-yellow-900/30",
      text: "text-yellow-700 dark:text-yellow-400",
    },
    Absent: {
      bg: "bg-red-100 dark:bg-red-900/30",
      text: "text-red-700 dark:text-red-400",
    },
    Leave: {
      bg: "bg-blue-100 dark:bg-blue-900/30",
      text: "text-blue-700 dark:text-blue-400",
    },
    Pending: {
      bg: "bg-yellow-100 dark:bg-yellow-900/30",
      text: "text-yellow-700 dark:text-yellow-400",
    },
    Approved: {
      bg: "bg-green-100 dark:bg-green-900/30",
      text: "text-green-700 dark:text-green-400",
    },
    Rejected: {
      bg: "bg-red-100 dark:bg-red-900/30",
      text: "text-red-700 dark:text-red-400",
    },
  };

  const navItems = [
    { id: "overview", label: "Overview", bnLabel: "সারসংক্ষেপ", icon: "home" },
    { id: "attendance", label: "Attendance", bnLabel: "হাজিরা", icon: "clock" },
    { id: "leave", label: "Leave", bnLabel: "ছুটি", icon: "calendar" },
    ...[
      ["notices", "Notices", "নোটিশ", "alertCircle"],
      ["tasks", "Tasks", "টাস্ক", "checkCircle"],
      ["reports", "Daily Report", "দৈনিক রিপোর্ট", "edit"],
      ["corrections", "Corrections", "হাজিরা সংশোধন", "clock"],
      ["monthly", "Monthly Report", "মাসিক রিপোর্ট", "trendingUp"],
      ["holidays", "Holidays", "ছুটির দিন", "calendar"],
      ["schedules", "Schedule", "ক্লাস শিডিউল", "calendar"],
      ["payslips", "Payslips", "বেতন", "briefcase"],
      ["requests", "Requests", "অগ্রিম ও খরচ", "plus"],
      ["reviews", "Performance", "পারফরম্যান্স", "trendingUp"],
      ["documents", "Documents", "ডকুমেন্ট", "briefcase"],
      ["team", "Team", "টিম", "user"],
      ["messages", "Messages", "বার্তা ও অভিযোগ", "coffee"],
    ].map(([id, label, bnLabel, icon]) => ({ id, label, bnLabel, icon })),
    { id: "profile", label: "Profile", bnLabel: "প্রোফাইল", icon: "user" },
  ];

  return (
    <div
      className={`min-h-screen ${darkMode ? "dark" : ""} transition-colors duration-300`}
    >
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
        <Sidebar
          open={sidebarOpen}
          setOpen={setSidebarOpen}
          tab={tab}
          setTab={setTab}
          navItems={navItems}
          employee={employee}
          onLogout={logout}
        />

        <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
          <Header
            onMenuClick={() => setSidebarOpen(true)}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            employee={employee}
            now={now}
            onLogout={logout}
            apiFetch={apiFetch}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {toast && (
              <div
                className={`fixed top-4 right-4 z-[300] px-5 py-3 rounded-xl shadow-2xl text-white font-medium animate-slide-in ${
                  toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
                }`}
              >
                {toast.msg}
              </div>
            )}

            {tab === "overview" && (
              <OverviewTab
                employee={employee}
                stats={stats}
                todayAtt={todayAtt}
                history={history}
                leaves={leaves}
                weeklyData={weeklyData}
                greeting={greeting}
                checkedIn={checkedIn}
                checkedOut={checkedOut}
                actionLoading={actionLoading}
                onCheckIn={handleCheckIn}
                onCheckOut={handleCheckOut}
                statusColors={statusColors}
              />
            )}

            {tab === "attendance" && (
              <AttendanceTab
                canEdit={employee.canEditRecords}
                onAdd={() => setEditRecord({})}
                onDelete={handleDeleteRecord}
                history={history}
                stats={stats}
                todayAtt={todayAtt} // ✅ নতুন যোগ করুন
                filteredHistory={filteredHistory}
                historyFilter={historyFilter}
                setHistoryFilter={setHistoryFilter}
                historySearch={historySearch}
                setHistorySearch={setHistorySearch}
                checkedIn={checkedIn}
                checkedOut={checkedOut}
                actionLoading={actionLoading}
                onCheckIn={handleCheckIn}
                onCheckOut={handleCheckOut}
                onEdit={
                  employee.canEditRecords ? setEditRecord : setEditAttendance
                }
                statusColors={statusColors}
                holidays={holidays}
              />
            )}

            {tab === "leave" && (
              <LeaveTab
                canEdit={employee.canEditRecords}
                leaves={leaves}
                stats={stats}
                leaveForm={leaveForm}
                setLeaveForm={setLeaveForm}
                onSubmit={handleLeaveSubmit}
                onCancel={handleCancelLeave}
                onEdit={setEditLeave}
                actionLoading={actionLoading}
                statusColors={statusColors}
              />
            )}

            {Object.hasOwn(SECTIONS, tab) && (
              <Section
                key={tab}
                id={tab}
                apiFetch={apiFetch}
                showToast={showToast}
                employeeName={employee.name}
                onChange={onDataChange}
              />
            )}
            {tab === "documents" && (
              <DocumentsTab
                apiFetch={apiFetch}
                showToast={showToast}
                API={API}
                token={token}
              />
            )}
            {tab === "team" && (
              <DirectoryTab apiFetch={apiFetch} showToast={showToast} />
            )}
            {tab === "monthly" && (
              <MonthlyReportTab apiFetch={apiFetch} showToast={showToast} />
            )}

            {tab === "profile" && (
              <ProfileTab
                employee={employee}
                onEdit={() => setEditProfile(true)}
                onChangePassword={() => setPasswordModal(true)}
                onImageUpload={handleImageUpload}
                onImageDelete={handleImageDelete}
                uploading={actionLoading}
              />
            )}
          </main>
        </div>
      </div>

      {/* ═════════ MODALS ═════════ */}
      <Modal
        isOpen={!!editRecord}
        onClose={() => setEditRecord(null)}
        title={editRecord?._id ? "✏️ হাজিরা এডিট" : "➕ নতুন হাজিরা"}
      >
        {editRecord && (
          <AttendanceRecordForm
            record={editRecord}
            onSave={handleSaveRecord}
            onDelete={handleDeleteRecord}
            onCancel={() => setEditRecord(null)}
            loading={actionLoading}
          />
        )}
      </Modal>

      <Modal
        isOpen={!!editAttendance}
        onClose={() => setEditAttendance(null)}
        title="✏️ হাজিরা সংশোধনের অনুরোধ"
      >
        {editAttendance && (
          <AttendanceEditForm
            record={editAttendance}
            onSave={handleSaveAttendance}
            onCancel={() => setEditAttendance(null)}
            loading={actionLoading}
          />
        )}
      </Modal>

      <Modal
        isOpen={!!editLeave}
        onClose={() => setEditLeave(null)}
        title="✏️ ছুটির আবেদন এডিট করুন"
      >
        {editLeave && (
          <LeaveEditForm
            leave={editLeave}
            onSave={handleSaveLeave}
            onCancel={() => setEditLeave(null)}
            loading={actionLoading}
          />
        )}
      </Modal>

      <Modal
        isOpen={editProfile}
        onClose={() => setEditProfile(false)}
        title="✏️ প্রোফাইল এডিট করুন"
        size="lg"
      >
        {employee && (
          <ProfileEditForm
            employee={employee}
            onSave={handleSaveProfile}
            onCancel={() => setEditProfile(false)}
            loading={actionLoading}
          />
        )}
      </Modal>

      <Modal
        isOpen={passwordModal}
        onClose={() => setPasswordModal(false)}
        title="🔒 পাসওয়ার্ড পরিবর্তন"
      >
        <PasswordChangeForm
          onSave={handleChangePassword}
          onCancel={() => setPasswordModal(false)}
          onForgot={() => navigate("/employee-forgot-password")}
          loading={actionLoading}
        />
      </Modal>

      <style>{`
        @keyframes slide-in { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        .animate-slide-in { animation: slide-in 0.3s ease-out; }
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.4s ease-out; }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .shimmer { background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
        .dark .shimmer { background: linear-gradient(90deg, #374151 25%, #4b5563 50%, #374151 75%); background-size: 200% 100%; }
      `}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MODAL
// ═══════════════════════════════════════════════════════════
function Modal({ isOpen, onClose, title, children, size = "md" }) {
  if (!isOpen) return null;
  const sizes = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg" };
  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        className={`relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full ${sizes[size]} max-h-[90vh] overflow-y-auto animate-fade-in`}
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
          <h3 className="font-bold text-gray-800 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500"
          >
            <Icon name="x" className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ATTENDANCE EDIT FORM
// ═══════════════════════════════════════════════════════════
function AttendanceEditForm({ record, onSave, onCancel, loading }) {
  const [checkIn, setCheckIn] = useState(to24Hour(record.checkIn));
  const [checkOut, setCheckOut] = useState(to24Hour(record.checkOut));
  const [notes, setNotes] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      checkIn,
      checkOut,
      reason: notes,
    });
  };

  const inp =
    "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          তারিখ (পরিবর্তন করা যাবে না)
        </label>
        <input
          type="text"
          value={record.date}
          disabled
          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-500 cursor-not-allowed"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Check-in
          </label>
          <input
            type="time"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            required
            className={inp}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Check-out
          </label>
          <input
            type="time"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className={inp}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          কারণ *
        </label>
        <textarea
          value={notes}
          rows={2}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="কেন সংশোধন দরকার..."
          required
          className={`${inp} resize-none`}
        />
      </div>
      <div className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
        ⓘ অ্যাডমিন অনুমোদন করলে হাজিরা আপডেট হবে।
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
        >
          বাতিল
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium transition disabled:opacity-50"
        >
          {loading ? "পাঠানো হচ্ছে..." : "অনুরোধ পাঠান"}
        </button>
      </div>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════
// ATTENDANCE ADD / EDIT FORM (সরাসরি সেভ হয়)
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
// ATTENDANCE ADD / EDIT FORM (REDESIGNED)
// ═══════════════════════════════════════════════════════════
function AttendanceRecordForm({ record, onSave, onDelete, onCancel, loading }) {
  const today = new Date().toLocaleDateString("en-CA");
  const [form, setForm] = useState({
    date: record.date || today,
    status: record.status || "Present",
    checkIn: to24Hour(record.checkIn) || "09:00",
    checkOut: to24Hour(record.checkOut) || "",
    notes: record.notes || "",
  });

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleStatusChange = (status) => {
    setForm((prev) => ({
      ...prev,
      status,
      ...(status === "Absent" || status === "Leave"
        ? { checkIn: "", checkOut: "" }
        : {}),
    }));
  };

  // Auto-calculate working hours
  const workingHours = useMemo(() => {
    if (!form.checkIn || !form.checkOut) return 0;
    const [ih, im] = form.checkIn.split(":").map(Number);
    const [oh, om] = form.checkOut.split(":").map(Number);
    if (isNaN(ih) || isNaN(oh)) return 0;
    const diff = oh * 60 + om - (ih * 60 + im);
    return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
  }, [form.checkIn, form.checkOut]);

  const statusOptions = [
    { value: "Present", label: "উপস্থিত", icon: "✓", color: "emerald" },
    { value: "Late", label: "দেরিতে", icon: "⏰", color: "amber" },
    { value: "Absent", label: "অনুপস্থিত", icon: "✕", color: "red" },
    { value: "Leave", label: "ছুটি", icon: "🏖", color: "blue" },
  ];

  const inpClass =
    "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(form);
      }}
      className="space-y-4"
    >
      {/* Status selector — visual buttons */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          অবস্থা
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {statusOptions.map((opt) => {
            const selected = form.status === opt.value;
            const selectedClass = {
              emerald:
                "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-500/30",
              amber:
                "bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/30",
              red: "bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/30",
              blue: "bg-blue-500 text-white border-blue-500 shadow-lg shadow-blue-500/30",
            }[opt.color];
            const unselectedClass =
              "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-900/10";
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleStatusChange(opt.value)}
                className={`px-3 py-2.5 rounded-xl border-2 font-medium text-sm transition-all ${
                  selected ? selectedClass : unselectedClass
                }`}
              >
                <span className="mr-1">{opt.icon}</span>
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          তারিখ *
        </label>
        <input
          type="date"
          value={form.date}
          onChange={set("date")}
          max={today}
          className={inpClass}
          required
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          ভবিষ্যতের তারিখ নির্বাচন করা যাবে না
        </p>
      </div>

      {/* Check-in / Check-out — only when Present/Late */}
      {["Present", "Late"].includes(form.status) && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Check-in *
            </label>
            <input
              type="time"
              value={form.checkIn}
              onChange={set("checkIn")}
              className={inpClass}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Check-out
            </label>
            <input
              type="time"
              value={form.checkOut}
              onChange={set("checkOut")}
              className={inpClass}
            />
          </div>
        </div>
      )}

      {/* Working hours preview */}
      {workingHours > 0 && (
        <div className="flex items-center justify-between bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 border border-teal-100 dark:border-teal-800 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300">
            <Icon name="clock" className="w-5 h-5" />
            <span className="text-sm font-medium">কাজের সময়</span>
          </div>
          <span className="text-lg font-bold text-teal-700 dark:text-teal-300">
            {workingHours}h
          </span>
        </div>
      )}

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          নোট (ঐচ্ছিক)
        </label>
        <textarea
          rows={2}
          value={form.notes}
          onChange={set("notes")}
          placeholder="কোনো অতিরিক্ত তথ্য..."
          className={`${inpClass} resize-none`}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
        >
          বাতিল
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-semibold transition disabled:opacity-50 shadow-lg shadow-teal-500/20"
        >
          {loading ? "সেভ হচ্ছে..." : record._id ? "আপডেট করুন" : "যোগ করুন"}
        </button>
      </div>

      {record._id && onDelete && (
        <button
          type="button"
          onClick={() => onDelete(record._id)}
          disabled={loading}
          className="w-full px-4 py-2 rounded-xl text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition"
        >
          🗑 এই রেকর্ড মুছে ফেলুন
        </button>
      )}
    </form>
  );
}

// ═══════════════════════════════════════════════════════════
// LEAVE EDIT FORM
// ═══════════════════════════════════════════════════════════
function LeaveEditForm({ leave, onSave, onCancel, loading }) {
  const [form, setForm] = useState({
    type: leave.type || "Casual",
    fromDate: leave.fromDate || "",
    toDate: leave.toDate || "",
    reason: leave.reason || "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  const inp =
    "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500";

  const days = useMemo(() => {
    const f = new Date(form.fromDate);
    const t = new Date(form.toDate);
    if (isNaN(f) || isNaN(t) || t < f) return 0;
    return Math.round((t - f) / 86400000) + 1;
  }, [form.fromDate, form.toDate]);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          ছুটির ধরন
        </label>
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className={inp}
        >
          <option>Casual</option>
          <option>Sick</option>
          <option>Annual</option>
          <option>Unpaid</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            শুরু
          </label>
          <input
            type="date"
            value={form.fromDate}
            onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
            className={inp}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            শেষ
          </label>
          <input
            type="date"
            value={form.toDate}
            onChange={(e) => setForm({ ...form, toDate: e.target.value })}
            className={inp}
            required
          />
        </div>
      </div>
      {days > 0 && (
        <p className="text-xs text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 p-2 rounded-lg">
          মোট <b>{days}</b> দিন
        </p>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          কারণ
        </label>
        <textarea
          value={form.reason}
          rows={3}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          className={`${inp} resize-none`}
          required
        />
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
        >
          বাতিল
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium transition disabled:opacity-50"
        >
          {loading ? "সেভ হচ্ছে..." : "সেভ করুন"}
        </button>
      </div>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════
// PROFILE EDIT FORM
// ═══════════════════════════════════════════════════════════
function ProfileEditForm({ employee, onSave, onCancel, loading }) {
  const [form, setForm] = useState({
    name: employee.name || "",
    phone: employee.phone || "",
    address: employee.address || "",
    emergencyContact: employee.emergencyContact || "",
    bloodGroup: employee.bloodGroup || "",
    email: employee.email || "",
    currentPassword: "",
    ...(employee.canEditOffice && {
      employeeId: employee.employeeId || "",
      designation: employee.designation || "",
      department: employee.department || "",
      joinDate: employee.joinDate || "",
      salary: employee.salary || 0,
    }),
  });
  const emailChanged =
    form.email.trim().toLowerCase() !== (employee.email || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  const inp =
    "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          নাম *
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inp}
          required
          minLength={2}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            ফোন
          </label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={inp}
            placeholder="+880 1XXX XXXXXX"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            রক্তের গ্রুপ
          </label>
          <select
            value={form.bloodGroup}
            onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
            className={inp}
          >
            <option value="">-- নির্বাচন করুন --</option>
            <option>A+</option>
            <option>A-</option>
            <option>B+</option>
            <option>B-</option>
            <option>AB+</option>
            <option>AB-</option>
            <option>O+</option>
            <option>O-</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          ঠিকানা
        </label>
        <textarea
          value={form.address}
          rows={2}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          placeholder="বাসা/রোড, এলাকা, শহর"
          className={`${inp} resize-none`}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          ইমার্জেন্সি কন্টাক্ট
        </label>
        <input
          type="text"
          value={form.emergencyContact}
          onChange={(e) =>
            setForm({ ...form, emergencyContact: e.target.value })
          }
          className={inp}
          placeholder="নাম ও ফোন নম্বর"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Email *
        </label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className={inp}
          required
        />
      </div>
      {emailChanged && (
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            বর্তমান পাসওয়ার্ড * (ইমেইল বদলাতে লাগবে)
          </label>
          <input
            type="password"
            value={form.currentPassword}
            onChange={(e) =>
              setForm({ ...form, currentPassword: e.target.value })
            }
            className={inp}
            required
          />
        </div>
      )}
      {employee.canEditOffice ? (
        <div className="grid grid-cols-2 gap-3">
          {[
            ["employeeId", "Employee ID", "text"],
            ["designation", "Designation", "text"],
            ["department", "Department", "text"],
            ["joinDate", "Join Date", "date"],
            ["salary", "Salary (৳)", "number"],
          ].map(([key, label, type]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {label}
              </label>
              <input
                type={type}
                min={type === "number" ? 0 : undefined}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className={inp}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
          ⓘ Designation, Department, Employee ID, Salary — এগুলো অ্যাডমিন
          পরিবর্তন করেন।
        </div>
      )}
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
        >
          বাতিল
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium transition disabled:opacity-50"
        >
          {loading ? "সেভ হচ্ছে..." : "সেভ করুন"}
        </button>
      </div>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════
// PASSWORD CHANGE FORM
// ═══════════════════════════════════════════════════════════
function PasswordChangeForm({ onSave, onCancel, onForgot, loading }) {
  const [current, setCurrent] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newPw.length < 6) {
      alert("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে");
      return;
    }
    if (newPw !== confirm) {
      alert("পাসওয়ার্ড মিলছে না");
      return;
    }
    onSave(current, newPw);
  };

  const inp =
    "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 pr-12";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          বর্তমান পাসওয়ার্ড *
        </label>
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className={inp}
            required
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          >
            <Icon name={show ? "eyeOff" : "eye"} className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          নতুন পাসওয়ার্ড * (কমপক্ষে ৬ অক্ষর)
        </label>
        <input
          type="password"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
          className={inp}
          required
          minLength={6}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          নতুন পাসওয়ার্ড আবার লিখুন *
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inp}
          required
          minLength={6}
        />
      </div>
      <button
        type="button"
        onClick={onForgot}
        className="text-sm text-teal-600 dark:text-teal-400 hover:underline"
      >
        বর্তমান পাসওয়ার্ড ভুলে গেছেন?
      </button>
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
        >
          বাতিল
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium transition disabled:opacity-50"
        >
          {loading ? "পরিবর্তন হচ্ছে..." : "পরিবর্তন করুন"}
        </button>
      </div>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════
// AVATAR
// ═══════════════════════════════════════════════════════════
function Avatar({ employee, className }) {
  return (
    <div
      className={`${className} overflow-hidden shrink-0 bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white font-bold`}
    >
      {employee.profileImage ? (
        <img
          src={employee.profileImage}
          alt={employee.name}
          className="w-full h-full object-cover"
        />
      ) : (
        employee.name?.[0]?.toUpperCase() || "E"
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// SIDEBAR
// ═══════════════════════════════════════════════════════════
function Sidebar({ open, setOpen, tab, setTab, navItems, employee, onLogout }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 z-50 flex flex-col transform transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <Avatar
              employee={employee}
              className="w-10 h-10 rounded-xl text-lg shadow-lg"
            />
            <div className="min-w-0">
              <p className="font-bold text-gray-800 dark:text-white truncate">
                {employee.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {employee.designation}
              </p>
            </div>
          </div>
        </div>
        <nav className="p-3 space-y-1 flex-1 min-h-0 overflow-y-auto">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-teal-600 text-white shadow-lg shadow-teal-600/30"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                <Icon name={item.icon} className="w-5 h-5 shrink-0" />
                <div className="text-left flex-1">
                  <div>{item.label}</div>
                  <div
                    className={`text-[10px] ${active ? "text-teal-100" : "text-gray-400"}`}
                  >
                    {item.bnLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
          >
            <Icon name="logout" className="w-5 h-5" />
            লগআউট
          </button>
        </div>
      </aside>
    </>
  );
}

// ═══════════════════════════════════════════════════════════
// HEADER
// ═══════════════════════════════════════════════════════════
function Header({
  onMenuClick,
  darkMode,
  setDarkMode,
  employee,
  now,
  onLogout,
  apiFetch,
}) {
  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
          >
            <Icon name="menu" className="w-6 h-6" />
          </button>
          <div className="hidden sm:block">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {now.toLocaleDateString("bn-BD", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <p className="text-lg font-bold text-gray-800 dark:text-white">
              {now.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell apiFetch={apiFetch} />
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition"
          >
            <Icon name={darkMode ? "sun" : "moon"} className="w-5 h-5" />
          </button>
          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-700">
            <Avatar
              employee={employee}
              className="w-9 h-9 rounded-full text-sm"
            />
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-gray-800 dark:text-white leading-tight">
                {employee.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {employee.employeeId}
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="sm:hidden p-2.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
          >
            <Icon name="logout" className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}

// ═══════════════════════════════════════════════════════════
// OVERVIEW TAB
// ═══════════════════════════════════════════════════════════
function OverviewTab({
  employee,
  stats,
  todayAtt,
  history,
  leaves,
  weeklyData,
  greeting,
  checkedIn,
  checkedOut,
  actionLoading,
  onCheckIn,
  onCheckOut,
  statusColors,
}) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-br from-teal-600 via-teal-700 to-cyan-700 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 right-16 w-32 h-32 bg-white/5 rounded-full"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-teal-100 text-sm mb-2">
            <span className="text-2xl">{greeting.icon}</span>
            <span>{greeting.en}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-1">
            {greeting.bn}, {employee.name?.split(" ")[0]}!
          </h1>
          <p className="text-teal-100 text-sm">
            {employee.designation} •{" "}
            {employee.department || "Tarbiyah Online Madrasha"}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></div>
              <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wide">
                Today's Attendance
              </p>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-3">
              {new Date().toLocaleDateString("bn-BD", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h2>
            {todayAtt ? (
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusColors[todayAtt.status]?.bg} ${statusColors[todayAtt.status]?.text}`}
                >
                  <Icon name="checkCircle" className="w-4 h-4" />
                  {todayAtt.status === "Present"
                    ? "উপস্থিত"
                    : todayAtt.status === "Late"
                      ? "দেরিতে"
                      : todayAtt.status === "Leave"
                        ? "ছুটি"
                        : "অনুপস্থিত"}
                </span>
                {todayAtt.checkIn && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm">
                    <Icon name="clock" className="w-4 h-4" />
                    In: <b>{todayAtt.checkIn}</b>
                  </span>
                )}
                {todayAtt.checkOut && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm">
                    <Icon name="clock" className="w-4 h-4" />
                    Out: <b>{todayAtt.checkOut}</b>
                  </span>
                )}
                {todayAtt.workingHours > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 text-sm font-medium">
                    ⏱ {todayAtt.workingHours}h
                  </span>
                )}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                এখনো Check-in করা হয়নি
              </p>
            )}
          </div>
          <div className="flex gap-2 shrink-0">
            {!checkedIn && (
              <button
                onClick={onCheckIn}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-semibold px-5 sm:px-6 py-3 rounded-xl shadow-lg shadow-green-500/30 transition disabled:opacity-50"
              >
                <Icon name="checkCircle" className="w-5 h-5" />
                {actionLoading ? "..." : "Check-in"}
              </button>
            )}
            {checkedIn && !checkedOut && (
              <button
                onClick={onCheckOut}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-semibold px-5 sm:px-6 py-3 rounded-xl shadow-lg shadow-red-500/30 transition disabled:opacity-50"
              >
                <Icon name="logout" className="w-5 h-5" />
                {actionLoading ? "..." : "Check-out"}
              </button>
            )}
            {checkedIn && checkedOut && (
              <div className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-semibold">
                <Icon name="checkCircle" className="w-5 h-5" />
                কাজ সম্পন্ন
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon="checkCircle"
          label="উপস্থিত"
          sub="এই মাসে"
          value={stats?.monthly.present ?? 0}
          gradient="from-emerald-500 to-green-600"
        />
        <StatCard
          icon="clock"
          label="দেরিতে"
          sub="এই মাসে"
          value={stats?.monthly.late ?? 0}
          gradient="from-amber-500 to-orange-600"
        />
        <StatCard
          icon="coffee"
          label="ছুটি"
          sub="এই মাসে"
          value={stats?.monthly.leave ?? 0}
          gradient="from-blue-500 to-indigo-600"
        />
        <StatCard
          icon="trendingUp"
          label="কাজের ঘণ্টা"
          sub="মোট"
          value={stats?.monthly.totalHours ?? 0}
          suffix="h"
          gradient="from-teal-500 to-cyan-600"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800 dark:text-white">
              📊 শেষ ৭ দিনের হাজিরা
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              এই সপ্তাহ
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 h-40">
            {weeklyData.map((day, i) => {
              const height = day.record
                ? day.record.status === "Present"
                  ? 100
                  : day.record.status === "Late"
                    ? 70
                    : day.record.status === "Leave"
                      ? 40
                      : 20
                : 5;
              const color = day.record
                ? day.record.status === "Present"
                  ? "from-emerald-400 to-green-500"
                  : day.record.status === "Late"
                    ? "from-amber-400 to-orange-500"
                    : day.record.status === "Leave"
                      ? "from-blue-400 to-indigo-500"
                      : "from-gray-300 to-gray-400"
                : "from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600";
              return (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-1"
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg bg-gradient-to-t ${color} transition-all duration-500`}
                      style={{ height: `${height}%` }}
                    ></div>
                  </div>
                  <span
                    className={`text-[10px] font-medium ${day.isToday ? "text-teal-600 dark:text-teal-400 font-bold" : "text-gray-500 dark:text-gray-400"}`}
                  >
                    {day.dayName}
                  </span>
                  <span
                    className={`text-[10px] ${day.isToday ? "text-teal-600 dark:text-teal-400 font-bold" : "text-gray-400 dark:text-gray-500"}`}
                  >
                    {day.dayNum}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
          <h3 className="font-bold text-gray-800 dark:text-white mb-4">
            📅 ছুটির ব্যালেন্স
          </h3>
          <div className="flex items-center gap-6">
            <ProgressRing
              percent={((stats?.leaves.balance ?? 20) / 20) * 100}
              label={stats?.leaves.balance ?? 20}
              sublabel="অবশিষ্ট"
            />
            <div className="flex-1 space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">
                    Approved
                  </span>
                  <span className="font-bold text-gray-800 dark:text-white">
                    {stats?.leaves.approved ?? 0} দিন
                  </span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-green-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(((stats?.leaves.approved ?? 0) / 20) * 100, 100)}%`,
                    }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">
                    Pending
                  </span>
                  <span className="font-bold text-gray-800 dark:text-white">
                    {stats?.leaves.pending ?? 0}
                  </span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                    style={{
                      width: `${Math.min((stats?.leaves.pending ?? 0) * 10, 100)}%`,
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
        <h3 className="font-bold text-gray-800 dark:text-white mb-4">
          🕐 সাম্প্রতিক কার্যকলাপ
        </h3>
        <ActivityFeed history={history} leaves={leaves} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ATTENDANCE TAB
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
// ATTENDANCE TAB (REDESIGNED)
// ═══════════════════════════════════════════════════════════
function AttendanceTab({
  history,
  stats,
  todayAtt,
  filteredHistory,
  historyFilter,
  setHistoryFilter,
  historySearch,
  setHistorySearch,
  checkedIn,
  checkedOut,
  actionLoading,
  onCheckIn,
  onCheckOut,
  onEdit,
  statusColors,
  holidays,
  canEdit,
  onAdd,
  onDelete,
}) {
  const [viewMode, setViewMode] = useState("calendar");

  const monthly = stats?.monthly || {};
  const totalDays =
    (monthly.present || 0) +
    (monthly.late || 0) +
    (monthly.absent || 0) +
    (monthly.leave || 0);
  const attendanceRate =
    totalDays > 0
      ? Math.round(
          (((monthly.present || 0) + (monthly.late || 0)) / totalDays) * 100,
        )
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ═══════ HERO ═══════ */}
      <div className="relative overflow-hidden bg-gradient-to-br from-teal-600 via-teal-700 to-cyan-700 rounded-3xl p-6 sm:p-8 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full -mr-36 -mt-36 pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-white/5 rounded-full -mb-24 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-teal-100 text-sm mb-2">
              <span
                className={`w-2 h-2 rounded-full ${checkedIn ? "bg-emerald-300" : "bg-amber-300"} animate-pulse`}
              />
              <span>আজকের হাজিরা</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">
              {new Date().toLocaleDateString("bn-BD", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {todayAtt ? (
                <>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${statusColors[todayAtt.status]?.bg} ${statusColors[todayAtt.status]?.text}`}
                  >
                    {todayAtt.status === "Present"
                      ? "✓ উপস্থিত"
                      : todayAtt.status === "Late"
                        ? "⏰ দেরিতে"
                        : todayAtt.status === "Leave"
                          ? "🏖 ছুটি"
                          : "✕ অনুপস্থিত"}
                  </span>
                  {todayAtt.checkIn && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-sm">
                      🕐 In: <b>{todayAtt.checkIn}</b>
                    </span>
                  )}
                  {todayAtt.checkOut && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-sm">
                      🕐 Out: <b>{todayAtt.checkOut}</b>
                    </span>
                  )}
                  {todayAtt.workingHours > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-sm font-semibold">
                      ⏱ {todayAtt.workingHours}h
                    </span>
                  )}
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-sm">
                  এখনো কোনো রেকর্ড নেই
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {/* ✅ নিজে হাজিরা যোগ করার বাটন — সবসময় দেখা যাবে */}
            <button
              onClick={onAdd}
              className="inline-flex items-center gap-2 bg-white text-teal-700 hover:bg-teal-50 font-semibold px-5 py-2.5 rounded-xl shadow-lg transition active:scale-95"
            >
              <Icon name="plus" className="w-4 h-4" />
              হাজিরা যোগ করুন
            </button>
            {!checkedIn && (
              <button
                onClick={onCheckIn}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl shadow-lg transition disabled:opacity-50 active:scale-95"
              >
                <Icon name="checkCircle" className="w-4 h-4" />
                Check-in
              </button>
            )}
            {checkedIn && !checkedOut && (
              <button
                onClick={onCheckOut}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white font-semibold px-5 py-2.5 rounded-xl shadow-lg transition disabled:opacity-50 active:scale-95"
              >
                <Icon name="logout" className="w-4 h-4" />
                Check-out
              </button>
            )}
            {checkedIn && checkedOut && (
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/20 backdrop-blur-sm font-semibold">
                <Icon name="checkCircle" className="w-4 h-4" />
                কাজ সম্পন্ন
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══════ STATS CARDS ═══════ */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <AttendanceStatCard
          icon="checkCircle"
          label="উপস্থিত"
          value={monthly.present ?? 0}
          color="emerald"
        />
        <AttendanceStatCard
          icon="clock"
          label="দেরিতে"
          value={monthly.late ?? 0}
          color="amber"
        />
        <AttendanceStatCard
          icon="x"
          label="অনুপস্থিত"
          value={monthly.absent ?? 0}
          color="red"
        />
        <AttendanceStatCard
          icon="coffee"
          label="ছুটি"
          value={monthly.leave ?? 0}
          color="blue"
        />
        <AttendanceStatCard
          icon="trendingUp"
          label="মোট ঘণ্টা"
          value={`${monthly.totalHours ?? 0}h`}
          color="teal"
        />
      </div>

      {/* ═══════ ATTENDANCE RATE ═══════ */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            📊 এই মাসের উপস্থিতির হার
          </p>
          <p className="text-sm font-bold text-teal-600 dark:text-teal-400">
            {attendanceRate}%
          </p>
        </div>
        <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 via-emerald-500 to-green-500 rounded-full transition-all duration-1000"
            style={{ width: `${attendanceRate}%` }}
          />
        </div>
      </div>

      {/* ═══════ VIEW TOGGLE ═══════ */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1 bg-white dark:bg-gray-800 rounded-xl p-1 shadow-sm border border-gray-100 dark:border-gray-700">
          {[
            { id: "calendar", label: "🗓 ক্যালেন্ডার" },
            { id: "table", label: "📋 তালিকা" },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setViewMode(v.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                viewMode === v.id
                  ? "bg-teal-600 text-white shadow-md"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          মোট {history.length} টি রেকর্ড
        </p>
      </div>

      {/* ═══════ CONTENT ═══════ */}
      {viewMode === "calendar" ? (
        <CalendarView
          holidays={holidays}
          history={history}
          statusColors={statusColors}
          onEdit={onEdit}
        />
      ) : (
        <AttendanceTable
          filteredHistory={filteredHistory}
          historyFilter={historyFilter}
          setHistoryFilter={setHistoryFilter}
          historySearch={historySearch}
          setHistorySearch={setHistorySearch}
          statusColors={statusColors}
          onEdit={onEdit}
          onDelete={onDelete}
          canEdit={canEdit}
          actionLoading={actionLoading}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Mini stat card
// ─────────────────────────────────────────────
function AttendanceStatCard({ icon, label, value, color }) {
  const colors = {
    emerald: "from-emerald-500 to-green-600",
    amber: "from-amber-500 to-orange-600",
    red: "from-red-500 to-rose-600",
    blue: "from-blue-500 to-indigo-600",
    teal: "from-teal-500 to-cyan-600",
  };
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition">
      <div
        className={`w-9 h-9 rounded-xl bg-gradient-to-br ${colors[color]} flex items-center justify-center text-white shadow-md mb-2`}
      >
        <Icon name={icon} className="w-4 h-4" />
      </div>
      <p className="text-2xl font-bold text-gray-800 dark:text-white">
        {value}
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────
// Attendance table (extracted)
// ─────────────────────────────────────────────
function AttendanceTable({
  filteredHistory,
  historyFilter,
  setHistoryFilter,
  historySearch,
  setHistorySearch,
  statusColors,
  onEdit,
  onDelete,
  canEdit,
  actionLoading,
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Icon
            name="search"
            className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="তারিখ বা status খুঁজুন..."
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          value={historyFilter}
          onChange={(e) => setHistoryFilter(e.target.value)}
          className="border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="All">সব</option>
          <option value="Present">উপস্থিত</option>
          <option value="Late">দেরিতে</option>
          <option value="Absent">অনুপস্থিত</option>
          <option value="Leave">ছুটি</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">তারিখ</th>
              <th className="px-4 py-3 text-left font-semibold">Check-in</th>
              <th className="px-4 py-3 text-left font-semibold">Check-out</th>
              <th className="px-4 py-3 text-left font-semibold">ঘণ্টা</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredHistory.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-16 text-center text-gray-400"
                >
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                      <Icon name="calendar" className="w-8 h-8 text-gray-400" />
                    </div>
                    <p>কোনো রেকর্ড পাওয়া যায়নি</p>
                  </div>
                </td>
              </tr>
            )}
            {filteredHistory.map((h) => (
              <tr
                key={h._id}
                className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center">
                      <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                        {h.date?.split("-")[2] || "?"}
                      </span>
                    </div>
                    <span className="font-medium text-gray-800 dark:text-white">
                      {h.date}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {h.checkIn || "—"}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {h.checkOut || "—"}
                </td>
                <td className="px-4 py-3">
                  {h.workingHours > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 text-xs font-semibold">
                      ⏱ {h.workingHours}h
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${statusColors[h.status]?.bg} ${statusColors[h.status]?.text}`}
                  >
                    {h.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => onEdit(h)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-medium transition"
                    >
                      <Icon name="edit" className="w-3.5 h-3.5" />
                      {canEdit ? "এডিট" : "সংশোধন"}
                    </button>
                    {canEdit && onDelete && (
                      <button
                        onClick={() => onDelete(h._id)}
                        disabled={actionLoading}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 text-xs font-medium transition"
                      >
                        <Icon name="trash" className="w-3.5 h-3.5" />
                        মুছুন
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// LEAVE TAB
// ═══════════════════════════════════════════════════════════
function LeaveTab({
  leaves,
  stats,
  leaveForm,
  setLeaveForm,
  onSubmit,
  onCancel,
  onEdit,
  actionLoading,
  statusColors,
  canEdit,
}) {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-5 sm:p-6 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm mb-1">ছুটির ব্যালেন্স</p>
            <p className="text-3xl sm:text-4xl font-bold">
              {stats?.leaves.balance ?? 20}{" "}
              <span className="text-lg font-normal">দিন</span>
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="text-blue-100">
              Approved: <b>{stats?.leaves.approved ?? 0}</b>
            </p>
            <p className="text-blue-100">
              Pending: <b>{stats?.leaves.pending ?? 0}</b>
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
          <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <Icon name="plus" className="w-5 h-5 text-teal-600" />
            নতুন ছুটির আবেদন
          </h3>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                ছুটির ধরন
              </label>
              <select
                value={leaveForm.type}
                onChange={(e) =>
                  setLeaveForm({ ...leaveForm, type: e.target.value })
                }
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option>Casual</option>
                <option>Sick</option>
                <option>Annual</option>
                <option>Unpaid</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  শুরু
                </label>
                <input
                  type="date"
                  value={leaveForm.fromDate}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, fromDate: e.target.value })
                  }
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  শেষ
                </label>
                <input
                  type="date"
                  value={leaveForm.toDate}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, toDate: e.target.value })
                  }
                  className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                কারণ
              </label>
              <textarea
                value={leaveForm.reason}
                rows={3}
                onChange={(e) =>
                  setLeaveForm({ ...leaveForm, reason: e.target.value })
                }
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={actionLoading}
              className="w-full bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-teal-500/30 transition disabled:opacity-50"
            >
              {actionLoading ? "জমা হচ্ছে..." : "আবেদন জমা দিন"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
          <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <Icon name="calendar" className="w-5 h-5 text-teal-600" />
            আমার ছুটির তালিকা
          </h3>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {leaves.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-gray-400">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                  <Icon name="calendar" className="w-8 h-8 text-gray-400" />
                </div>
                <p>কোনো ছুটির আবেদন নেই</p>
              </div>
            )}
            {leaves.map((l) => (
              <div
                key={l._id}
                className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 hover:border-teal-300 dark:hover:border-teal-600 transition"
              >
                <div className="flex justify-between items-start gap-3 mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-gray-800 dark:text-white">
                        {l.type}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        • {l.days} দিন
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {l.fromDate} → {l.toDate}
                    </p>
                  </div>
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${statusColors[l.status]?.bg} ${statusColors[l.status]?.text}`}
                  >
                    {l.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {l.reason}
                </p>
                {(canEdit || l.status === "Pending") && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEdit(l)}
                      disabled={actionLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-medium transition"
                    >
                      <Icon name="edit" className="w-3.5 h-3.5" />
                      এডিট
                    </button>
                    <button
                      onClick={() => onCancel(l._id)}
                      disabled={actionLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 text-xs font-medium transition"
                    >
                      <Icon name="trash" className="w-3.5 h-3.5" />
                      {l.status === "Pending" ? "বাতিল" : "মুছুন"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PROFILE TAB
// ═══════════════════════════════════════════════════════════
function ProfileTab({
  employee,
  onEdit,
  onChangePassword,
  onImageUpload,
  onImageDelete,
  uploading,
}) {
  return (
    <div className="animate-fade-in max-w-3xl">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="h-32 bg-gradient-to-br from-teal-500 via-teal-600 to-cyan-700 relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,transparent_0%,rgba(255,255,255,0.1)_100%)]"></div>
          <div className="absolute top-4 right-4 flex gap-2">
            <button
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-medium backdrop-blur-sm transition"
            >
              <Icon name="edit" className="w-4 h-4" />
              এডিট
            </button>
            <button
              onClick={onChangePassword}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-medium backdrop-blur-sm transition"
            >
              <Icon name="lock" className="w-4 h-4" />
              পাসওয়ার্ড
            </button>
          </div>
        </div>

        <div className="px-6 pb-6 -mt-12 relative">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <label
              className="relative w-24 h-24 cursor-pointer group"
              title="ছবি পরিবর্তন করুন"
            >
              <Avatar
                employee={employee}
                className="w-24 h-24 rounded-2xl text-3xl shadow-xl ring-4 ring-white dark:ring-gray-800"
              />
              <span className="absolute inset-x-0 bottom-0 py-1 rounded-b-2xl bg-black/60 text-white text-[10px] text-center">
                {uploading ? "আপলোড হচ্ছে..." : "📷 ছবি দিন"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  onImageUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {employee.profileImage && (
              <button
                onClick={onImageDelete}
                disabled={uploading}
                className={danger}
              >
                ছবি মুছুন
              </button>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                {employee.name}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                {employee.designation}
              </p>
              {employee.department && (
                <span className="inline-block mt-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 text-xs font-medium">
                  {employee.department}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 pb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoRow
            icon="briefcase"
            label="Employee ID"
            value={employee.employeeId}
          />
          <InfoRow icon="user" label="Email" value={employee.email} />
          <InfoRow icon="user" label="Phone" value={employee.phone} />
          <InfoRow
            icon="calendar"
            label="Join Date"
            value={employee.joinDate}
          />
          <InfoRow
            icon="trendingUp"
            label="Salary"
            value={`৳ ${employee.salary || 0}`}
          />
          <InfoRow
            icon="checkCircle"
            label="Status"
            value={
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  employee.status === "Active"
                    ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
                }`}
              >
                {employee.status}
              </span>
            }
          />
          {employee.bloodGroup && (
            <InfoRow
              icon="checkCircle"
              label="রক্তের গ্রুপ"
              value={employee.bloodGroup}
            />
          )}
          {employee.emergencyContact && (
            <InfoRow
              icon="alertCircle"
              label="ইমার্জেন্সি কন্টাক্ট"
              value={employee.emergencyContact}
            />
          )}
          {employee.address && (
            <div className="sm:col-span-2">
              <InfoRow icon="home" label="ঠিকানা" value={employee.address} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// CALENDAR VIEW
// ═══════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════
// CALENDAR VIEW (REDESIGNED)
// ═══════════════════════════════════════════════════════════
function CalendarView({ history, statusColors, onEdit, holidays = [] }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const calendar = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const historyMap = {};
    history.forEach((h) => {
      historyMap[h.date] = h;
    });
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        day: d,
        dateStr,
        isToday: dateStr === todayStr,
        isFuture: new Date(year, month, d) > now,
        record: historyMap[dateStr] || null,
      });
    }
    return cells;
  }, [history, year, month, now]);

  const counts = useMemo(() => {
    const c = { Present: 0, Late: 0, Leave: 0, Absent: 0 };
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
    history.forEach((h) => {
      if (h.date?.startsWith(prefix)) c[h.status] = (c[h.status] || 0) + 1;
    });
    return c;
  }, [history, year, month]);

  const dayNames = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
          📅{" "}
          {now.toLocaleDateString("bn-BD", { month: "long", year: "numeric" })}
        </h3>
        <div className="flex gap-3 text-xs flex-wrap">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            Present ({counts.Present})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            Late ({counts.Late})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
            Leave ({counts.Leave})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            Absent ({counts.Absent})
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {dayNames.map((d) => (
          <div
            key={d}
            className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 py-2"
          >
            {d}
          </div>
        ))}
        {calendar.map((cell, i) => (
          <div key={i}>
            {!cell ? (
              <div className="aspect-square"></div>
            ) : (
              <button
                type="button"
                onClick={() => cell.record && onEdit && onEdit(cell.record)}
                disabled={!cell.record}
                className={`w-full aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-medium transition-all relative group ${
                  cell.record
                    ? "cursor-pointer hover:scale-105 hover:shadow-lg active:scale-95"
                    : "cursor-default"
                } ${
                  cell.isToday
                    ? "bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-lg shadow-teal-500/30 ring-2 ring-teal-300 ring-offset-2 dark:ring-offset-gray-800"
                    : cell.record
                      ? `${statusColors[cell.record.status]?.bg} ${statusColors[cell.record.status]?.text} hover:ring-2 hover:ring-teal-300`
                      : cell.isFuture
                        ? "text-gray-300 dark:text-gray-600 bg-gray-50/50 dark:bg-gray-700/10"
                        : "text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/30"
                }`}
                title={
                  cell.record
                    ? `${cell.dateStr}: ${cell.record.status} • ${cell.record.workingHours || 0}h`
                    : cell.isFuture
                      ? "ভবিষ্যৎ"
                      : "কোনো রেকর্ড নেই"
                }
              >
                <span className="font-bold text-sm">{cell.day}</span>
                {holidays.some((x) => x.date === cell.dateStr) && (
                  <span className="absolute top-1 right-1 text-[10px]">🎉</span>
                )}
                {cell.record && (
                  <span className="text-[10px] mt-0.5">
                    {cell.record.workingHours > 0
                      ? `${cell.record.workingHours}h`
                      : cell.record.status === "Present"
                        ? "✓"
                        : cell.record.status === "Late"
                          ? "⏰"
                          : cell.record.status === "Leave"
                            ? "🏖"
                            : "✕"}
                  </span>
                )}
                {cell.record && (
                  <span className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition text-[10px] bg-teal-600 text-white rounded-full w-4 h-4 flex items-center justify-center">
                    ✎
                  </span>
                )}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
        <span>💡</span>
        <span>
          রঙিন দিনে ক্লিক করে এডিট/সংশোধন করুন • 🎉 = ছুটির দিন • মোট{" "}
          {history.length} টি রেকর্ড
        </span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// ACTIVITY FEED
// ═══════════════════════════════════════════════════════════
function ActivityFeed({ history, leaves }) {
  const activities = useMemo(() => {
    const list = [];
    [...history]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5)
      .forEach((h) => {
        list.push({
          date: h.date,
          text: `${h.status === "Present" ? "✅ উপস্থিত" : h.status === "Late" ? "⏰ দেরিতে" : "📋 " + h.status} — Check-in: ${h.checkIn || "—"}`,
          color: h.status === "Present" ? "emerald" : "amber",
        });
      });
    [...leaves]
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
      .slice(0, 3)
      .forEach((l) => {
        list.push({
          date: (l.appliedAt || "").split("T")[0],
          text: `📅 ${l.type} ছুটির আবেদন (${l.days} দিন) — ${l.status}`,
          color:
            l.status === "Approved"
              ? "emerald"
              : l.status === "Rejected"
                ? "red"
                : "amber",
        });
      });
    return list.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  }, [history, leaves]);

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
        <p>কোনো কার্যকলাপ নেই</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((a, i) => (
        <div key={i} className="flex items-start gap-3">
          <div
            className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
              a.color === "emerald"
                ? "bg-emerald-500"
                : a.color === "red"
                  ? "bg-red-500"
                  : "bg-amber-500"
            }`}
          ></div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-700 dark:text-gray-300">{a.text}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">{a.date}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════
function StatCard({ icon, label, sub, value, suffix = "", gradient }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition">
      <div
        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white shadow-lg mb-3`}
      >
        <Icon name={icon} className="w-5 h-5" />
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white">
        {value}
        {suffix}
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        {label} <span className="text-gray-400">• {sub}</span>
      </p>
    </div>
  );
}

function ProgressRing({ percent, label, sublabel }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg className="w-full h-full -rotate-90">
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-gray-200 dark:text-gray-700"
        />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="url(#gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000"
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-bold text-gray-800 dark:text-white">
          {label}
        </p>
        <p className="text-[10px] text-gray-500 dark:text-gray-400">
          {sublabel}
        </p>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-400 shrink-0">
        <Icon name={icon} className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="font-medium text-gray-800 dark:text-white mt-0.5 break-words">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-32 shimmer rounded-2xl"></div>
        <div className="h-40 shimmer rounded-2xl"></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 shimmer rounded-2xl"></div>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-64 shimmer rounded-2xl"></div>
          <div className="h-64 shimmer rounded-2xl"></div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// EXTRA FEATURES (নোটিশ, টাস্ক, পে-স্লিপ, ডকুমেন্ট ইত্যাদি)
// ═══════════════════════════════════════════════════════════
const card =
  "bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5";
const inp =
  "w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500";
const btn =
  "px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium disabled:opacity-50";
const link =
  "text-sm font-medium text-teal-600 dark:text-teal-400 hover:underline";
const danger = "text-sm font-medium text-red-600 hover:underline";

const F = (name, label, type = "text", extra = {}) => ({
  name,
  label,
  type,
  ...extra,
});
const status3 = ["Pending", "Approved", "Rejected"];

// backend এর RESOURCES এর সাথে মিল রাখতে হবে
export const SECTIONS = {
  notices: {
    title: "📢 নোটিশ বোর্ড",
    fields: [F("title", "শিরোনাম"), F("body", "বিস্তারিত", "textarea")],
  },
  holidays: {
    title: "🎉 ছুটির ক্যালেন্ডার",
    fields: [F("date", "তারিখ", "date"), F("title", "উপলক্ষ")],
  },
  tasks: {
    title: "✅ টাস্ক",
    personal: true,
    fields: [
      F("title", "কাজ"),
      F("details", "বিস্তারিত", "textarea", { optional: true }),
      F("dueDate", "শেষ তারিখ", "date", { optional: true }),
      F("status", "অবস্থা", "select", {
        options: ["Pending", "In Progress", "Done"],
      }),
    ],
    employeeStatus: ["Pending", "In Progress", "Done"],
  },
  payslips: {
    title: "💰 বেতন ও পে-স্লিপ",
    personal: true,
    print: true,
    fields: [
      F("month", "মাস", "month"),
      F("basic", "মূল বেতন", "number"),
      F("bonus", "বোনাস", "number", { optional: true }),
      F("deduction", "কর্তন", "number", { optional: true }),
      F("note", "নোট", "text", { optional: true }),
    ],
  },
  reviews: {
    title: "⭐ পারফরম্যান্স ও টার্গেট",
    personal: true,
    fields: [
      F("period", "সময়কাল"),
      F("rating", "রেটিং (৫ এ)", "select", {
        options: ["1", "2", "3", "4", "5"],
      }),
      F("feedback", "মতামত", "textarea", { optional: true }),
      F("goals", "টার্গেট", "textarea", { optional: true }),
    ],
  },
  schedules: {
    title: "📚 ক্লাস শিডিউল",
    personal: true,
    fields: [
      F("day", "দিন", "select", {
        options: ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"],
      }),
      F("time", "সময়", "time"),
      F("className", "ক্লাস"),
      F("link", "ক্লাস লিংক", "url", { optional: true }),
    ],
  },
  reports: {
    title: "📝 দৈনিক কাজের রিপোর্ট",
    personal: true,
    create: true,
    remove: true,
    fields: [F("date", "তারিখ", "date"), F("work", "আজ কী করলেন", "textarea")],
  },
  requests: {
    title: "🧾 অগ্রিম বেতন ও খরচ",
    personal: true,
    create: true,
    removePending: true,
    fields: [
      F("kind", "ধরন", "select", { options: ["Advance Salary", "Expense"] }),
      F("amount", "টাকা", "number"),
      F("reason", "কারণ", "textarea"),
    ],
    adminFields: [
      F("status", "অবস্থা", "select", { options: status3 }),
      F("reply", "মন্তব্য", "text", { optional: true }),
    ],
  },
  corrections: {
    title: "🕐 হাজিরা সংশোধনের অনুরোধ",
    personal: true,
    create: true,
    removePending: true,
    fields: [
      F("date", "তারিখ", "date"),
      F("checkIn", "Check-in", "time"),
      F("checkOut", "Check-out", "time", { optional: true }),
      F("reason", "কারণ", "textarea"),
    ],
    adminFields: [
      F("status", "অবস্থা", "select", { options: status3 }),
      F("reply", "মন্তব্য", "text", { optional: true }),
    ],
  },
  messages: {
    title: "💬 অ্যাডমিনকে বার্তা / অভিযোগ",
    personal: true,
    create: true,
    fields: [F("subject", "বিষয়"), F("body", "বার্তা", "textarea")],
    adminFields: [F("reply", "উত্তর", "textarea", { optional: true })],
  },
};

const blank = (fields) =>
  Object.fromEntries(
    fields.map((f) => [f.name, f.options ? f.options[0] : ""]),
  );

function Form({ fields, initial, onSubmit, submitLabel, children }) {
  const [form, setForm] = useState(() => ({ ...blank(fields), ...initial }));
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onSubmit(form);
    setBusy(false);
    if (ok && !initial) setForm(blank(fields));
  };
  return (
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-3">
      {children?.(form, setForm)}
      {fields.map((f) => {
        const props = {
          className: inp,
          value: form[f.name] ?? "",
          required: !f.optional,
          onChange: (e) => setForm({ ...form, [f.name]: e.target.value }),
        };
        return (
          <label
            key={f.name}
            className={`block text-sm text-gray-600 dark:text-gray-300 ${f.type === "textarea" ? "sm:col-span-2" : ""}`}
          >
            {f.label}
            {f.type === "textarea" ? (
              <textarea rows={3} {...props} />
            ) : f.type === "select" ? (
              <select {...props}>
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                type={f.type}
                min={f.type === "number" ? 0 : undefined}
                {...props}
              />
            )}
          </label>
        );
      })}
      <div className="sm:col-span-2">
        <button className={btn} disabled={busy}>
          {busy ? "অপেক্ষা করুন..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

function printPayslip(p, name) {
  const net = Number(p.basic) + Number(p.bonus) - Number(p.deduction);
  const w = window.open("", "_blank");
  if (!w) return alert("Pop-up চালু করুন");
  const rows = [
    ["Name", name],
    ["Month", p.month],
    ["Basic", p.basic],
    ["Bonus", p.bonus],
    ["Deduction", p.deduction],
    ["Net Pay", net],
    ["Note", p.note],
  ];
  w.document.write(
    `<title>Payslip ${esc(p.month)}</title><body style="font-family:sans-serif;padding:32px"><h2>Tarbiyah Online — Payslip</h2><table border="1" cellpadding="8" style="border-collapse:collapse;min-width:360px">${rows.map(([k, v]) => `<tr><th align="left">${k}</th><td>${esc(v)}</td></tr>`).join("")}</table></body>`,
  );
  w.document.close();
  w.print();
}

// employee ও admin দুই জায়গাতেই ব্যবহার হয়
export function Section({
  id,
  apiFetch,
  showToast,
  admin = false,
  employeeName = "",
  people = [],
  onChange,
}) {
  const cfg = SECTIONS[id];
  const base = `/api/employee${admin ? "/admin" : ""}/x/${id}`;
  const [items, setItems] = useState(null);
  const [can, setCan] = useState({});
  const [editing, setEditing] = useState(null);
  const [target, setTarget] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await apiFetch(base);
      setItems(data.items);
      setCan(data.can || {});
    } catch (e) {
      setItems([]);
      showToast(e.message, "error");
    }
  }, [apiFetch, base, showToast]);
  useEffect(() => {
    load();
  }, [load]);

  const send = async (url, method, body) => {
    try {
      await apiFetch(url, { method, body: body && JSON.stringify(body) });
      showToast("✅ সম্পন্ন হয়েছে");
      await load();
      onChange?.();
      return true;
    } catch (e) {
      showToast(e.message, "error");
      return false;
    }
  };

  const canCreate = admin ? !cfg.create : can.create;
  const editFields = admin
    ? [...cfg.fields, ...(cfg.adminFields || [])]
    : cfg.fields;
  const allowed = (item, action) =>
    admin || can[action] || (can.pendingOnly && item.status === "Pending");
  const show = [...cfg.fields, ...(cfg.adminFields || [])];

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">
        {cfg.title}
      </h2>
      {canCreate && (
        <div className={card}>
          <Form
            fields={cfg.fields}
            submitLabel="জমা দিন"
            onSubmit={(data) =>
              send(base, "POST", { ...data, employeeDbId: target })
            }
          >
            {() =>
              admin &&
              cfg.personal && (
                <label className="block sm:col-span-2 text-sm text-gray-600 dark:text-gray-300">
                  Employee
                  <select
                    className={inp}
                    required
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  >
                    <option value="">-- বাছাই করুন --</option>
                    {people.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              )
            }
          </Form>
        </div>
      )}
      {!items && <p className="text-gray-400">লোড হচ্ছে...</p>}
      {items?.length === 0 && (
        <p className={`${card} text-center text-gray-400`}>এখনো কিছু নেই</p>
      )}
      {items?.map((item) => (
        <div key={item._id} className={card}>
          {editing === item._id ? (
            <>
              <Form
                fields={editFields}
                initial={item}
                submitLabel="সেভ করুন"
                onSubmit={async (data) => {
                  const body = Object.fromEntries(
                    editFields.map((f) => [f.name, data[f.name] ?? ""]),
                  );
                  // খালি optional select পাঠানো হয় না
                  const ok = await send(`${base}/${item._id}`, "PUT", body);
                  if (ok) setEditing(null);
                  return ok;
                }}
              />
              <button
                onClick={() => setEditing(null)}
                className={`${link} mt-2`}
              >
                বাতিল
              </button>
            </>
          ) : (
            <>
              {admin && item.name && (
                <p className="font-bold text-teal-700 dark:text-teal-400 mb-1">
                  {item.name}
                </p>
              )}
              <dl className="space-y-1 text-sm">
                {show
                  .filter(
                    (f) => item[f.name] !== undefined && item[f.name] !== "",
                  )
                  .map((f) => (
                    <div key={f.name} className="flex gap-2">
                      <dt className="text-gray-400 shrink-0">{f.label}:</dt>
                      <dd className="text-gray-800 dark:text-gray-100 whitespace-pre-wrap break-words min-w-0">
                        {f.type === "url" ? (
                          <a
                            href={item[f.name]}
                            target="_blank"
                            rel="noreferrer"
                            className={link}
                          >
                            খুলুন
                          </a>
                        ) : (
                          item[f.name]
                        )}
                      </dd>
                    </div>
                  ))}
              </dl>
              <div className="flex gap-4 mt-3 flex-wrap">
                {allowed(item, "edit") && (
                  <button className={link} onClick={() => setEditing(item._id)}>
                    {admin && cfg.adminFields ? "উত্তর / এডিট" : "এডিট"}
                  </button>
                )}
                {!admin && cfg.employeeStatus && (
                  <select
                    className={`${inp} !w-auto text-sm`}
                    value={item.status}
                    onChange={(e) =>
                      send(`${base}/${item._id}`, "PATCH", {
                        status: e.target.value,
                      })
                    }
                  >
                    {cfg.employeeStatus.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
                {cfg.print && (
                  <button
                    className={link}
                    onClick={() =>
                      printPayslip(item, item.name || employeeName)
                    }
                  >
                    প্রিন্ট / PDF
                  </button>
                )}
                {allowed(item, "remove") && (
                  <button
                    className={danger}
                    onClick={() =>
                      window.confirm("মুছে ফেলবেন?") &&
                      send(`${base}/${item._id}`, "DELETE")
                    }
                  >
                    মুছুন
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export function DocumentsTab({ apiFetch, showToast, API, token }) {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const load = useCallback(
    () =>
      apiFetch("/api/employee/documents")
        .then((d) => setItems(d.items))
        .catch((e) => showToast(e.message, "error")),
    [apiFetch, showToast],
  );
  useEffect(() => {
    load();
  }, [load]);

  const upload = async (file) => {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    body.append("title", title);
    try {
      await apiFetch("/api/employee/documents", { method: "POST", body });
      setTitle("");
      showToast("✅ আপলোড হয়েছে");
      load();
    } catch (e) {
      showToast(e.message, "error");
    }
  };
  const change = async (url, options, message) => {
    try {
      await apiFetch(url, options);
      showToast(message);
      load();
    } catch (e) {
      showToast(e.message, "error");
    }
  };
  const rename = (d) => {
    const name = window.prompt("নতুন নাম", d.title)?.trim();
    if (name)
      change(
        `/api/employee/documents/${d._id}`,
        { method: "PUT", body: JSON.stringify({ title: name }) },
        "✅ নাম বদলানো হয়েছে",
      );
  };
  const replace = (d, file) => {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    change(
      `/api/employee/documents/${d._id}/file`,
      { method: "PUT", body },
      "✅ ফাইল বদলানো হয়েছে",
    );
  };
  const download = async (d) => {
    const res = await fetch(`${API}/api/employee/documents/${d._id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return showToast("ডাউনলোড হয়নি", "error");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await res.blob());
    a.download = d.fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">
        📁 ডকুমেন্ট
      </h2>
      <div className={`${card} space-y-3`}>
        <input
          className={inp}
          placeholder="নাম (যেমন NID, CV)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="text-sm text-gray-500"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <p className="text-xs text-gray-400">PDF, JPG, PNG — সর্বোচ্চ 2MB</p>
      </div>
      {items.map((d) => (
        <div
          key={d._id}
          className={`${card} flex flex-wrap justify-between gap-3`}
        >
          <span className="text-gray-800 dark:text-white truncate">
            {d.title}
          </span>
          <span className="flex flex-wrap gap-4 shrink-0">
            <button className={link} onClick={() => download(d)}>
              ডাউনলোড
            </button>
            <button className={link} onClick={() => rename(d)}>
              নাম বদলান
            </button>
            <label className={`${link} cursor-pointer`}>
              ফাইল বদলান
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => {
                  replace(d, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              className={danger}
              onClick={() =>
                window.confirm("মুছে ফেলবেন?") &&
                change(
                  `/api/employee/documents/${d._id}`,
                  { method: "DELETE" },
                  "🗑 মুছে ফেলা হয়েছে",
                )
              }
            >
              মুছুন
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}

export function DirectoryTab({ apiFetch, showToast }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  useEffect(() => {
    apiFetch("/api/employee/directory")
      .then((d) => setItems(d.items))
      .catch((e) => showToast(e.message, "error"));
  }, [apiFetch, showToast]);
  const list = items.filter((p) =>
    `${p.name} ${p.designation} ${p.department}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">
        👥 টিম
      </h2>
      <input
        className={inp}
        placeholder="খুঁজুন..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((p) => (
          <div key={p._id} className={`${card} flex gap-3`}>
            {p.profileImage ? (
              <img
                src={p.profileImage}
                alt=""
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold shrink-0">
                {p.name?.[0]}
              </div>
            )}
            <div className="min-w-0 text-sm">
              <p className="font-bold text-gray-800 dark:text-white truncate">
                {p.name}
              </p>
              <p className="text-gray-500 truncate">{p.designation}</p>
              {p.phone && (
                <a href={`tel:${p.phone}`} className={link}>
                  {p.phone}
                </a>
              )}
              <a
                href={`mailto:${p.email}`}
                className={`${link} block truncate`}
              >
                {p.email}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyReportTab({ apiFetch, showToast }) {
  const [month, setMonth] = useState(() =>
    new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 7),
  );
  const [rows, setRows] = useState([]);
  useEffect(() => {
    apiFetch(`/api/employee/attendance/history?month=${month}`)
      .then((d) => setRows(d.attendance))
      .catch((e) => showToast(e.message, "error"));
  }, [month, apiFetch, showToast]);
  const total = rows
    .reduce((s, r) => s + (Number(r.workingHours) || 0), 0)
    .toFixed(2);

  const download = () => {
    const cell = (v) =>
      `"${String(v ?? "")
        .replace(/^[=+\-@]/, "'$&")
        .replace(/"/g, '""')}"`;
    const csv = [
      ["Date", "Check-in", "Check-out", "Hours", "Status"],
      ...rows.map((r) => [
        r.date,
        r.checkIn,
        r.checkOut,
        r.workingHours,
        r.status,
      ]),
    ]
      .map((r) => r.map(cell).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = `attendance-${month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">
        📈 মাসিক রিপোর্ট
      </h2>
      <div className={`${card} flex flex-wrap items-center gap-3`}>
        <input
          type="month"
          className={`${inp} !w-auto`}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
        <span className="text-gray-700 dark:text-gray-300">
          {rows.length} দিন • {total} ঘণ্টা
        </span>
        <button className={btn} onClick={download} disabled={!rows.length}>
          Excel (CSV) ডাউনলোড
        </button>
      </div>
    </div>
  );
}

export function NotificationBell({ apiFetch }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const load = () =>
      apiFetch("/api/employee/notifications")
        .then((d) => setItems(d.items))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [apiFetch]);
  const unread = items.filter((n) => !n.read).length;
  const toggle = () => {
    if (open) setItems(items.map((n) => ({ ...n, read: true })));
    else if (unread)
      apiFetch("/api/employee/notifications/read", { method: "POST" }).catch(
        () => {},
      );
    setOpen(!open);
  };
  const remove = async (id) => {
    if (!id && !window.confirm("সব নোটিফিকেশন মুছে ফেলবেন?")) return;
    try {
      await apiFetch(`/api/employee/notifications${id ? `/${id}` : ""}`, {
        method: "DELETE",
      });
      setItems((list) => (id ? list.filter((n) => n._id !== id) : []));
    } catch (e) {
      window.alert(e.message);
    }
  };
  return (
    <div className="relative">
      <button
        onClick={toggle}
        className="relative p-2.5 rounded-xl bg-gray-100 dark:bg-gray-700"
        aria-label="নোটিফিকেশন"
      >
        🔔
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] px-1 rounded-full bg-red-600 text-white text-[10px]">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-72 max-h-80 overflow-y-auto rounded-xl bg-white dark:bg-gray-800 shadow-2xl border border-gray-200 dark:border-gray-700 z-50">
          {items.length === 0 && (
            <p className="p-4 text-sm text-gray-400">কোনো নোটিফিকেশন নেই</p>
          )}
          {items.length > 0 && (
            <button className={`${danger} p-3`} onClick={() => remove()}>
              সব মুছুন
            </button>
          )}
          {items.map((n) => (
            <div
              key={n._id}
              className={`p-3 text-sm border-b border-gray-100 dark:border-gray-700 ${n.read ? "text-gray-500" : "font-semibold text-gray-800 dark:text-white"}`}
            >
              <button
                className="float-right ml-2 text-gray-400 hover:text-red-600"
                onClick={() => remove(n._id)}
                aria-label="মুছুন"
              >
                ✕
              </button>
              {n.text}
              <p className="text-xs font-normal text-gray-400">
                {new Date(n.createdAt).toLocaleString("bn-BD")}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

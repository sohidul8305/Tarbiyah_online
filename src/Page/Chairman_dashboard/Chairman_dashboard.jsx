// Chairman_dashboard.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

/* ============================================================
   CONFIG
   ============================================================ */
const API = "https://api.tarbiyahonline.com".replace(/\/+$/, "");
const API_PREFIX = "/api/manager";
const TOKEN_KEY = "manager_token";
const IMGBB_API_KEY = "e9a81b482753e6d60c3868b8c598b1d8";

/* ============================================================
   TOKEN / HTTP
   ============================================================ */
const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("chairman_auth");
  sessionStorage.removeItem("chairman_auth");
};

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API}${API_PREFIX}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(`Cannot reach server (${API}).`);
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    const e = new Error("Session expired");
    e.code = 401;
    throw e;
  }
  if (!res.ok) throw new Error(data.message || `Server error (${res.status})`);
  return data;
}

/* ============================================================
   IMAGE UPLOAD — ImgBB
   ============================================================ */
async function uploadImageToImgBB(file) {
  if (!file) throw new Error("No file provided");
  if (!file.type.startsWith("image/"))
    throw new Error("Only image files are allowed");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("Image must be smaller than 5 MB");

  const formData = new FormData();
  formData.append("image", file);

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`,
    { method: "POST", body: formData },
  );

  const data = await res.json();

  if (!res.ok) {
    console.error("ImgBB Upload Error:", data);
    throw new Error(data?.error?.message || `Upload failed (${res.status})`);
  }

  if (!data.success || !data.data?.url)
    throw new Error(data?.error?.message || "Upload failed");

  return data.data.url;
}

/* ============================================================
   HELPERS
   ============================================================ */
const pickItems = (res, key) => {
  if (Array.isArray(res)) return res;
  if (!res || typeof res !== "object") return [];
  const keys = [
    key,
    "items",
    "data",
    "staff",
    "students",
    "teachers",
    "batches",
    "results",
    "list",
    "applicants",
    "documents",
    "announcements",
    "trainings",
    "leaves",
    "performance",
    "appointments",
    "records",
    "jobs",
    "months",
    "notifications",
  ].filter(Boolean);
  for (const k of keys) {
    const v = res[k];
    if (Array.isArray(v)) return v;
    if (v && Array.isArray(v.items)) return v.items;
  }
  return [];
};

const normStaff = (s) => ({
  ...s,
  name: s.name || s.fullName || s.staffName || "",
  phone: s.phone || s.mobile || "",
  designation: s.designation || s.role || "",
  department: s.department || s.dept || "",
});

const currentMonth = () => new Date().toISOString().slice(0, 7);
const monthLabel = (m) => {
  if (!m) return "-";
  try {
    return new Date(m + "-01").toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric",
    });
  } catch {
    return m;
  }
};
const taka = (n) =>
  `৳ ${Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";
const salaryGross = (s) =>
  Number(s?.basic || 0) +
  Number(s?.houseRent || 0) +
  Number(s?.transport || 0) +
  Number(s?.medical || 0) +
  Number(s?.otherAllowance || 0);
const payrollCalc = (p) => {
  const gross = salaryGross(p);
  const totalEarnings =
    gross + Number(p.bonus || 0) + Number(p.overtimeAmount || 0);
  const totalDeductions =
    Number(p.tax || 0) +
    Number(p.providentFund || 0) +
    Number(p.absentDeduction || 0) +
    Number(p.loan || 0) +
    Number(p.otherDeduction || 0);
  return {
    gross,
    totalEarnings,
    totalDeductions,
    net: totalEarnings - totalDeductions,
  };
};
const staffTypeLabel = (s) => {
  if (!s || !s.type) return "-";
  const t = String(s.type);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const DEPARTMENTS = ["Quran Studies", "Elders", "Diploma", "Alimiya"];
const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Freelance"];

/* ============================================================
   MENU — Profile at the top ✅ (no Logout item here)
   ============================================================ */
const MENU = [
  { key: "profile", label: "Profile" },
  { key: "overview", label: "Overview" },
  { key: "students", label: "Students" },
  { key: "teachers", label: "Teachers" },
  { key: "batches", label: "Batches & Courses" },
  { key: "appointments", label: "Appointments" },
  { key: "attendance", label: "Attendance" },
  { key: "leaves", label: "Leave Management" },
  { key: "performance", label: "Performance" },
  { key: "recruitment", label: "Recruitment" },
  { key: "training", label: "Training" },
  { key: "documents", label: "Documents" },
  { key: "announcements", label: "Announcements" },
  { key: "notifications", label: "Notifications" },
  { key: "finance", label: "Finance" },
  { key: "staff", label: "Staff Directory" },
  { key: "payroll", label: "Payroll" },
  { key: "history", label: "Payment History" },
  { key: "reports", label: "Reports" },
];

/* ============================================================
   SMALL UI
   ============================================================ */
const Stat = ({ label, value, tone = "text-[#004d5a]", hint }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <p className="text-sm text-gray-500">{label}</p>
    <p className={`mt-0.5 text-xl sm:text-2xl font-bold ${tone} truncate`}>
      {value}
    </p>
    {hint && <p className="text-xs text-gray-400 mt-1 truncate">{hint}</p>}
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
      className={`${size} rounded-full bg-[#004d5a] text-white flex items-center justify-center font-bold`}
    >
      {(name || "?").trim().charAt(0).toUpperCase()}
    </div>
  );

const Modal = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-xl w-full ${wide ? "max-w-5xl" : "max-w-3xl"} max-h-[92vh] overflow-y-auto shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-3 flex justify-between items-center z-10">
          <h3 className="font-bold text-[#004d5a] text-lg">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl w-8 h-8 rounded-lg hover:bg-gray-100"
          >
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

const Badge = ({ status }) => {
  const map = {
    paid: "bg-green-100 text-green-800",
    draft: "bg-amber-100 text-amber-800",
    Active: "bg-green-100 text-green-800",
    Inactive: "bg-gray-100 text-gray-600",
    Upcoming: "bg-yellow-100 text-yellow-800",
    Completed: "bg-blue-100 text-blue-800",
    Cancelled: "bg-red-100 text-red-800",
    Approved: "bg-green-100 text-green-800",
    Rejected: "bg-red-100 text-red-800",
    Pending: "bg-amber-100 text-amber-800",
    Open: "bg-green-100 text-green-800",
    Closed: "bg-gray-100 text-gray-600",
    Paid: "bg-green-100 text-green-800",
    Partial: "bg-amber-100 text-amber-800",
    Unpaid: "bg-red-100 text-red-800",
    Scheduled: "bg-blue-100 text-blue-800",
    Ongoing: "bg-amber-100 text-amber-800",
    Excellent: "bg-green-100 text-green-800",
    "Very Good": "bg-blue-100 text-blue-800",
    Good: "bg-emerald-100 text-emerald-800",
    Fair: "bg-amber-100 text-amber-800",
    Poor: "bg-red-100 text-red-800",
  };
  const label =
    status === "paid" ? "Paid" : status === "draft" ? "Draft" : status;
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-700"}`}
    >
      {label}
    </span>
  );
};

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a] focus:border-transparent";
const btnOutline =
  "px-4 py-2 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50";
const btnPrimary =
  "bg-[#004d5a] text-white font-semibold px-4 py-2 rounded-lg hover:bg-[#003842] disabled:opacity-60";
const btnDanger =
  "px-4 py-2 rounded-lg border border-red-300 text-red-700 font-semibold hover:bg-red-50";

const KV = ({ k, v, wide }) => (
  <div
    className={`border-b border-gray-100 pb-1.5 ${wide ? "sm:col-span-2" : ""}`}
  >
    <dt className="text-xs text-gray-500">{k}</dt>
    <dd className="text-sm font-medium text-gray-900 break-words whitespace-pre-wrap">
      {v || "—"}
    </dd>
  </div>
);

/* ============================================================
   PHOTO UPLOADER
   ============================================================ */
const PhotoUploader = ({ name, photo, onChange }) => {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const handle = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      onChange(url);
    } catch (error) {
      setErr(error.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <div className="relative">
        <Avatar name={name} photo={photo} size="w-20 h-20" />
        {uploading && (
          <div className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center text-white text-xs font-semibold">
            Uploading...
          </div>
        )}
      </div>
      <div className="space-y-1">
        <label
          className={`inline-block cursor-pointer text-sm font-semibold text-[#004d5a] hover:underline ${uploading ? "opacity-50 pointer-events-none" : ""}`}
        >
          {uploading ? "Uploading..." : photo ? "Change photo" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            onChange={handle}
            className="hidden"
            disabled={uploading}
          />
        </label>
        {photo && !uploading && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="block text-xs text-red-600 hover:underline"
          >
            Remove photo
          </button>
        )}
        {err && <p className="text-xs text-red-600 font-medium">{err}</p>}
        <p className="text-xs text-gray-400">JPG/PNG, max 5 MB</p>
      </div>
    </div>
  );
};

/* ============================================================
   PROFILE SECTION
   ============================================================ */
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

const ProfileSection = ({ person, onSave, onDelete, saving }) => {
  const [mode, setMode] = useState("view");
  const [form, setForm] = useState(person || EMPTY_PROFILE);
  const [err, setErr] = useState("");

  useEffect(() => {
    setForm(person || EMPTY_PROFILE);
  }, [person]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name?.trim()) return setErr("Name is required.");
    const ok = await onSave(form, !!person);
    if (ok) setMode("view");
  };

  if (mode === "form") {
    return (
      <div className="space-y-4 max-w-3xl">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-bold text-[#004d5a] text-lg">
            {person ? "Edit Chairman Profile" : "Create Chairman Profile"}
          </h3>
          {err && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {err}
            </div>
          )}
          <div>
            <h4 className="text-sm font-bold text-[#004d5a] mb-2">Photo</h4>
            <PhotoUploader
              name={form.name}
              photo={form.photo}
              onChange={(url) => setForm((f) => ({ ...f, photo: url }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ["name", "Full Name *", "text"],
              ["email", "Email", "email"],
              ["phone", "Phone", "tel"],
              ["designation", "Designation", "text"],
              ["joinedAt", "Joined Date", "date"],
              ["address", "Address", "text"],
            ].map(([k, l, t]) => (
              <div key={k}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {l}
                </label>
                <input
                  type={t}
                  value={form[k] || ""}
                  onChange={set(k)}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Bio / Message
            </label>
            <textarea
              rows={4}
              value={form.message || ""}
              onChange={set("message")}
              className={inputCls}
            />
          </div>
          <div className="flex gap-3 pt-2 border-t">
            <button
              type="button"
              onClick={submit}
              disabled={saving}
              className={btnPrimary}
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
            <button
              type="button"
              onClick={() => setMode("view")}
              className={btnOutline}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!person) {
    return (
      <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center max-w-3xl">
        <p className="text-gray-700 font-semibold">No chairman profile yet</p>
        <button
          onClick={() => setMode("form")}
          className="mt-4 bg-[#004d5a] text-white font-semibold px-5 py-2 rounded-lg"
        >
          + Create Chairman Profile
        </button>
      </div>
    );
  }

  const rows = [
    ["Email", person.email],
    ["Phone", person.phone],
    ["Designation", person.designation],
    ["Address", person.address],
    ["Joined", person.joinedAt && fmtDate(person.joinedAt)],
  ].filter(([, v]) => v);

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] h-24" />
        <div className="px-4 sm:px-8 pb-8">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="ring-4 ring-white rounded-full w-fit">
              <Avatar name={person.name} photo={person.photo} />
            </div>
            <div className="mt-4 sm:mt-14">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                {person.name}
              </h2>
              <p className="text-[#006b7a] font-semibold mt-1">Chairman</p>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {rows.map(([k, v]) => (
              <div key={k} className="border-b border-gray-100 pb-3">
                <dt className="text-sm text-gray-500">{k}</dt>
                <dd className="font-medium text-gray-900 break-words">{v}</dd>
              </div>
            ))}
          </dl>
          {person.message && (
            <p className="mt-6 text-gray-600 leading-relaxed whitespace-pre-wrap">
              {person.message}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-3">
        <button onClick={() => setMode("form")} className={btnPrimary}>
          Edit Profile
        </button>
        <button onClick={onDelete} className={btnDanger}>
          Delete Profile
        </button>
      </div>
    </div>
  );
};

/* ============================================================
   MAIN COMPONENT
   ============================================================ */
const Chairman_dashboard = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());

  const [profiles, setProfiles] = useState({ manager: null, chairman: null });
  const [staff, setStaff] = useState([]);
  const [payroll, setPayroll] = useState({});
  const [history, setHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [finance, setFinance] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [leaves, setLeaves] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(null);

  // filters
  const [staffSearch, setStaffSearch] = useState("");
  const [staffDeptFilter, setStaffDeptFilter] = useState("All");
  const [staffEmpFilter, setStaffEmpFilter] = useState("All");
  const [staffStatusFilter, setStaffStatusFilter] = useState("All");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentDept, setStudentDept] = useState("All");
  const [studentBatchId, setStudentBatchId] = useState("All");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [teacherDept, setTeacherDept] = useState("All");
  const [batchDept, setBatchDept] = useState("All");
  const [batchStatus, setBatchStatus] = useState("All");
  const [appointmentStatus, setAppointmentStatus] = useState("All");
  const [leaveStatus, setLeaveStatus] = useState("All");
  const [recruitmentTab, setRecruitmentTab] = useState("jobs");

  const flash = (m) => {
    setNotice(m);
    setTimeout(() => setNotice(""), 3000);
  };

  const handleErr = useCallback(
    (err) => {
      if (err.code === 401) {
        clearToken();
        navigate("/chairman-login", { replace: true });
      } else setError(err.message);
    },
    [navigate],
  );

  /* ✅ LOGOUT — inside component */
  const logout = useCallback(() => {
    clearToken();
    navigate("/", { replace: true });
  }, [navigate]);

  /* ---------- LOAD ALL ---------- */
  const loadAll = useCallback(
    async (m = month) => {
      setLoading(true);
      setError("");
      try {
        const [
          p,
          s,
          pay,
          hist,
          rep,
          stu,
          tea,
          bat,
          notif,
          fin,
          att,
          apt,
          attRec,
          lv,
          perf,
          jb,
          appl,
          trn,
          docs,
          anns,
        ] = await Promise.all([
          api("/profile").catch(() => ({ manager: null, chairman: null })),
          api("/staff").catch(() => ({ items: [] })),
          api(`/payroll?month=${m}`).catch(() => ({ payroll: {} })),
          api("/history").catch(() => ({ items: [] })),
          api(`/reports?year=${m.slice(0, 4)}`).catch(() => ({ months: [] })),
          api("/students").catch(() => ({ items: [] })),
          api("/teachers").catch(() => ({ items: [] })),
          api("/batches").catch(() => ({ items: [] })),
          api("/notifications").catch(() => ({ items: [] })),
          api(`/finance/summary?month=${m}`).catch(() => null),
          api("/attendance/summary").catch(() => null),
          api("/appointments").catch(() => ({ items: [] })),
          api(`/attendance/records?date=${attendanceDate}`).catch(() => ({
            items: [],
          })),
          api("/leaves").catch(() => ({ items: [] })),
          api("/performance").catch(() => ({ items: [] })),
          api("/jobs").catch(() => ({ items: [] })),
          api("/applicants").catch(() => ({ items: [] })),
          api("/trainings").catch(() => ({ items: [] })),
          api("/documents").catch(() => ({ items: [] })),
          api("/announcements").catch(() => ({ items: [] })),
        ]);

        setProfiles(p || { manager: null, chairman: null });
        setStaff(pickItems(s, "staff").map(normStaff));
        setPayroll(pay?.payroll || {});
        setHistory(pickItems(hist));
        setReports(rep?.months || []);
        setStudents(pickItems(stu));
        setTeachers(pickItems(tea));
        setBatches(pickItems(bat));
        setNotifications(pickItems(notif));
        setFinance(fin);
        setAttendance(att);
        setAppointments(pickItems(apt));
        setAttendanceRecords(pickItems(attRec));
        setLeaves(pickItems(lv));
        setPerformance(pickItems(perf));
        setJobs(pickItems(jb));
        setApplicants(pickItems(appl));
        setTrainings(pickItems(trn));
        setDocuments(pickItems(docs));
        setAnnouncements(pickItems(anns));
      } catch (err) {
        handleErr(err);
      } finally {
        setLoading(false);
      }
    },
    [month, attendanceDate, handleErr],
  );

  useEffect(() => {
    if (!getToken()) {
      navigate("/chairman-login", { replace: true });
      return;
    }
    loadAll(month);
  }, [navigate, month, loadAll]);

  /* ============================================================
     PROFILE — SAVE / DELETE
     ============================================================ */
  const saveProfile = async (data, exists) => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: String(data.name || "").trim(),
        email: String(data.email || "").trim(),
        phone: String(data.phone || "").trim(),
        designation: String(data.designation || "").trim(),
        address: String(data.address || "").trim(),
        photo: String(data.photo || "").trim(),
        message: String(data.message || "").trim(),
        joinedAt: data.joinedAt || "",
      };
      const res = exists
        ? await api("/profile/chairman", {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await api("/profile/chairman", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      const updated = res.profile || payload;
      setProfiles((prev) => ({ ...prev, chairman: updated }));
      flash(exists ? "Profile updated." : "Profile created.");
      return true;
    } catch (err) {
      handleErr(err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteProfile = async () => {
    if (!window.confirm("Delete chairman profile? This cannot be undone."))
      return;
    try {
      await api("/profile/chairman", { method: "DELETE" });
      setProfiles((prev) => ({ ...prev, chairman: null }));
      flash("Profile deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  /* ============================================================
     DERIVED DATA
     ============================================================ */
  const totalStudents = students.length;
  const totalTeachers = teachers.length;
  const totalStaff = staff.length;
  const totalBatches = batches.length;
  const activeBatches = batches.filter((b) => b.status === "Active").length;
  const activeStaff = staff.filter((s) => s.status === "Active").length;
  const activeStudents = students.filter((s) => s.status === "Active").length;

  const studentsByDept = useMemo(() => {
    const map = {};
    DEPARTMENTS.forEach((d) => (map[d] = 0));
    students.forEach((s) => {
      const d = s.department || "Other";
      map[d] = (map[d] || 0) + 1;
    });
    return map;
  }, [students]);

  const payrollList = useMemo(() => Object.values(payroll || {}), [payroll]);
  const payrollTotal = payrollList.reduce((s, p) => s + payrollCalc(p).net, 0);
  const payrollPaid = payrollList.filter((p) => p.status === "paid").length;
  const payrollDraft = payrollList.filter((p) => p.status !== "paid").length;

  const financeIncome =
    finance?.income?.total ?? finance?.income ?? finance?.totalIncome ?? 0;
  const financeExpense =
    finance?.expense?.total ?? finance?.expense ?? finance?.totalExpense ?? 0;
  const financeNet = finance?.profit ?? financeIncome - financeExpense;

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return staff.filter((s) => {
      if (staffDeptFilter !== "All" && s.department !== staffDeptFilter)
        return false;
      if (staffEmpFilter !== "All" && s.employmentType !== staffEmpFilter)
        return false;
      if (staffStatusFilter !== "All" && s.status !== staffStatusFilter)
        return false;
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.employeeId || "").toLowerCase().includes(q) ||
        (s.designation || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q)
      );
    });
  }, [staff, staffSearch, staffDeptFilter, staffEmpFilter, staffStatusFilter]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentDept !== "All" && s.department !== studentDept) return false;
      if (studentBatchId !== "All" && String(s.batchId) !== studentBatchId)
        return false;
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.studentId || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.course || "").toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, studentDept, studentBatchId]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return teachers.filter((t) => {
      if (teacherDept !== "All" && t.department !== teacherDept) return false;
      if (!q) return true;
      return (
        (t.name || "").toLowerCase().includes(q) ||
        (t.email || "").toLowerCase().includes(q) ||
        (t.phone || "").toLowerCase().includes(q) ||
        (t.designation || "").toLowerCase().includes(q)
      );
    });
  }, [teachers, teacherSearch, teacherDept]);

  const filteredBatches = useMemo(
    () =>
      batches.filter((b) => {
        if (batchDept !== "All" && b.department !== batchDept) return false;
        if (batchStatus !== "All" && b.status !== batchStatus) return false;
        return true;
      }),
    [batches, batchDept, batchStatus],
  );

  const filteredAppointments = useMemo(
    () =>
      appointmentStatus === "All"
        ? appointments
        : appointments.filter((a) => a.status === appointmentStatus),
    [appointments, appointmentStatus],
  );

  const filteredLeaves = useMemo(
    () =>
      leaveStatus === "All"
        ? leaves
        : leaves.filter((l) => l.status === leaveStatus),
    [leaves, leaveStatus],
  );

  /* ============================================================
     RENDER HELPERS
     ============================================================ */
  const Empty = ({ msg }) => (
    <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
      <p className="text-gray-700 font-semibold">{msg}</p>
    </div>
  );

  const SectionHeader = ({ title, subtitle, right }) => (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-lg font-bold text-[#004d5a]">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  );

  /* ============================================================
     PROFILE TAB
     ============================================================ */
  const ProfileTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Chairman Profile"
        subtitle="Your personal information"
      />
      <ProfileSection
        person={profiles.chairman}
        onSave={saveProfile}
        onDelete={deleteProfile}
        saving={saving}
      />
    </div>
  );

  /* ============================================================
     OVERVIEW
     ============================================================ */
  const OverviewTab = (
    <div className="space-y-5">
      <SectionHeader
        title="Institution Overview"
        subtitle={`Snapshot for ${monthLabel(month)}`}
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat
          label="Students"
          value={totalStudents}
          hint={`${activeStudents} active`}
        />
        <Stat label="Teachers" value={totalTeachers} />
        <Stat
          label="Staff"
          value={`${activeStaff}/${totalStaff}`}
          hint="active / total"
        />
        <Stat
          label="Active Batches"
          value={`${activeBatches}/${totalBatches}`}
          hint="active / total"
        />
        <Stat label="Net Payroll" value={taka(payrollTotal)} />
        <Stat
          label="Paid / Draft"
          value={`${payrollPaid} / ${payrollDraft}`}
          tone="text-green-700"
        />
        <Stat
          label="Income"
          value={taka(financeIncome)}
          tone="text-green-700"
        />
        <Stat
          label="Expense"
          value={taka(financeExpense)}
          tone="text-red-700"
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-[#004d5a] mb-3">
            Students by Department
          </h3>
          <div className="space-y-1.5 text-sm">
            {Object.entries(studentsByDept).map(([d, n]) => (
              <div key={d} className="flex justify-between">
                <span className="text-gray-600">{d}</span>
                <b>{n}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-[#004d5a] mb-3">Finance Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Income</span>
              <b className="text-green-700">{taka(financeIncome)}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Total Expense</span>
              <b className="text-red-700">{taka(financeExpense)}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Student Due</span>
              <b className="text-amber-700">{taka(finance?.studentDue)}</b>
            </div>
            <div className="border-t pt-2 flex justify-between">
              <span className="font-semibold">Net Balance</span>
              <b className="text-[#004d5a]">{taka(financeNet)}</b>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex justify-between mb-3">
            <h3 className="font-bold text-[#004d5a]">Notifications</h3>
            <button
              onClick={() => setTab("notifications")}
              className="text-xs text-[#004d5a] hover:underline font-semibold"
            >
              View all
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-gray-400">No notifications</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {notifications.slice(0, 4).map((n) => (
                <li key={n._id} className="border-b border-gray-100 pb-2">
                  <p className="font-semibold text-gray-800 truncate">
                    {n.title || n.type || "—"}
                  </p>
                  <p className="text-xs text-gray-500 line-clamp-2">
                    {n.message}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {fmtDate(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-[#004d5a] mb-3">
            Payroll — {monthLabel(month)}
          </h3>
          {payrollList.length === 0 ? (
            <p className="text-sm text-gray-400">No payroll records.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-gray-500 border-b">
                  <tr>
                    <th className="py-2">Staff</th>
                    <th className="py-2">Net</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payrollList.slice(0, 6).map((p) => {
                    const c = payrollCalc(p);
                    const st = staff.find((s) => s._id === p.staffId);
                    return (
                      <tr key={p._id} className="border-b border-gray-50">
                        <td className="py-1.5">
                          {st?.name || p.staffName || "—"}
                        </td>
                        <td className="py-1.5 font-semibold">{taka(c.net)}</td>
                        <td className="py-1.5">
                          <Badge status={p.status || "draft"} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-[#004d5a] mb-3">
            Recent Leave Requests
          </h3>
          {leaves.length === 0 ? (
            <p className="text-sm text-gray-400">No leave requests.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {leaves.slice(0, 5).map((l) => (
                <li
                  key={l._id}
                  className="flex justify-between items-center border-b border-gray-100 pb-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{l.staffName}</p>
                    <p className="text-xs text-gray-500">
                      {l.leaveType} • {fmtDate(l.fromDate)} →{" "}
                      {fmtDate(l.toDate)}
                    </p>
                  </div>
                  <Badge status={l.status || "Pending"} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-[#004d5a] mb-3">Recent Announcements</h3>
        {announcements.length === 0 ? (
          <p className="text-sm text-gray-400">No announcements yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {announcements.slice(0, 4).map((a) => (
              <li key={a._id} className="border-b border-gray-100 pb-2">
                <div className="flex justify-between gap-2">
                  <p className="font-semibold text-gray-800">{a.title}</p>
                  <Badge status={a.priority || "Normal"} />
                </div>
                <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                  {a.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  /* ============================================================
     STUDENTS
     ============================================================ */
  const StudentsTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Students"
        subtitle={`${filteredStudents.length} of ${students.length}`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2 items-center">
        <input
          value={studentSearch}
          onChange={(e) => setStudentSearch(e.target.value)}
          placeholder="Search name, ID, phone, course…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={studentDept}
          onChange={(e) => setStudentDept(e.target.value)}
          className={`${inputCls} sm:w-44`}
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          value={studentBatchId}
          onChange={(e) => setStudentBatchId(e.target.value)}
          className={`${inputCls} sm:w-56`}
        >
          <option value="All">All Batches</option>
          {batches.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name} ({b.course})
            </option>
          ))}
        </select>
        <button
          onClick={() => loadAll(month)}
          className={btnOutline}
          disabled={loading}
        >
          🔄 Refresh
        </button>
      </div>
      {filteredStudents.length === 0 ? (
        <Empty msg="No students found" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStudents.map((s) => {
            const batch = batches.find(
              (b) => String(b._id) === String(s.batchId),
            );
            return (
              <div
                key={s._id}
                className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} photo={s.photo} size="w-12 h-12" />
                  <div className="min-w-0">
                    <p className="font-bold truncate">{s.name}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {s.department} • {s.course}
                    </p>
                  </div>
                </div>
                <div className="mt-3 text-xs space-y-1 text-gray-600">
                  {s.studentId && <div>ID: {s.studentId}</div>}
                  {s.phone && <div>📞 {s.phone}</div>}
                  {batch && <div className="truncate">🎓 {batch.name}</div>}
                  <div>
                    Fee: {taka(s.courseFee)} • Due:{" "}
                    <b className="text-red-700">{taka(s.dueAmount)}</b>
                  </div>
                </div>
                <div className="mt-3 flex gap-2 items-center">
                  <Badge status={s.status} />
                  <Badge status={s.paymentStatus || "Unpaid"} />
                  <button
                    onClick={() => setModal({ type: "view-student", data: s })}
                    className="ml-auto text-xs font-semibold text-[#004d5a] hover:underline"
                  >
                    View
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  /* ============================================================
     TEACHERS
     ============================================================ */
  const TeachersTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Teachers"
        subtitle={`${filteredTeachers.length} of ${teachers.length}`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2 items-center">
        <input
          value={teacherSearch}
          onChange={(e) => setTeacherSearch(e.target.value)}
          placeholder="Search name, email, phone…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={teacherDept}
          onChange={(e) => setTeacherDept(e.target.value)}
          className={`${inputCls} sm:w-48`}
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>
      {filteredTeachers.length === 0 ? (
        <Empty msg="No teachers found" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredTeachers.map((t) => (
            <div
              key={t._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex items-center gap-3">
                <Avatar
                  name={t.name}
                  photo={t.photo || t.profileImage}
                  size="w-12 h-12"
                />
                <div className="min-w-0">
                  <p className="font-bold truncate">{t.name}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {t.designation} • {t.department}
                  </p>
                </div>
              </div>
              <div className="mt-3 text-xs space-y-1 text-gray-600">
                {t.email && <div className="truncate">✉ {t.email}</div>}
                {t.phone && <div>📞 {t.phone}</div>}
                {t.qualification && (
                  <div className="truncate">🎓 {t.qualification}</div>
                )}
                <div>Salary: {taka(t.baseSalary)}</div>
              </div>
              <div className="mt-3 flex gap-2 items-center">
                <Badge status={t.status} />
                <button
                  onClick={() => setModal({ type: "view-teacher", data: t })}
                  className="ml-auto text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  /* ============================================================
     BATCHES
     ============================================================ */
  const BatchesTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Batches & Courses"
        subtitle={`${filteredBatches.length} of ${batches.length}`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2 items-center">
        <select
          value={batchDept}
          onChange={(e) => setBatchDept(e.target.value)}
          className={`${inputCls} sm:w-48`}
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          value={batchStatus}
          onChange={(e) => setBatchStatus(e.target.value)}
          className={`${inputCls} sm:w-40`}
        >
          <option value="All">All Status</option>
          <option>Active</option>
          <option>Upcoming</option>
          <option>Completed</option>
          <option>Cancelled</option>
        </select>
      </div>
      {filteredBatches.length === 0 ? (
        <Empty msg="No batches found" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredBatches.map((b) => (
            <div
              key={b._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between items-start">
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 truncate">{b.name}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {b.course} • {b.department}
                  </p>
                </div>
                <Badge status={b.status} />
              </div>
              <div className="mt-3 text-xs text-gray-600 space-y-1">
                {b.teacher && <div className="truncate">👨‍🏫 {b.teacher}</div>}
                {b.schedule && <div className="truncate">🕐 {b.schedule}</div>}
                <div>👥 {b.students || 0} students</div>
              </div>
              <div className="mt-3 pt-2 border-t flex gap-2">
                <button
                  onClick={() => setModal({ type: "view-batch", data: b })}
                  className="text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  /* ============================================================
     STAFF
     ============================================================ */
  const StaffTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Staff Directory"
        subtitle={`${filteredStaff.length} of ${staff.length}`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2">
        <input
          value={staffSearch}
          onChange={(e) => setStaffSearch(e.target.value)}
          placeholder="Search…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={staffDeptFilter}
          onChange={(e) => setStaffDeptFilter(e.target.value)}
          className={`${inputCls} sm:w-44`}
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
          <option>Administration</option>
          <option>Accounts</option>
          <option>Support</option>
        </select>
        <select
          value={staffEmpFilter}
          onChange={(e) => setStaffEmpFilter(e.target.value)}
          className={`${inputCls} sm:w-40`}
        >
          <option value="All">All Types</option>
          {EMPLOYMENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          value={staffStatusFilter}
          onChange={(e) => setStaffStatusFilter(e.target.value)}
          className={`${inputCls} sm:w-36`}
        >
          <option value="All">All Status</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
      </div>
      {filteredStaff.length === 0 ? (
        <Empty msg="No staff found" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStaff.map((s) => (
            <div
              key={s._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex items-center gap-3">
                <Avatar name={s.name} photo={s.photo} size="w-12 h-12" />
                <div className="min-w-0">
                  <p className="font-bold truncate">{s.name}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {s.designation} • {s.department}
                  </p>
                </div>
              </div>
              <div className="mt-3 text-xs space-y-1 text-gray-600">
                {s.employeeId && <div>ID: {s.employeeId}</div>}
                {s.phone && <div>📞 {s.phone}</div>}
                <div>Gross: {taka(salaryGross(s.salary))}</div>
              </div>
              <div className="mt-3 flex gap-2">
                <Badge status={s.status} />
                <button
                  onClick={() => setModal({ type: "view-staff", data: s })}
                  className="ml-auto text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  /* ============================================================
     PAYROLL
     ============================================================ */
  const PayrollTab = (
    <div className="space-y-4">
      <SectionHeader
        title={`Payroll — ${monthLabel(month)}`}
        subtitle={`${payrollList.length} records`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap items-center gap-3">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className={`${inputCls} sm:w-44`}
        />
        <div className="flex gap-2 flex-wrap text-sm">
          <span className="px-2 py-1 bg-green-50 text-green-800 rounded font-semibold">
            Paid: {payrollPaid}
          </span>
          <span className="px-2 py-1 bg-amber-50 text-amber-800 rounded font-semibold">
            Draft: {payrollDraft}
          </span>
          <span className="px-2 py-1 bg-[#004d5a]/10 text-[#004d5a] rounded font-semibold">
            Net: {taka(payrollTotal)}
          </span>
        </div>
      </div>
      {payrollList.length === 0 ? (
        <Empty msg="No payroll records for this month" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500 border-b bg-gray-50">
              <tr>
                <th className="p-3">Staff</th>
                <th className="p-3">Gross</th>
                <th className="p-3">Deductions</th>
                <th className="p-3">Net</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {payrollList.map((p) => {
                const c = payrollCalc(p);
                const st = staff.find((s) => s._id === p.staffId);
                return (
                  <tr
                    key={p._id}
                    className="border-b border-gray-50 hover:bg-gray-50"
                  >
                    <td className="p-3">{st?.name || p.staffName || "—"}</td>
                    <td className="p-3">{taka(c.gross)}</td>
                    <td className="p-3 text-red-700">
                      {taka(c.totalDeductions)}
                    </td>
                    <td className="p-3 font-bold">{taka(c.net)}</td>
                    <td className="p-3">
                      <Badge status={p.status || "draft"} />
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() =>
                          setModal({ type: "view-payroll", data: p, staff: st })
                        }
                        className="text-xs font-semibold text-[#004d5a] hover:underline"
                      >
                        Slip
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  /* ============================================================
     HISTORY / REPORTS
     ============================================================ */
  const HistoryTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Payment History"
        subtitle={`${history.length} entries`}
      />
      {history.length === 0 ? (
        <Empty msg="No payment history yet" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500 border-b bg-gray-50">
              <tr>
                <th className="p-3">Staff</th>
                <th className="p-3">Month</th>
                <th className="p-3">Net</th>
                <th className="p-3">Paid On</th>
                <th className="p-3">Method</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h._id} className="border-b border-gray-50">
                  <td className="p-3">{h.staffName || "—"}</td>
                  <td className="p-3">{monthLabel(h.month)}</td>
                  <td className="p-3 font-semibold">
                    {taka(payrollCalc(h).net)}
                  </td>
                  <td className="p-3">{fmtDate(h.paidAt)}</td>
                  <td className="p-3">{h.paymentMethod || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const ReportsTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Monthly Reports"
        subtitle={`Year ${month.slice(0, 4)}`}
      />
      {reports.length === 0 ? (
        <Empty msg="No reports available" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500 border-b bg-gray-50">
              <tr>
                <th className="p-3">Month</th>
                <th className="p-3">Count</th>
                <th className="p-3">Total</th>
                <th className="p-3">Paid</th>
                <th className="p-3">Due</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.month} className="border-b border-gray-50">
                  <td className="p-3">{monthLabel(r.month)}</td>
                  <td className="p-3">{r.count || 0}</td>
                  <td className="p-3 font-semibold">{taka(r.total)}</td>
                  <td className="p-3 text-green-700">{taka(r.paid)}</td>
                  <td className="p-3 text-red-700">{taka(r.due)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  /* ============================================================
     APPOINTMENTS
     ============================================================ */
  const AppointmentsTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Appointments"
        subtitle={`${filteredAppointments.length} of ${appointments.length}`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3">
        <select
          value={appointmentStatus}
          onChange={(e) => setAppointmentStatus(e.target.value)}
          className={`${inputCls} sm:w-44`}
        >
          <option value="All">All Status</option>
          <option>Pending</option>
          <option>Approved</option>
          <option>Rejected</option>
          <option>Completed</option>
        </select>
      </div>
      {filteredAppointments.length === 0 ? (
        <Empty msg="No appointments" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredAppointments.map((a) => (
            <div
              key={a._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between">
                <p className="font-bold">
                  {a.fullName ||
                    `${a.firstName || ""} ${a.lastName || ""}`.trim() ||
                    a.name ||
                    "—"}
                </p>
                <Badge status={a.status || "Pending"} />
              </div>
              <div className="mt-2 text-xs text-gray-600 space-y-1">
                {a.phone && <div>📞 {a.phone}</div>}
                {a.email && <div className="truncate">✉ {a.email}</div>}
                {a.service && <div>🎯 {a.service}</div>}
                {a.subject && <div>📌 {a.subject}</div>}
                {a.message && (
                  <div className="line-clamp-3">📝 {a.message}</div>
                )}
                <div className="text-gray-400 pt-1">
                  Applied: {fmtDate(a.createdAt)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  /* ============================================================
     ATTENDANCE
     ============================================================ */
  const AttendanceTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Attendance"
        subtitle={`Date: ${fmtDate(attendanceDate)}`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2">
        <input
          type="date"
          value={attendanceDate}
          onChange={(e) => setAttendanceDate(e.target.value)}
          className={`${inputCls} sm:w-44`}
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat
          label="Present Today"
          value={attendance?.present ?? "—"}
          tone="text-green-700"
        />
        <Stat
          label="Absent Today"
          value={attendance?.absent ?? "—"}
          tone="text-red-700"
        />
        <Stat label="Total Records" value={attendance?.total ?? "—"} />
        <Stat
          label="Date"
          value={attendance?.today || fmtDate(attendanceDate)}
        />
      </div>
      {attendanceRecords.length === 0 ? (
        <Empty msg="No attendance records for this date" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500 border-b bg-gray-50">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Check In</th>
                <th className="p-3">Check Out</th>
              </tr>
            </thead>
            <tbody>
              {attendanceRecords.map((r) => (
                <tr key={r._id} className="border-b border-gray-50">
                  <td className="p-3">
                    {r.name || r.staffName || r.studentName || "—"}
                  </td>
                  <td className="p-3">{r.role || r.type || "Staff"}</td>
                  <td className="p-3">
                    <Badge status={r.status || "Pending"} />
                  </td>
                  <td className="p-3">{r.checkIn || "—"}</td>
                  <td className="p-3">{r.checkOut || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  /* ============================================================
     LEAVES
     ============================================================ */
  const LeavesTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Leave Management"
        subtitle={`${filteredLeaves.length} of ${leaves.length} requests`}
      />
      <div className="bg-white rounded-xl border border-gray-200 p-3">
        <select
          value={leaveStatus}
          onChange={(e) => setLeaveStatus(e.target.value)}
          className={`${inputCls} sm:w-44`}
        >
          <option value="All">All Status</option>
          <option>Pending</option>
          <option>Approved</option>
          <option>Rejected</option>
        </select>
      </div>
      {filteredLeaves.length === 0 ? (
        <Empty msg="No leave requests" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredLeaves.map((l) => (
            <div
              key={l._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold">{l.staffName}</p>
                  <p className="text-xs text-gray-500">{l.leaveType}</p>
                </div>
                <Badge status={l.status || "Pending"} />
              </div>
              <div className="mt-2 text-xs text-gray-600 space-y-1">
                <div>
                  📅 {fmtDate(l.fromDate)} → {fmtDate(l.toDate)}
                </div>
                {l.days && <div>📊 {l.days} days</div>}
                {l.reason && <div className="line-clamp-2">📝 {l.reason}</div>}
                {l.approvedBy && <div>✅ {l.approvedBy}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  /* ============================================================
     PERFORMANCE
     ============================================================ */
  const PerformanceTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Performance Reviews"
        subtitle={`${performance.length} reviews`}
      />
      {performance.length === 0 ? (
        <Empty msg="No performance reviews" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500 border-b bg-gray-50">
              <tr>
                <th className="p-3">Staff</th>
                <th className="p-3">Period</th>
                <th className="p-3">Overall</th>
                <th className="p-3">Rating</th>
                <th className="p-3">Strengths</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {performance.map((p) => (
                <tr key={p._id} className="border-b border-gray-50">
                  <td className="p-3">{p.staffName}</td>
                  <td className="p-3">{p.period}</td>
                  <td className="p-3 font-bold text-[#004d5a]">
                    {p.overall ?? p.overallScore ?? "—"}%
                  </td>
                  <td className="p-3">
                    <Badge status={p.rating || "—"} />
                  </td>
                  <td className="p-3 text-xs text-gray-600 line-clamp-1">
                    {p.strengths || "—"}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() =>
                        setModal({ type: "view-performance", data: p })
                      }
                      className="text-xs font-semibold text-[#004d5a] hover:underline"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  /* ============================================================
     RECRUITMENT
     ============================================================ */
  const RecruitmentTab = (
    <div className="space-y-4">
      <SectionHeader title="Recruitment" />
      <div className="flex gap-2">
        <button
          onClick={() => setRecruitmentTab("jobs")}
          className={`px-4 py-2 rounded-lg font-semibold ${recruitmentTab === "jobs" ? "bg-[#004d5a] text-white" : "bg-white border"}`}
        >
          Jobs ({jobs.length})
        </button>
        <button
          onClick={() => setRecruitmentTab("applicants")}
          className={`px-4 py-2 rounded-lg font-semibold ${recruitmentTab === "applicants" ? "bg-[#004d5a] text-white" : "bg-white border"}`}
        >
          Applicants ({applicants.length})
        </button>
      </div>
      {recruitmentTab === "jobs" &&
        (jobs.length === 0 ? (
          <Empty msg="No jobs posted" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {jobs.map((j) => (
              <div
                key={j._id}
                className="bg-white rounded-xl border border-gray-200 p-4"
              >
                <div className="flex justify-between">
                  <p className="font-bold">{j.title}</p>
                  <Badge status={j.status || "Open"} />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {j.department} • {j.type}
                </p>
                <div className="mt-2 text-xs text-gray-600 space-y-1">
                  {j.location && <div>📍 {j.location}</div>}
                  {j.salary && <div>💰 {j.salary}</div>}
                  {j.description && (
                    <div className="line-clamp-2">📝 {j.description}</div>
                  )}
                  {j.requirements && (
                    <div className="line-clamp-2">✅ {j.requirements}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      {recruitmentTab === "applicants" &&
        (applicants.length === 0 ? (
          <Empty msg="No applicants" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {applicants.map((a) => (
              <div
                key={a._id}
                className="bg-white rounded-xl border border-gray-200 p-4"
              >
                <div className="flex justify-between">
                  <p className="font-bold">{a.name}</p>
                  <Badge status={a.stage || "Applied"} />
                </div>
                <p className="text-xs text-gray-500 mt-1">{a.jobTitle}</p>
                <div className="mt-2 text-xs text-gray-600 space-y-1">
                  {a.email && <div className="truncate">✉ {a.email}</div>}
                  {a.phone && <div>📞 {a.phone}</div>}
                  {a.interviewDate && (
                    <div>📅 Interview: {fmtDate(a.interviewDate)}</div>
                  )}
                  {a.coverLetter && (
                    <div className="line-clamp-2">📝 {a.coverLetter}</div>
                  )}
                  {a.resumeUrl && (
                    <a
                      href={a.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#004d5a] hover:underline"
                    >
                      📎 Resume
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
    </div>
  );

  /* ============================================================
     TRAINING / DOCUMENTS / ANNOUNCEMENTS / NOTIFICATIONS
     ============================================================ */
  const TrainingTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Training"
        subtitle={`${trainings.length} sessions`}
      />
      {trainings.length === 0 ? (
        <Empty msg="No training sessions" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {trainings.map((t) => (
            <div
              key={t._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between">
                <p className="font-bold">{t.title}</p>
                <Badge status={t.status || "Scheduled"} />
              </div>
              <div className="mt-2 text-xs text-gray-600 space-y-1">
                {t.trainer && <div>👨‍🏫 {t.trainer}</div>}
                {t.date && <div>📅 {fmtDate(t.date)}</div>}
                {t.duration && <div>⏱ {t.duration}</div>}
                {t.location && <div>📍 {t.location}</div>}
                <div>👥 {t.participants?.length || 0} participants</div>
                {t.description && (
                  <div className="line-clamp-2">📝 {t.description}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const DocumentsTab = (
    <div className="space-y-4">
      <SectionHeader title="Documents" subtitle={`${documents.length} files`} />
      {documents.length === 0 ? (
        <Empty msg="No documents" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500 border-b bg-gray-50">
              <tr>
                <th className="p-3">Title</th>
                <th className="p-3">Staff</th>
                <th className="p-3">Type</th>
                <th className="p-3">Expiry</th>
                <th className="p-3">File</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d._id} className="border-b border-gray-50">
                  <td className="p-3 font-medium">{d.title}</td>
                  <td className="p-3">{d.staffName}</td>
                  <td className="p-3">{d.type}</td>
                  <td className="p-3">
                    {d.expiryDate ? fmtDate(d.expiryDate) : "—"}
                  </td>
                  <td className="p-3">
                    {d.fileUrl ? (
                      <a
                        href={d.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#004d5a] hover:underline"
                      >
                        Open
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const AnnouncementsTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Announcements"
        subtitle={`${announcements.length} posts`}
      />
      {announcements.length === 0 ? (
        <Empty msg="No announcements" />
      ) : (
        <div className="space-y-2">
          {announcements.map((a) => (
            <div
              key={a._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold">
                    {a.pinned && "📌 "}
                    {a.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {fmtDate(a.createdAt)} {a.author && `• ${a.author}`}
                  </p>
                </div>
                <Badge status={a.priority || "Normal"} />
              </div>
              <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                {a.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const NotificationsTab = (
    <div className="space-y-4">
      <SectionHeader
        title="Notifications"
        subtitle={`${notifications.length} entries`}
      />
      {notifications.length === 0 ? (
        <Empty msg="No notifications" />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n._id}
              className="bg-white rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between items-start">
                <div className="min-w-0">
                  <p className="font-bold text-gray-900">
                    {n.title || n.type || "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {fmtDate(n.createdAt)}
                  </p>
                </div>
                <Badge status={n.type || "info"} />
              </div>
              <p className="mt-2 text-sm text-gray-700">{n.message}</p>
              {(n.studentName || n.course || n.department) && (
                <div className="mt-2 text-xs text-gray-500 space-y-0.5">
                  {n.studentName && <div>👤 {n.studentName}</div>}
                  {n.course && <div>📚 {n.course}</div>}
                  {n.department && <div>🏛 {n.department}</div>}
                  {n.phone && <div>📞 {n.phone}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  /* ============================================================
     FINANCE
     ============================================================ */
  const FinanceTab = (
    <div className="space-y-4">
      <SectionHeader title={`Finance — ${monthLabel(month)}`} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat
          label="Income"
          value={taka(financeIncome)}
          tone="text-green-700"
        />
        <Stat
          label="Expense"
          value={taka(financeExpense)}
          tone="text-red-700"
        />
        <Stat label="Net Balance" value={taka(financeNet)} />
        <Stat label="Payroll (month)" value={taka(payrollTotal)} />
      </div>
      {finance && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-bold text-[#004d5a] mb-3">Breakdown</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Student Fee Income</span>
              <b className="text-green-700">
                {taka(finance?.income?.studentFee)}
              </b>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Payroll Expense</span>
              <b className="text-red-700">{taka(finance?.expense?.payroll)}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Payroll Paid</span>
              <b>{taka(finance?.payrollPaid)}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Student Due</span>
              <b className="text-amber-700">{taka(finance?.studentDue)}</b>
            </div>
            <div className="border-t pt-2 flex justify-between">
              <span className="font-semibold">Profit</span>
              <b className="text-[#004d5a]">{taka(finance?.profit)}</b>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  /* ============================================================
     RENDER MAP
     ============================================================ */
  const renderTab = () => {
    switch (tab) {
      case "profile":
        return ProfileTab;
      case "overview":
        return OverviewTab;
      case "students":
        return StudentsTab;
      case "teachers":
        return TeachersTab;
      case "batches":
        return BatchesTab;
      case "appointments":
        return AppointmentsTab;
      case "attendance":
        return AttendanceTab;
      case "leaves":
        return LeavesTab;
      case "performance":
        return PerformanceTab;
      case "recruitment":
        return RecruitmentTab;
      case "training":
        return TrainingTab;
      case "documents":
        return DocumentsTab;
      case "announcements":
        return AnnouncementsTab;
      case "notifications":
        return NotificationsTab;
      case "finance":
        return FinanceTab;
      case "staff":
        return StaffTab;
      case "payroll":
        return PayrollTab;
      case "history":
        return HistoryTab;
      case "reports":
        return ReportsTab;
      default:
        return OverviewTab;
    }
  };

  /* ============================================================
     DETAIL MODALS
     ============================================================ */
  const DetailModal = () => {
    if (!modal) return null;

    if (modal.type === "view-student") {
      const s = modal.data;
      const batch = batches.find((b) => String(b._id) === String(s.batchId));
      const rows = [
        ["Student ID", s.studentId],
        ["Full Name", s.name],
        ["Phone", s.phone],
        ["Email", s.email],
        ["Gender", s.gender],
        ["Department", s.department],
        ["Course", s.course],
        ["Batch", batch?.name],
        ["Course Fee", taka(s.courseFee)],
        ["Scholarship", taka(s.scholarshipAmount)],
        ["Paid Amount", taka(s.paidAmount)],
        ["Due Amount", taka(s.dueAmount)],
        ["Monthly Fee", taka(s.monthlyFee)],
        ["Payment Method", s.paymentMethod],
        ["Payment Status", s.paymentStatus],
        ["Admission Date", s.admissionDate && fmtDate(s.admissionDate)],
        ["Status", s.status],
        ["Remarks", s.remarks],
        ["Notes", s.notes],
      ];
      return (
        <Modal open onClose={() => setModal(null)} title="Student Details" wide>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={s.name} photo={s.photo} size="w-16 h-16" />
              <div>
                <h3 className="text-xl font-bold">{s.name}</h3>
                <p className="text-sm text-gray-500">
                  {s.department} • {s.course}
                </p>
                <div className="mt-1 flex gap-1 flex-wrap">
                  <Badge status={s.status} />
                  <Badge status={s.paymentStatus || "Unpaid"} />
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              {rows.map(([k, v]) => (
                <KV key={k} k={k} v={v} />
              ))}
            </dl>
            {s.paidMonths?.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-2">
                  Payment History
                </h4>
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-gray-500 border-b">
                      <tr>
                        <th className="p-2">Month</th>
                        <th className="p-2">Amount</th>
                        <th className="p-2">Method</th>
                        <th className="p-2">Note</th>
                        <th className="p-2">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.paidMonths.map((p) => (
                        <tr key={p._id} className="border-b border-gray-50">
                          <td className="p-2">{monthLabel(p.month)}</td>
                          <td className="p-2 font-semibold">
                            {taka(p.amount)}
                          </td>
                          <td className="p-2">{p.method || "—"}</td>
                          <td className="p-2 text-xs">{p.note || "—"}</td>
                          <td className="p-2 text-xs">{fmtDate(p.paidAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="flex justify-end pt-2 border-t">
              <button onClick={() => setModal(null)} className={btnOutline}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      );
    }

    if (modal.type === "view-teacher") {
      const t = modal.data;
      const rows = [
        ["Full Name", t.name],
        ["Email", t.email],
        ["Phone", t.phone],
        ["Gender", t.gender],
        ["Designation", t.designation],
        ["Department", t.department],
        ["Qualification", t.qualification],
        ["Join Date", t.joinDate && fmtDate(t.joinDate)],
        ["Base Salary", taka(t.baseSalary)],
        ["Per Class Rate", taka(t.perClassRate)],
        ["Address", t.address],
        ["Bio", t.bio],
        ["Remarks", t.remarks],
        ["Status", t.status],
      ];
      return (
        <Modal open onClose={() => setModal(null)} title="Teacher Details" wide>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar
                name={t.name}
                photo={t.photo || t.profileImage}
                size="w-16 h-16"
              />
              <div>
                <h3 className="text-xl font-bold">{t.name}</h3>
                <p className="text-sm text-gray-500">
                  {t.designation} • {t.department}
                </p>
                <div className="mt-1">
                  <Badge status={t.status} />
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              {rows.map(([k, v]) => (
                <KV key={k} k={k} v={v} />
              ))}
            </dl>
            {t.classSchedule?.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-2">
                  Class Schedule
                </h4>
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-gray-500 border-b">
                      <tr>
                        <th className="p-2">Day</th>
                        <th className="p-2">Class</th>
                        <th className="p-2">Subject</th>
                        <th className="p-2">Time</th>
                        <th className="p-2">Room</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.classSchedule.map((c) => (
                        <tr key={c._id} className="border-b border-gray-50">
                          <td className="p-2">{c.day}</td>
                          <td className="p-2">{c.class}</td>
                          <td className="p-2">{c.subject}</td>
                          <td className="p-2">{c.time}</td>
                          <td className="p-2">{c.room || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="flex justify-end pt-2 border-t">
              <button onClick={() => setModal(null)} className={btnOutline}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      );
    }

    if (modal.type === "view-batch") {
      const b = modal.data;
      const rows = [
        ["Batch Name", b.name],
        ["Course", b.course],
        ["Department", b.department],
        ["Gender", b.gender],
        ["Teacher", b.teacher],
        ["Schedule", b.schedule],
        ["Students", b.students || 0],
        ["Status", b.status],
        ["Batch Type", b.batchType],
        ["Is Running", b.isRunningBatch ? "Yes" : "No"],
        ["Seed Key", b.seedKey],
        ["Description", b.description],
        ["Created", b.createdAt && fmtDate(b.createdAt)],
      ];
      return (
        <Modal open onClose={() => setModal(null)} title="Batch Details" wide>
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold">{b.name}</h3>
              <p className="text-sm text-gray-500">
                {b.course} • {b.department}
              </p>
              <div className="mt-1">
                <Badge status={b.status} />
              </div>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              {rows.map(([k, v]) => (
                <KV key={k} k={k} v={v} />
              ))}
            </dl>
            {b.videos?.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-2">
                  Videos ({b.videos.length})
                </h4>
                <ul className="space-y-1 text-sm">
                  {b.videos.map((v, i) => (
                    <li key={i}>
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#004d5a] hover:underline"
                      >
                        🎬 {v.title || `Video ${i + 1}`}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end pt-2 border-t">
              <button onClick={() => setModal(null)} className={btnOutline}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      );
    }

    if (modal.type === "view-staff") {
      const s = modal.data;
      const sections = [
        [
          "Basic",
          [
            ["Employee ID", s.employeeId],
            ["Full Name", s.name],
            ["Staff Type", staffTypeLabel(s)],
            ["Designation", s.designation],
            ["Department", s.department],
            ["Father's Name", s.fatherName],
            ["Date of Birth", s.dob && fmtDate(s.dob)],
            ["NID", s.nid],
            ["Blood Group", s.bloodGroup],
            ["Phone", s.phone],
            ["Emergency Contact", s.emergencyContact],
            ["Email", s.email],
          ],
        ],
        [
          "Employment",
          [
            ["Type", s.employmentType],
            ["Join Date", s.joinDate && fmtDate(s.joinDate)],
            ["Qualification", s.qualification],
            ["Experience", s.experienceYears ? `${s.experienceYears} yrs` : ""],
            ["Working Hours", s.workingHours],
            ["Status", s.status],
            ["Remarks", s.remarks],
          ],
        ],
        [
          "Salary (Monthly)",
          [
            ["Basic", taka(s.salary?.basic)],
            ["House Rent", taka(s.salary?.houseRent)],
            ["Transport", taka(s.salary?.transport)],
            ["Medical", taka(s.salary?.medical)],
            ["Other Allowance", taka(s.salary?.otherAllowance)],
            ["Gross", taka(salaryGross(s.salary))],
          ],
        ],
        [
          "Bank Details",
          [
            ["Account Name", s.bank?.accountName],
            ["Account Number", s.bank?.accountNumber],
            ["Bank Name", s.bank?.bankName],
            ["Branch", s.bank?.branch],
            ["Routing Number", s.bank?.routingNumber],
          ],
        ],
      ];
      return (
        <Modal open onClose={() => setModal(null)} title="Staff Details" wide>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={s.name} photo={s.photo} size="w-16 h-16" />
              <div>
                <h3 className="text-xl font-bold">{s.name}</h3>
                <p className="text-sm text-gray-500">
                  {s.designation} • {s.department}
                </p>
                <div className="mt-1">
                  <Badge status={s.status} />
                </div>
              </div>
            </div>
            {sections.map(([title, rows]) => (
              <div key={title}>
                <h4 className="text-sm font-bold text-[#004d5a] mb-2">
                  {title}
                </h4>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  {rows.map(([k, v]) => (
                    <KV key={k} k={k} v={v} />
                  ))}
                </dl>
              </div>
            ))}
            {s.notes && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-2">Notes</h4>
                <p className="text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-lg p-3 whitespace-pre-wrap">
                  {s.notes}
                </p>
              </div>
            )}
            <div className="flex justify-end pt-2 border-t">
              <button onClick={() => setModal(null)} className={btnOutline}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      );
    }

    if (modal.type === "view-payroll") {
      const p = modal.data;
      const st = modal.staff;
      const c = payrollCalc(p);
      return (
        <Modal open onClose={() => setModal(null)} title="Salary Slip" wide>
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white rounded-xl p-5">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide opacity-80">
                    Tarbiyah Online Academy
                  </p>
                  <h3 className="text-xl font-bold mt-1">Salary Slip</h3>
                  <p className="text-sm opacity-90">{monthLabel(p.month)}</p>
                </div>
                <Badge status={p.status || "draft"} />
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="opacity-75">Employee:</span>{" "}
                  <b>{st?.name || p.staffName || "—"}</b>
                </div>
                <div>
                  <span className="opacity-75">Employee ID:</span>{" "}
                  {st?.employeeId || "—"}
                </div>
                <div>
                  <span className="opacity-75">Designation:</span>{" "}
                  {st?.designation || "—"}
                </div>
                <div>
                  <span className="opacity-75">Department:</span>{" "}
                  {st?.department || "—"}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <h4 className="font-bold text-green-700 mb-3">Earnings</h4>
                <div className="space-y-2 text-sm">
                  {[
                    ["Basic", p.basic],
                    ["House Rent", p.houseRent],
                    ["Transport", p.transport],
                    ["Medical", p.medical],
                    ["Other Allowance", p.otherAllowance],
                    ["Bonus", p.bonus],
                    ["Overtime", p.overtimeAmount],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between">
                      <span className="text-gray-600">{l}</span>
                      <b>{taka(v)}</b>
                    </div>
                  ))}
                  <div className="border-t pt-2 flex justify-between font-bold text-green-700">
                    <span>Total Earnings</span>
                    <span>{taka(c.totalEarnings)}</span>
                  </div>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <h4 className="font-bold text-red-700 mb-3">Deductions</h4>
                <div className="space-y-2 text-sm">
                  {[
                    ["Tax", p.tax],
                    ["Provident Fund", p.providentFund],
                    ["Absent Deduction", p.absentDeduction],
                    ["Loan / Advance", p.loan],
                    ["Other", p.otherDeduction],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between">
                      <span className="text-gray-600">{l}</span>
                      <b>{taka(v)}</b>
                    </div>
                  ))}
                  <div className="border-t pt-2 flex justify-between font-bold text-red-700">
                    <span>Total Deductions</span>
                    <span>{taka(c.totalDeductions)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white rounded-xl p-5 flex justify-between items-center">
              <div>
                <p className="text-sm opacity-80">Net Pay</p>
                <p className="text-3xl font-bold mt-1">{taka(c.net)}</p>
              </div>
              <div className="text-right text-sm opacity-90">
                <p>Absent Days: {p.absentDays || 0}</p>
                <p>Overtime Hours: {p.overtimeHours || 0}</p>
                <p>Method: {p.paymentMethod || "—"}</p>
              </div>
            </div>
            {p.status === "paid" && (
              <div className="text-sm text-green-800 bg-green-50 border border-green-200 px-3 py-2 rounded-lg">
                ✅ Paid on {fmtDate(p.paidAt)} via {p.paymentMethod || "Cash"}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button onClick={() => window.print()} className={btnOutline}>
                🖨 Print
              </button>
              <button onClick={() => setModal(null)} className={btnOutline}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      );
    }

    if (modal.type === "view-performance") {
      const p = modal.data;
      const scores = p.scores || {};
      const kpi = [
        ["Student Progress", scores.studentProgress, 30],
        ["Class Quality", scores.classQuality, 25],
        ["Attendance", scores.attendance, 20],
        ["Punctuality", scores.punctuality, 15],
        ["Professional Dev", scores.professionalDev, 10],
      ];
      return (
        <Modal open onClose={() => setModal(null)} title="Performance Review">
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold">{p.staffName}</h3>
              <p className="text-sm text-gray-500">Period: {p.period}</p>
              <div className="mt-1 flex gap-1">
                <Badge status={p.rating || "—"} />
                <span className="text-xs font-bold text-[#004d5a]">
                  Overall: {p.overall ?? "—"}%
                </span>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#004d5a] mb-2">
                KPI Scores
              </h4>
              <div className="space-y-1.5 text-sm">
                {kpi.map(([label, score, weight]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-gray-600">
                      {label}{" "}
                      <span className="text-xs text-gray-400">({weight}%)</span>
                    </span>
                    <b>{score || 0}/100</b>
                  </div>
                ))}
              </div>
            </div>
            {p.strengths && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-1">
                  Strengths
                </h4>
                <p className="text-sm text-gray-700 bg-green-50 border border-green-200 rounded p-2">
                  {p.strengths}
                </p>
              </div>
            )}
            {p.improvements && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-1">
                  Areas for Improvement
                </h4>
                <p className="text-sm text-gray-700 bg-amber-50 border border-amber-200 rounded p-2">
                  {p.improvements}
                </p>
              </div>
            )}
            {p.notes && (
              <div>
                <h4 className="text-sm font-bold text-[#004d5a] mb-1">Notes</h4>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {p.notes}
                </p>
              </div>
            )}
            <div className="flex justify-end pt-2 border-t">
              <button onClick={() => setModal(null)} className={btnOutline}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      );
    }

    return null;
  };

  /* ============================================================
     MAIN RENDER — with LOGOUT in header AND sidebar
     ========================================================== */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER — Logout button visible here */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="lg:hidden w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-xl"
            >
              ☰
            </button>
            <img
              src={logo}
              alt="logo"
              className="h-9 w-9 rounded-full object-contain bg-white"
            />
            <div className="leading-tight">
              <h1 className="font-bold text-[#004d5a] text-sm sm:text-base">
                Chairman Dashboard
              </h1>
              <p className="text-[10px] sm:text-xs text-gray-500">
                Tarbiyah Online Academy
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="hidden sm:block border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
            />
            <button
              onClick={() => loadAll(month)}
              disabled={loading}
              className={btnOutline}
            >
              🔄
            </button>

            {/* 🔴 LOGOUT BUTTON — HEADER */}
            <button
              onClick={logout}
              className="px-4 py-2 rounded-lg bg-red-600 text-white font-bold text-sm hover:bg-red-700 shadow-sm"
            >
              🚪 Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* SIDEBAR — Logout button also here */}
        <aside
          className={`${menuOpen ? "block" : "hidden"} lg:block fixed lg:sticky top-[60px] left-0 z-20 w-64 h-[calc(100vh-60px)] overflow-y-auto bg-white border-r border-gray-200`}
        >
          <nav className="p-3 space-y-1 flex flex-col h-full">
            <div className="flex-1 space-y-1">
              {MENU.map((m) => (
                <button
                  key={m.key}
                  onClick={() => {
                    setTab(m.key);
                    setMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${tab === m.key ? "bg-[#004d5a] text-white" : "text-gray-700 hover:bg-gray-100"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* 🚪 LOGOUT BUTTON — SIDEBAR (bottom) */}
            <button
              onClick={logout}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 mt-2"
            >
              🚪 Logout
            </button>
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-6 max-w-full overflow-x-hidden">
          {notice && (
            <div className="mb-4 text-sm text-green-800 bg-green-50 border border-green-200 px-3 py-2 rounded-lg">
              {notice}
            </div>
          )}
          {error && (
            <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}
          {loading && staff.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
              Loading dashboard…
            </div>
          ) : (
            renderTab()
          )}
        </main>
      </div>

      <DetailModal />
    </div>
  );
};

export default Chairman_dashboard;

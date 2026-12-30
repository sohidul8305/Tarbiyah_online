import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";
import AdminAttendance from "../Admin/AdminAttendance";
import DutyBoard from "./ManagerDutyBoard"; // Robust list extractor — handles {items}, {staff}, {data}, raw array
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
  ].filter(Boolean);
  for (const k of keys) {
    const v = res[k];
    if (Array.isArray(v)) return v;
    if (v && Array.isArray(v.items)) return v.items;
  }
  return [];
};

// Normalize staff field names (fallbacks for varied backend field names)
const normStaff = (s) => ({
  ...s,
  name: s.name || s.fullName || s.staffName || "",
  phone: s.phone || s.mobile || "",
  designation: s.designation || s.role || "",
  department: s.department || s.dept || "",
});
const API = "https://api.tarbiyahonline.com".replace(/\/+$/, "");
const TOKEN_KEY = "manager_token";
// ============================================================
// EMPLOYEE UPDATES TAB — SELF-CONTAINED (Attendance + Duty + Backup)
// ============================================================
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const uToBn = (n) => String(n ?? "").replace(/\d/g, (d) => BN_DIGITS[d]);

const uEnDigits = (str) =>
  String(str || "").replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)));

const U_DAY_BN_TO_EN = {
  শনি: "Sat",
  রবি: "Sun",
  সোম: "Mon",
  মঙ্গল: "Tue",
  বুধ: "Wed",
  বৃহঃ: "Thu",
  বৃহস্পতিবার: "Thu",
  শুক্র: "Fri",
};
const U_DAY_EN_TO_BN = {
  Sat: "শনি",
  Sun: "রবি",
  Mon: "সোম",
  Tue: "মঙ্গল",
  Wed: "বুধ",
  Thu: "বৃহঃ",
  Fri: "শুক্র",
};

const uParseTimeToMins = (raw) => {
  if (!raw) return null;
  const s = uEnDigits(raw).trim();
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  const ap = (m[3] || "").toUpperCase();
  if (ap === "PM" && h !== 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
};

const uFmtTime12 = (mins) => {
  if (mins == null) return "—";
  let h = Math.floor(mins / 60);
  const m = mins % 60;
  const ap = h >= 12 ? "PM" : "AM";
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${uToBn(String(h).padStart(2, "0"))}:${uToBn(
    String(m).padStart(2, "0"),
  )} ${ap}`;
};

const uFmtDuration = (mins) => {
  if (mins <= 0) return "০ মিনিট";
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const parts = [];
  if (d > 0) parts.push(`${uToBn(d)} দিন`);
  if (h > 0) parts.push(`${uToBn(h)} ঘণ্টা`);
  if (m > 0) parts.push(`${uToBn(m)} মিনিট`);
  return parts.join(" ") || "০ মিনিট";
};

const uParseTimeRange = (rangeStr) => {
  if (!rangeStr) return null;
  const cleaned = uEnDigits(rangeStr);
  const parts = cleaned.split(/[–—\-−]|to/i);
  if (parts.length < 2) return null;
  const startMins = uParseTimeToMins(parts[0].trim());
  const endMins = uParseTimeToMins(parts[1].trim());
  if (startMins == null || endMins == null) return null;
  return { startMins, endMins };
};

// সাপ্তাহিক শিডিউল পার্স — "শনি ৯:০০ AM – ১১:০০ AM, ৪:০০ PM – ৬:০০ PM"
const uParseSchedule = (scheduleStr) => {
  if (!scheduleStr) return {};
  const lines = String(scheduleStr)
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

  const result = {};
  let hasDay = false;
  lines.forEach((line) => {
    if (
      /^(শনি|রবি|সোম|মঙ্গল|বুধ|বৃহঃ|বৃহস্পতিবার|শুক্র)\b/.test(line) ||
      /^(Sat|Sun|Mon|Tue|Wed|Thu|Fri)\b/i.test(line)
    )
      hasDay = true;
  });

  const extractSlots = (text) => {
    if (/বন্ধ|off|closed/i.test(text)) return { closed: true, slots: [] };
    const slots = [];
    String(text)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .forEach((part) => {
        if (/বন্ধ|off|closed/i.test(part)) return;
        const r = uParseTimeRange(part);
        if (r) slots.push(r);
      });
    return { closed: false, slots };
  };

  if (hasDay) {
    lines.forEach((line) => {
      const bnM = line.match(
        /^(শনি|রবি|সোম|মঙ্গল|বুধ|বৃহঃ|বৃহস্পতিবার|শুক্র)\s*:?\s*(.+)$/,
      );
      const enM = line.match(/^(Sat|Sun|Mon|Tue|Wed|Thu|Fri)\s*:?\s*(.+)$/i);
      let day = null,
        rest = line;
      if (bnM) {
        day = U_DAY_BN_TO_EN[bnM[1]];
        rest = bnM[2];
      } else if (enM) {
        day = enM[1].charAt(0).toUpperCase() + enM[1].slice(1).toLowerCase();
        rest = enM[2];
      }
      if (!day) return;
      const res = extractSlots(rest);
      result[day] = res;
    });
  } else {
    const res = extractSlots(lines.join(","));
    if (res.slots.length || res.closed) {
      ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].forEach(
        (d) => (result[d] = res),
      );
    }
  }
  return result;
};

const U_STAFF_CACHE = "manager_staff_cache_v1";
const U_ATT_CACHE = "manager_att_cache_v1";

const IMGBB_API_KEY = "04e65a8aceffe83ef37c4e484ac14d24";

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
    {
      method: "POST",
      body: formData,
    },
  );
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
  const data = await res.json();
  if (!data.success || !data.data?.url)
    throw new Error(data?.error?.message || "Upload failed");
  return data.data.url;
}

const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("manager_auth");
  sessionStorage.removeItem("manager_auth");
};

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API}/api/manager${path}`, {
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

// ===== helpers =====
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

const fmtDateTime = (d) => {
  if (!d) return "-";
  try {
    return new Date(d).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return String(d);
  }
};

// যে Gmail থেকে reply যাবে
const REPLY_EMAIL = "tarbiyahedu21@gmail.com";

// WhatsApp-এর জন্য নম্বর: 01XXXXXXXXX → 8801XXXXXXXXX
const waNumber = (phone) => {
  let n = String(phone || "")
    .replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c)))
    .replace(/\D/g, "")
    .replace(/^00/, "");
  if (n.startsWith("8800")) n = "880" + n.slice(4);
  if (/^01\d{9}$/.test(n)) n = "88" + n;
  return n.length >= 10 ? n : "";
};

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
const DESIGNATIONS = {
  teacher: [
    "Senior Teacher",
    "Junior Teacher",
    "Quran Teacher",
    "Hifz Teacher",
    "Tajweed Teacher",
  ],
  employee: [
    "Manager",
    "Accountant",
    "Office Assistant",
    "Receptionist",
    "Guard",
    "Cleaner",
    "IT Support",
  ],
  other: [],
};
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Freelance"];

const MENU = [
  { key: "manager", label: "Profile" },
  { key: "overview", label: "Overview" },
  { key: "students", label: "Students" },
  { key: "employee-updates", label: "Employee Updates" },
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
  { key: "complaints", label: "Complaints" }, // ← নতুন
  { key: "contacts", label: "Contacts" },

  { key: "finance", label: "Finance" },
  { key: "staff", label: "Staff Directory" },
  { key: "payroll", label: "Payroll" },
  { key: "history", label: "Payment History" },
  { key: "reports", label: "Reports" },
  { key: "settings", label: "Settings" },
];

// ===== small UI =====
const Stat = ({ label, value, tone = "text-[#004d5a]" }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <p className="text-sm text-gray-500">{label}</p>
    <p className={`mt-0.5 text-xl sm:text-2xl font-bold ${tone} truncate`}>
      {value}
    </p>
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

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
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
const btnPrimary =
  "bg-[#004d5a] text-white font-semibold px-4 py-2 rounded-lg hover:bg-[#003842] disabled:opacity-60";
const btnOutline =
  "px-4 py-2 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50";
const btnDanger =
  "px-4 py-2 rounded-lg border border-red-300 text-red-700 font-semibold hover:bg-red-50";

// ===== photo uploader =====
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

// ===== staff form =====
const EMPTY_STAFF = {
  employeeId: "",
  type: "Teacher",
  name: "",
  remarks: "",
  designation: "",
  department: "Quran Studies",
  phone: "",
  email: "",
  joinDate: "",
  status: "Active",
  fatherName: "",
  dob: "",
  nid: "",
  bloodGroup: "",
  emergencyContact: "",
  qualification: "",
  experienceYears: 0,
  employmentType: "Full-time",
  workingHours: "",
  notes: "",
  salary: {
    basic: 0,
    houseRent: 0,
    transport: 0,
    medical: 0,
    otherAllowance: 0,
  },
  bank: {
    accountName: "",
    accountNumber: "",
    bankName: "",
    branch: "",
    routingNumber: "",
  },
  photo: "",
};

const StaffForm = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => {
    const base = { ...EMPTY_STAFF, ...(initial || {}) };
    const rawType = String(base.type || "Teacher");
    let niceType = rawType.charAt(0).toUpperCase() + rawType.slice(1);
    if (niceType.toLowerCase() === "other" && base.customType)
      niceType = base.customType;
    base.type = niceType;
    return {
      ...base,
      salary: { ...EMPTY_STAFF.salary, ...(initial?.salary || {}) },
      bank: { ...EMPTY_STAFF.bank, ...(initial?.bank || {}) },
      joinDate: initial?.joinDate ? String(initial.joinDate).slice(0, 10) : "",
      dob: initial?.dob ? String(initial.dob).slice(0, 10) : "",
    };
  });
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setSal = (k, v) =>
    setForm((f) => ({ ...f, salary: { ...f.salary, [k]: Number(v) || 0 } }));
  const setBank = (k, v) =>
    setForm((f) => ({ ...f, bank: { ...f.bank, [k]: v } }));

  const designationSuggestions = [
    ...(DESIGNATIONS.teacher || []),
    ...(DESIGNATIONS.employee || []),
    "Volunteer",
    "Intern",
    "Consultant",
    "Guest Teacher",
  ];

  const submit = (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name.trim()) return setErr("Full name is required.");
    if (!String(form.type || "").trim())
      return setErr("Staff type is required.");
    if (!form.designation.trim()) return setErr("Designation is required.");
    if (Object.values(form.salary).some((v) => Number(v) < 0))
      return setErr("Salary values cannot be negative.");
    onSave({
      ...form,
      employeeId: String(form.employeeId || "").trim(),
      remarks: String(form.remarks || "").trim(),
      name: form.name.trim(),
      type: String(form.type).trim(),
      designation: String(form.designation).trim(),
      department: String(form.department || "").trim(),
      experienceYears: Number(form.experienceYears) || 0,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-6">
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
          onChange={(url) => set("photo", url)}
        />
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          Basic Information
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Staff Type *
            </label>
            <input
              list="staff-type-list"
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
              placeholder="e.g. Teacher, Employee, Volunteer"
              className={inputCls}
            />
            <datalist id="staff-type-list">
              <option value="Teacher" />
              <option value="Employee" />
              <option value="Volunteer" />
              <option value="Intern" />
              <option value="Consultant" />
              <option value="Guest Teacher" />
              <option value="Other" />
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Employee ID
            </label>
            <input
              value={form.employeeId || ""}
              onChange={(e) => set("employeeId", e.target.value)}
              placeholder="Auto-generated if empty (e.g. EMP-0001)"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Designation *
            </label>
            <input
              list="designation-list"
              value={form.designation}
              onChange={(e) => set("designation", e.target.value)}
              placeholder="e.g. Senior Teacher"
              className={inputCls}
            />
            <datalist id="designation-list">
              {designationSuggestions.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department
            </label>
            <input
              list="department-list"
              value={form.department}
              onChange={(e) => set("department", e.target.value)}
              placeholder="e.g. Quran Studies"
              className={inputCls}
            />
            <datalist id="department-list">
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d} />
              ))}
              <option value="Administration" />
              <option value="Accounts" />
              <option value="Support" />
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Father's / Guardian's Name
            </label>
            <input
              value={form.fatherName}
              onChange={(e) => set("fatherName", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date of Birth
            </label>
            <input
              type="date"
              value={form.dob}
              onChange={(e) => set("dob", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              NID
            </label>
            <input
              value={form.nid}
              onChange={(e) => set("nid", e.target.value)}
              placeholder="e.g. 1234567890"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Blood Group
            </label>
            <select
              value={form.bloodGroup}
              onChange={(e) => set("bloodGroup", e.target.value)}
              className={inputCls}
            >
              <option value="">—</option>
              {BLOOD_GROUPS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone
            </label>
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Emergency Contact
            </label>
            <input
              value={form.emergencyContact}
              onChange={(e) => set("emergencyContact", e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          Employment Details
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Employment Type
            </label>
            <select
              value={form.employmentType}
              onChange={(e) => set("employmentType", e.target.value)}
              className={inputCls}
            >
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Join Date
            </label>
            <input
              type="date"
              value={form.joinDate}
              onChange={(e) => set("joinDate", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Qualification
            </label>
            <input
              value={form.qualification}
              onChange={(e) => set("qualification", e.target.value)}
              placeholder="e.g. B.A. Islamic Studies"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Experience (years)
            </label>
            <input
              type="number"
              min="0"
              value={form.experienceYears}
              onChange={(e) => set("experienceYears", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Working Hours
            </label>
            <input
              value={form.workingHours}
              onChange={(e) => set("workingHours", e.target.value)}
              placeholder="e.g. 9 AM – 5 PM"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Remarks
            </label>
            <input
              value={form.remarks || ""}
              onChange={(e) => set("remarks", e.target.value)}
              placeholder="e.g. Probation period, Night shift"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          Salary Structure (Monthly)
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            ["basic", "Basic *"],
            ["houseRent", "House Rent"],
            ["transport", "Transport"],
            ["medical", "Medical"],
            ["otherAllowance", "Other Allowance"],
          ].map(([k, l]) => (
            <div key={k}>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {l}
              </label>
              <input
                type="number"
                min="0"
                value={form.salary[k]}
                onChange={(e) => setSal(k, e.target.value)}
                className={inputCls}
              />
            </div>
          ))}
        </div>
        <div className="mt-3 bg-[#004d5a]/5 rounded-lg px-4 py-2 flex justify-between">
          <span className="text-sm font-semibold text-gray-700">
            Gross Salary
          </span>
          <span className="font-bold text-[#004d5a]">
            {taka(salaryGross(form.salary))}
          </span>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">Bank Details</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            ["accountName", "Account Name"],
            ["accountNumber", "Account Number"],
            ["bankName", "Bank Name"],
            ["branch", "Branch"],
            ["routingNumber", "Routing Number"],
          ].map(([k, l]) => (
            <div key={k}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {l}
              </label>
              <input
                value={form.bank[k] || ""}
                onChange={(e) => setBank(k, e.target.value)}
                className={inputCls}
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">Notes</h4>
        <textarea
          rows={3}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="flex gap-3 pt-2 border-t border-gray-200">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : initial ? "Update Staff" : "Create Staff"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ===== staff details (view) =====
const StaffDetails = ({ s, onEdit, onDelete, onClose }) => {
  const sections = [
    [
      "Basic Information",
      [
        ["Employee ID", s.employeeId],
        ["Full Name", s.name],
        ["Staff Type", staffTypeLabel(s)],
        ["Designation", s.designation],
        ["Department", s.department],
        ["Father's / Guardian's Name", s.fatherName],
        ["Date of Birth", s.dob && fmtDate(s.dob)],
        ["NID", s.nid],
        ["Blood Group", s.bloodGroup],
        ["Phone", s.phone],
        ["Emergency Contact", s.emergencyContact],
        ["Email", s.email],
      ],
    ],
    [
      "Employment Details",
      [
        ["Employment Type", s.employmentType],
        ["Join Date", s.joinDate && fmtDate(s.joinDate)],
        ["Qualification", s.qualification],
        ["Experience", s.experienceYears ? `${s.experienceYears} years` : ""],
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
        ["Gross Salary", taka(salaryGross(s.salary))],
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
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar name={s.name} photo={s.photo} size="w-16 h-16" />
        <div>
          <h3 className="text-xl font-bold text-gray-900">{s.name}</h3>
          <p className="text-sm text-gray-500">
            {s.designation || "—"} • {s.department || "—"}
          </p>
          <div className="mt-1">
            <Badge status={s.status} />
          </div>
        </div>
      </div>
      {sections.map(([title, rows]) => (
        <div key={title}>
          <h4 className="text-sm font-bold text-[#004d5a] mb-2">{title}</h4>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            {rows.map(([k, v]) => (
              <div key={k} className="border-b border-gray-100 pb-1.5">
                <dt className="text-xs text-gray-500">{k}</dt>
                <dd className="text-sm font-medium text-gray-900 break-words">
                  {v || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      {s.notes && (
        <div>
          <h4 className="text-sm font-bold text-[#004d5a] mb-2">Notes</h4>
          <p className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 border border-gray-200 rounded-lg p-3">
            {s.notes}
          </p>
        </div>
      )}
      <div className="flex gap-3 pt-2 border-t border-gray-200">
        <button onClick={onEdit} className={btnPrimary}>
          Edit
        </button>
        <button onClick={onDelete} className={btnDanger}>
          Delete
        </button>
        <button onClick={onClose} className={btnOutline}>
          Close
        </button>
      </div>
    </div>
  );
};

// ===== salary slip =====
const SalarySlip = ({
  slip,
  staffProfile,
  settings,
  onSave,
  onClose,
  saving,
}) => {
  const [form, setForm] = useState(slip);
  const setNum = (k, v) => setForm((f) => ({ ...f, [k]: Number(v) || 0 }));
  const onHours = (h) => {
    const hours = Number(h) || 0;
    setForm((f) => ({
      ...f,
      overtimeHours: hours,
      overtimeAmount: hours * settings.overtimeRate,
    }));
  };
  const onAbsent = (d) => {
    const days = Number(d) || 0;
    const perDay = salaryGross(form) / (settings.workingDays || 26);
    setForm((f) => ({
      ...f,
      absentDays: days,
      absentDeduction: Math.round(perDay * days),
    }));
  };
  const calc = payrollCalc(form);
  const isPaid = form.status === "paid";

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white rounded-xl p-5">
        <div className="flex justify-between items-start gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide opacity-80">
              Tarbiyah Online Madrasha
            </p>
            <h3 className="text-xl font-bold mt-1">Salary Slip</h3>
            <p className="text-sm opacity-90">{monthLabel(form.month)}</p>
          </div>
          <Badge status={form.status} />
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          <div>
            <span className="opacity-75">Employee:</span>{" "}
            <b>{staffProfile?.name}</b>
          </div>
          <div>
            <span className="opacity-75">Employee ID:</span>{" "}
            {staffProfile?.employeeId || "-"}
          </div>
          <div>
            <span className="opacity-75">Designation:</span>{" "}
            {staffProfile?.designation}
          </div>
          <div>
            <span className="opacity-75">Department:</span>{" "}
            {staffProfile?.department}
          </div>
          <div>
            <span className="opacity-75">Join Date:</span>{" "}
            {fmtDate(staffProfile?.joinDate)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h4 className="font-bold text-green-700 mb-3">Earnings</h4>
          <div className="space-y-2 text-sm">
            {[
              ["basic", "Basic"],
              ["houseRent", "House Rent"],
              ["transport", "Transport"],
              ["medical", "Medical"],
              ["otherAllowance", "Other Allowance"],
              ["bonus", "Festival Bonus"],
            ].map(([k, l]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-gray-600">{l}</span>
                <input
                  type="number"
                  value={form[k]}
                  onChange={(e) => setNum(k, e.target.value)}
                  disabled={isPaid}
                  className="w-28 border border-gray-300 rounded px-2 py-1 text-right text-sm disabled:bg-gray-50"
                />
              </div>
            ))}
            <div className="flex justify-between gap-2 items-center">
              <span className="text-gray-600">Overtime</span>
              <div className="flex gap-1 items-center">
                <input
                  type="number"
                  value={form.overtimeHours || 0}
                  onChange={(e) => onHours(e.target.value)}
                  disabled={isPaid}
                  className="w-16 border border-gray-300 rounded px-2 py-1 text-right text-sm disabled:bg-gray-50"
                />
                <span className="text-xs text-gray-400">hrs</span>
                <span className="w-24 text-right font-semibold">
                  {taka(form.overtimeAmount)}
                </span>
              </div>
            </div>
            <div className="border-t pt-2 flex justify-between font-bold text-green-700">
              <span>Total Earnings</span>
              <span>{taka(calc.totalEarnings)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h4 className="font-bold text-red-700 mb-3">Deductions</h4>
          <div className="space-y-2 text-sm">
            {[
              ["tax", `Tax (${settings.taxPercent}%)`],
              ["providentFund", `PF (${settings.pfPercent}%)`],
              ["loan", "Loan / Advance"],
              ["otherDeduction", "Other"],
            ].map(([k, l]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-gray-600">{l}</span>
                <input
                  type="number"
                  value={form[k]}
                  onChange={(e) => setNum(k, e.target.value)}
                  disabled={isPaid}
                  className="w-28 border border-gray-300 rounded px-2 py-1 text-right text-sm disabled:bg-gray-50"
                />
              </div>
            ))}
            <div className="flex justify-between gap-2 items-center">
              <span className="text-gray-600">Absent</span>
              <div className="flex gap-1 items-center">
                <input
                  type="number"
                  value={form.absentDays || 0}
                  onChange={(e) => onAbsent(e.target.value)}
                  disabled={isPaid}
                  className="w-16 border border-gray-300 rounded px-2 py-1 text-right text-sm disabled:bg-gray-50"
                />
                <span className="text-xs text-gray-400">days</span>
                <span className="w-24 text-right font-semibold">
                  {taka(form.absentDeduction)}
                </span>
              </div>
            </div>
            <div className="border-t pt-2 flex justify-between font-bold text-red-700">
              <span>Total Deductions</span>
              <span>{taka(calc.totalDeductions)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white rounded-xl p-5 flex justify-between">
        <div>
          <p className="text-sm opacity-80">Net Pay</p>
          <p className="text-3xl font-bold mt-1">{taka(calc.net)}</p>
        </div>
        <div className="text-right text-sm opacity-90">
          <p>Gross: {taka(calc.gross)}</p>
          <p>Bonus: {taka(form.bonus)}</p>
          <p>Overtime: {taka(form.overtimeAmount)}</p>
        </div>
      </div>

      {isPaid && (
        <div className="text-sm text-green-800 bg-green-50 border border-green-200 px-3 py-2 rounded-lg">
          ✅ Paid on {fmtDate(form.paidAt)} via {form.paymentMethod || "Cash"}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!isPaid ? (
          <>
            <button
              onClick={() => onSave(form, false)}
              disabled={saving}
              className={btnOutline}
            >
              {saving ? "Saving..." : "Save as Draft"}
            </button>
            <button
              onClick={() => onSave(form, true)}
              disabled={saving}
              className={btnPrimary}
            >
              💵 Mark as Paid
            </button>
          </>
        ) : (
          <button
            onClick={() =>
              setForm((f) => ({ ...f, status: "draft", paidAt: null }))
            }
            className={btnOutline}
          >
            Revert to Draft
          </button>
        )}
        <button onClick={() => window.print()} className={btnOutline}>
          🖨 Print
        </button>
        <button onClick={onClose} className={btnOutline}>
          Close
        </button>
      </div>
    </div>
  );
};

// ===== profile =====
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

const ProfileSection = ({ role, title, person, onSave, onDelete, saving }) => {
  const [mode, setMode] = useState("view");
  const [form, setForm] = useState(person || EMPTY_PROFILE);
  const [err, setErr] = useState("");
  useEffect(() => setForm(person || EMPTY_PROFILE), [person]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name?.trim()) return setErr("Name required.");
    const ok = await onSave(role, form, !!person);
    if (ok) setMode("view");
  };

  if (mode === "form") {
    return (
      <form
        onSubmit={submit}
        className="bg-white rounded-2xl border border-gray-200 p-5 max-w-3xl space-y-4"
      >
        {err && (
          <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
            {err}
          </div>
        )}
        <PhotoUploader
          name={form.name}
          photo={form.photo}
          onChange={(url) => setForm((f) => ({ ...f, photo: url }))}
        />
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
            Bio
          </label>
          <textarea
            rows={4}
            value={form.message || ""}
            onChange={set("message")}
            className={inputCls}
          />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={() => setMode("view")}
            className={btnOutline}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (!person) {
    return (
      <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center max-w-3xl">
        <p className="text-gray-700 font-semibold">No {title} profile yet</p>
        <button
          onClick={() => setMode("form")}
          className="mt-4 bg-[#004d5a] text-white font-semibold px-5 py-2 rounded-lg"
        >
          + Create {title} Profile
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
              <p className="text-[#006b7a] font-semibold mt-1">{title}</p>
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
            <p className="mt-6 text-gray-600 leading-relaxed">
              {person.message}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-3">
        <button onClick={() => setMode("form")} className={btnPrimary}>
          Edit Profile
        </button>
        <button onClick={() => onDelete(role, title)} className={btnDanger}>
          Delete Profile
        </button>
      </div>
    </div>
  );
};

// ===== settings panel =====
const SettingsPanel = ({ settings, onSave, saving }) => {
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: Number(e.target.value) || 0 }));
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 max-w-2xl space-y-4">
      <h3 className="font-bold text-[#004d5a]">Payroll Defaults</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          ["taxPercent", "Tax %"],
          ["pfPercent", "Provident Fund %"],
          ["workingDays", "Working Days / Month"],
          ["overtimeRate", "Overtime Rate (৳/hr)"],
        ].map(([k, l]) => (
          <div key={k}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {l}
            </label>
            <input
              type="number"
              min="0"
              value={form[k]}
              onChange={set(k)}
              className={inputCls}
            />
          </div>
        ))}
      </div>
      <button
        onClick={() => onSave(form)}
        disabled={saving}
        className={btnPrimary}
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </div>
  );
};

// ============================================================
// BATCH FORM MODAL
// ============================================================
const BatchFormModal = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    name: initial?.name || "",
    course: initial?.course || "",
    department: initial?.department || "Quran Studies",
    students: initial?.students || 0,
    schedule: initial?.schedule || "",
    teacher: initial?.teacher || "",
    description: initial?.description || "",
    status: initial?.status || "Active",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setNum = (k, v) => setForm((f) => ({ ...f, [k]: Number(v) || 0 }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr("Batch name is required.");
    if (!form.course.trim()) return setErr("Course is required.");
    onSave(form);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Batch Name *</label>
          <input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Department *</label>
          <select
            value={form.department}
            onChange={(e) => set("department", e.target.value)}
            className={inputCls}
          >
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Course *</label>
          <input
            value={form.course}
            onChange={(e) => set("course", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
            className={inputCls}
          >
            <option>Active</option>
            <option>Upcoming</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Schedule</label>
          <input
            value={form.schedule}
            onChange={(e) => set("schedule", e.target.value)}
            placeholder="e.g. Mon, Wed 09:00 AM"
            className={inputCls}
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Teacher</label>
          <input
            value={form.teacher}
            onChange={(e) => set("teacher", e.target.value)}
            className={inputCls}
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={inputCls}
          />
        </div>
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save Batch"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

const StaffDirectoryTab = ({
  staff,
  staffMeta,
  loading,
  loadAll,
  staffSearch,
  setStaffSearch,
  staffDeptFilter,
  setStaffDeptFilter,
  staffEmpFilter,
  setStaffEmpFilter,
  staffStatusFilter,
  setStaffStatusFilter,
  setModal,
  deleteStaff,
}) => {
  const filtered = useMemo(() => {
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

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <input
          value={staffSearch}
          onChange={(e) => setStaffSearch(e.target.value)}
          placeholder="Search name, ID, phone, email…"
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
        <button
          onClick={() => loadAll()}
          className={btnOutline}
          disabled={loading}
        >
          🔄 Refresh
        </button>
        <button
          onClick={() => setModal({ type: "staff", data: null })}
          className={`${btnPrimary} ml-auto`}
        >
          + Add Staff
        </button>
      </div>

      {/* Count */}
      <p className="text-sm text-gray-500">
        Showing <b>{filtered.length}</b> of <b>{staff.length}</b>
        {staffMeta?.source && (
          <span className="ml-2 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
            source: {staffMeta.source}
          </span>
        )}
        {staffMeta?.collection && (
          <span className="ml-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
            {staffMeta.collection}
          </span>
        )}
      </p>

      {/* Loading */}
      {loading && staff.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
          Loading staff…
        </div>
      )}

      {/* Empty */}
      {!loading && staff.length === 0 && (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
          <p className="text-gray-700 font-semibold">No staff found</p>
          <p className="text-sm text-gray-400 mt-1">
            Browser console-এ{" "}
            <code className="bg-gray-100 px-1">[/staff raw]</code> log check
            করো।
          </p>
        </div>
      )}

      {/* Grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div
              key={s._id}
              className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col"
            >
              <div className="flex items-center gap-3">
                <Avatar name={s.name} photo={s.photo} size="w-14 h-14" />
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 truncate">
                    {s.name || "—"}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {s.designation || "—"} • {s.department || "—"}
                  </p>
                  <div className="mt-1 flex gap-1 flex-wrap">
                    <Badge status={s.status} />
                    {s.employeeId && (
                      <span className="text-[10px] font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                        {s.employeeId}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <dl className="mt-3 text-xs space-y-1 text-gray-600">
                {s.phone && <div>📞 {s.phone}</div>}
                {s.email && <div className="truncate">✉ {s.email}</div>}
                {s.employmentType && <div>💼 {s.employmentType}</div>}
              </dl>

              <div className="mt-3 pt-3 border-t border-gray-100 flex gap-3">
                <button
                  onClick={() => setModal({ type: "view-staff", data: s })}
                  className="text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View
                </button>
                <button
                  onClick={() => setModal({ type: "staff", data: s })}
                  className="text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteStaff(s)}
                  className="text-xs font-semibold text-red-600 hover:underline ml-auto"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================
// COMPLAINTS TAB
// ============================================================
const COMPLAINT_TYPE_LABEL = {
  feedback: "Feedback",
  obijog: "Complaint",
  poramorsho: "Suggestion",
};
const COMPLAINT_ROLE_LABEL = {
  student: "Student",
  guardian: "Guardian",
  alumni: "Former Student",
  wellwisher: "Well-wisher",
  employee: "Employee",
};
const COMPLAINT_DEPT_LABEL = {
  diploma: "Diploma in Islamic Studies",
  alemiah: "Tarbiyah Allimiyah",
  kids: "Tarbiyah Quran Studies",
  quran: "Quran for Elder",
};
const COMPLAINT_STATUS_BADGE = {
  new: "bg-blue-100 text-blue-800",
  in_review: "bg-amber-100 text-amber-800",
  resolved: "bg-green-100 text-green-800",
  archived: "bg-gray-100 text-gray-600",
};

const ComplaintStatusBadge = ({ status }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      COMPLAINT_STATUS_BADGE[status] || "bg-gray-100 text-gray-700"
    }`}
  >
    {(status || "").replace("_", " ") || "-"}
  </span>
);

const ComplaintsTab = ({ complaints, loading, refresh, onView, onDelete }) => {
  const [filters, setFilters] = useState({
    status: "All",
    type: "All",
    department: "All",
    q: "",
  });

  const stats = useMemo(() => {
    const s = {
      total: complaints.length,
      new: 0,
      in_review: 0,
      resolved: 0,
      archived: 0,
    };
    complaints.forEach((c) => {
      if (s[c.status] !== undefined) s[c.status] += 1;
    });
    return s;
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return complaints.filter((c) => {
      if (filters.status !== "All" && c.status !== filters.status) return false;
      if (filters.type !== "All" && c.type !== filters.type) return false;
      if (filters.department !== "All" && c.department !== filters.department)
        return false;
      if (!q) return true;
      return (
        (c.message || "").toLowerCase().includes(q) ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.studentId || "").toLowerCase().includes(q) ||
        (c.employeeId || "").toLowerCase().includes(q)
      );
    });
  }, [complaints, filters]);

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="Total" value={stats.total} />
        <Stat label="New" value={stats.new} tone="text-blue-600" />
        <Stat label="In Review" value={stats.in_review} tone="text-amber-600" />
        <Stat label="Resolved" value={stats.resolved} tone="text-green-600" />
        <Stat label="Archived" value={stats.archived} tone="text-gray-500" />
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <input
          value={filters.q}
          onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          placeholder="Search message, name, ID…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((f) => ({ ...f, status: e.target.value }))
          }
          className={`${inputCls} sm:w-40`}
        >
          <option value="All">All Status</option>
          <option value="new">New</option>
          <option value="in_review">In Review</option>
          <option value="resolved">Resolved</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={filters.type}
          onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
          className={`${inputCls} sm:w-40`}
        >
          <option value="All">All Types</option>
          <option value="feedback">Feedback</option>
          <option value="obijog">Complaint</option>
          <option value="poramorsho">Suggestion</option>
        </select>
        <select
          value={filters.department}
          onChange={(e) =>
            setFilters((f) => ({ ...f, department: e.target.value }))
          }
          className={`${inputCls} sm:w-52`}
        >
          <option value="All">All Departments</option>
          <option value="diploma">Diploma in Islamic Studies</option>
          <option value="alemiah">Tarbiyah Allimiyah</option>
          <option value="kids">Tarbiyah Quran Studies</option>
          <option value="quran">Quran for Elder</option>
        </select>
        <button onClick={refresh} className={btnOutline} disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {/* Count */}
      <p className="text-sm text-gray-500">
        Showing <b>{filtered.length}</b> of <b>{complaints.length}</b>
      </p>

      {/* Loading / Empty */}
      {loading && complaints.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
          Loading complaints…
        </div>
      )}
      {!loading && complaints.length === 0 && (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
          <p className="text-gray-700 font-semibold">No complaints yet</p>
          <p className="text-sm text-gray-400 mt-1">
            নতুন কোনো ফিডব্যাক/অভিযোগ এলে এখানে দেখা যাবে।
          </p>
        </div>
      )}

      {/* List */}
      {filtered.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {filtered.map((c) => (
            <div
              key={c._id}
              className="p-4 flex flex-col sm:flex-row sm:items-start gap-3 hover:bg-gray-50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#004d5a]/10 text-[#004d5a]">
                    {COMPLAINT_TYPE_LABEL[c.type] || c.type}
                  </span>
                  <ComplaintStatusBadge status={c.status} />
                  {c.rating > 0 && (
                    <span className="text-xs text-amber-600">
                      ★ {c.rating}/5
                    </span>
                  )}
                  <span className="text-xs text-gray-400">
                    {fmtDate(c.submittedAt)}
                  </span>
                </div>

                <p className="mt-2 text-sm text-gray-800 line-clamp-2">
                  {c.message}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {c.anonymous ? (
                    <span className="italic">Anonymous</span>
                  ) : (
                    <>
                      <b>{c.name || "—"}</b>
                      {(c.studentId || c.employeeId) && (
                        <> · ID: {c.studentId || c.employeeId}</>
                      )}
                    </>
                  )}{" "}
                  · {COMPLAINT_ROLE_LABEL[c.role] || c.role}
                  {c.department &&
                    ` · ${COMPLAINT_DEPT_LABEL[c.department] || c.department}`}
                </p>
              </div>

              <div className="flex gap-3 sm:flex-col sm:items-end shrink-0">
                <button
                  onClick={() => onView(c)}
                  className="text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View
                </button>
                <button
                  onClick={() => onDelete(c)}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================
// APPOINTMENTS TAB (public form submissions)
// ============================================================
const APPT_STATUS_LABEL = {
  new: "New",
  contacted: "Contacted",
  completed: "Completed",
  cancelled: "Cancelled",
};
const APPT_STATUS_BADGE = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-amber-100 text-amber-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};
const APPT_SERVICES = [
  "Educational Consultation",
  "Counseling",
  "Scholarship Guidance",
  "Admission Preparation",
  "Study Abroad",
  "Career Path Planning",
];

const AppointmentStatusBadge = ({ status }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      APPT_STATUS_BADGE[status] || "bg-gray-100 text-gray-700"
    }`}
  >
    {APPT_STATUS_LABEL[status] || status || "-"}
  </span>
);

const AppointmentsTab = ({
  appointments,
  loading,
  error,
  updatedAt,
  refresh,
  onView,
  onDelete,
  onStatusChange,
}) => {
  const [filters, setFilters] = useState({
    status: "All",
    service: "All",
    q: "",
  });

  const stats = useMemo(() => {
    const s = {
      total: appointments.length,
      new: 0,
      contacted: 0,
      completed: 0,
    };
    appointments.forEach((a) => {
      if (s[a.status] !== undefined) s[a.status] += 1;
    });
    return s;
  }, [appointments]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return appointments.filter((a) => {
      if (filters.status !== "All" && a.status !== filters.status) return false;
      if (filters.service !== "All" && a.service !== filters.service)
        return false;
      if (!q) return true;
      return (
        (a.firstName || "").toLowerCase().includes(q) ||
        (a.lastName || "").toLowerCase().includes(q) ||
        (a.phone || "").toLowerCase().includes(q) ||
        (a.email || "").toLowerCase().includes(q) ||
        (a.subject || "").toLowerCase().includes(q)
      );
    });
  }, [appointments, filters]);

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Total" value={stats.total} />
        <Stat label="New" value={stats.new} tone="text-blue-600" />
        <Stat label="Contacted" value={stats.contacted} tone="text-amber-600" />
        <Stat label="Completed" value={stats.completed} tone="text-green-600" />
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <input
          value={filters.q}
          onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          placeholder="Search name, phone, email, subject…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((f) => ({ ...f, status: e.target.value }))
          }
          className={`${inputCls} sm:w-40`}
        >
          <option value="All">All Status</option>
          {Object.entries(APPT_STATUS_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <select
          value={filters.service}
          onChange={(e) =>
            setFilters((f) => ({ ...f, service: e.target.value }))
          }
          className={`${inputCls} sm:w-56`}
        >
          <option value="All">All Services</option>
          {APPT_SERVICES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button onClick={refresh} className={btnOutline} disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          ⚠ Appointments লোড হয়নি: <b>{error}</b>
        </div>
      )}

      <p className="text-sm text-gray-500">
        Showing <b>{filtered.length}</b> of <b>{appointments.length}</b>
        {updatedAt && (
          <span className="ml-2 text-xs text-gray-400">
            · Auto-refresh ON · Last updated{" "}
            {updatedAt.toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka" })}
          </span>
        )}
      </p>

      {loading && appointments.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
          Loading appointments…
        </div>
      )}
      {!loading && !error && appointments.length === 0 && (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
          <p className="text-gray-700 font-semibold">No appointments yet</p>
          <p className="text-sm text-gray-400 mt-1">
            কেউ Appointment ফর্ম সাবমিট করলে এখানে দেখা যাবে।
          </p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {filtered.map((a) => (
            <div
              key={a._id}
              className="p-4 flex flex-col lg:flex-row lg:items-start gap-3 hover:bg-gray-50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-gray-900">
                    {`${a.firstName || ""} ${a.lastName || ""}`.trim() || "—"}
                  </p>
                  <AppointmentStatusBadge status={a.status} />
                  {a.service && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#004d5a]/10 text-[#004d5a]">
                      {a.service}
                    </span>
                  )}
                </div>

                {/* কে কখন ফর্ম পূরণ করেছে */}
                <p className="mt-1 text-xs text-[#006b7a] font-semibold">
                  🕒 Submitted: {fmtDateTime(a.submittedAt || a.createdAt)}
                </p>

                <p className="mt-1 text-xs text-gray-600 flex flex-wrap gap-x-4 gap-y-1">
                  {a.phone && (
                    <a href={`tel:${a.phone}`} className="hover:underline">
                      📞 {a.phone}
                    </a>
                  )}
                  {a.email && (
                    <a
                      href={`mailto:${a.email}`}
                      className="hover:underline break-all"
                    >
                      ✉ {a.email}
                    </a>
                  )}
                </p>

                {a.subject && (
                  <p className="mt-2 text-sm font-medium text-gray-800">
                    {a.subject}
                  </p>
                )}
                {a.message && (
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                    {a.message}
                  </p>
                )}
              </div>

              <div className="flex lg:flex-col gap-2 lg:items-end shrink-0 items-center flex-wrap">
                <select
                  value={a.status || "new"}
                  onChange={(e) => onStatusChange(a, e.target.value)}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-xs"
                >
                  {Object.entries(APPT_STATUS_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onView(a)}
                  className="text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View
                </button>
                <button
                  onClick={() => onDelete(a)}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================
// CONTACTS TAB (public contact form submissions)
// ============================================================
const CONTACT_STATUS_LABEL = {
  new: "New",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};
const CONTACT_STATUS_BADGE = {
  new: "bg-blue-100 text-blue-800",
  read: "bg-amber-100 text-amber-800",
  replied: "bg-green-100 text-green-800",
  archived: "bg-gray-100 text-gray-600",
};

const ContactStatusBadge = ({ status }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      CONTACT_STATUS_BADGE[status] || "bg-gray-100 text-gray-700"
    }`}
  >
    {CONTACT_STATUS_LABEL[status] || status || "-"}
  </span>
);

const ContactsTab = ({
  contacts,
  loading,
  error,
  updatedAt,
  refresh,
  onView,
  onDelete,
  onStatusChange,
}) => {
  const [filters, setFilters] = useState({
    status: "All",
    q: "",
  });

  const stats = useMemo(() => {
    const s = { total: contacts.length, new: 0, read: 0, replied: 0 };
    contacts.forEach((c) => {
      if (s[c.status] !== undefined) s[c.status] += 1;
    });
    return s;
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filters.status !== "All" && c.status !== filters.status) return false;
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.subject || "").toLowerCase().includes(q) ||
        (c.message || "").toLowerCase().includes(q)
      );
    });
  }, [contacts, filters]);

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Total" value={stats.total} />
        <Stat label="New" value={stats.new} tone="text-blue-600" />
        <Stat label="Read" value={stats.read} tone="text-amber-600" />
        <Stat label="Replied" value={stats.replied} tone="text-green-600" />
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <input
          value={filters.q}
          onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          placeholder="Search name, email, phone, subject…"
          className={`${inputCls} sm:max-w-xs`}
        />
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((f) => ({ ...f, status: e.target.value }))
          }
          className={`${inputCls} sm:w-40`}
        >
          <option value="All">All Status</option>
          {Object.entries(CONTACT_STATUS_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <button onClick={refresh} className={btnOutline} disabled={loading}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          ⚠ Contacts লোড হয়নি: <b>{error}</b>
        </div>
      )}

      <p className="text-sm text-gray-500">
        Showing <b>{filtered.length}</b> of <b>{contacts.length}</b>
        {updatedAt && (
          <span className="ml-2 text-xs text-gray-400">
            · Auto-refresh ON · Last updated{" "}
            {updatedAt.toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka" })}
          </span>
        )}
      </p>

      {loading && contacts.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
          Loading contacts…
        </div>
      )}
      {!loading && !error && contacts.length === 0 && (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
          <p className="text-gray-700 font-semibold">No contacts yet</p>
          <p className="text-sm text-gray-400 mt-1">
            কেউ Contact ফর্ম সাবমিট করলে এখানে দেখা যাবে।
          </p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {filtered.map((c) => (
            <div
              key={c._id}
              className="p-4 flex flex-col lg:flex-row lg:items-start gap-3 hover:bg-gray-50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-gray-900">{c.name || "—"}</p>
                  <ContactStatusBadge status={c.status} />
                  {c.subject && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#004d5a]/10 text-[#004d5a]">
                      {c.subject}
                    </span>
                  )}
                </div>

                {/* 🕒 কে কখন submit করেছে */}
                <p className="mt-1 text-xs text-[#006b7a] font-semibold">
                  🕒 Submitted: {fmtDateTime(c.submittedAt || c.createdAt)}
                </p>

                <p className="mt-1 text-xs text-gray-600 flex flex-wrap gap-x-4 gap-y-1">
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="hover:underline">
                      📞 {c.phone}
                    </a>
                  )}
                  {c.email && (
                    <a
                      href={`mailto:${c.email}`}
                      className="hover:underline break-all"
                    >
                      ✉ {c.email}
                    </a>
                  )}
                </p>

                {c.message && (
                  <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                    {c.message}
                  </p>
                )}
              </div>

              <div className="flex lg:flex-col gap-2 lg:items-end shrink-0 items-center flex-wrap">
                <select
                  value={c.status || "new"}
                  onChange={(e) => onStatusChange(c, e.target.value)}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-xs"
                >
                  {Object.entries(CONTACT_STATUS_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onView(c)}
                  className="text-xs font-semibold text-[#004d5a] hover:underline"
                >
                  View
                </button>
                <button
                  onClick={() => onDelete(c)}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const PublicContactForm = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name.trim() || !form.message.trim())
      return setErr("Name and message required.");
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Submission failed");
      setDone(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (e2) {
      setErr(e2.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
        <p className="text-green-800 font-semibold">
          ✅ ধন্যবাদ! আপনার মেসেজ পাঠানো হয়েছে।
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 max-w-lg">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <input
        required
        value={form.name}
        onChange={set("name")}
        placeholder="Your Name *"
        className={inputCls}
      />
      <input
        value={form.phone}
        onChange={set("phone")}
        placeholder="Phone"
        className={inputCls}
      />
      <input
        type="email"
        value={form.email}
        onChange={set("email")}
        placeholder="Email"
        className={inputCls}
      />
      <input
        value={form.subject}
        onChange={set("subject")}
        placeholder="Subject"
        className={inputCls}
      />
      <textarea
        required
        rows={4}
        value={form.message}
        onChange={set("message")}
        placeholder="Your Message *"
        className={inputCls}
      />
      <button type="submit" disabled={submitting} className={btnPrimary}>
        {submitting ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
};

// ============================================================
// STUDENT FORM MODAL
// ============================================================
const EMPTY_STUDENT = {
  name: "",
  studentId: "",
  phone: "",
  email: "",
  gender: "",
  department: "Quran Studies",
  course: "",
  batchId: "",
  courseFee: 0,
  scholarshipAmount: 0,
  paidAmount: 0,
  monthlyFee: 0,
  paymentMethod: "Cash",
  status: "Active",
  remarks: "",
  notes: "",
};

const StudentFormModal = ({ initial, onSave, onCancel, saving, batches }) => {
  const [form, setForm] = useState(() => ({
    ...EMPTY_STUDENT,
    ...(initial || {}),
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setNum = (k, v) => setForm((f) => ({ ...f, [k]: Number(v) || 0 }));

  const due = Math.max(
    (Number(form.courseFee) || 0) -
      (Number(form.scholarshipAmount) || 0) -
      (Number(form.paidAmount) || 0),
    0,
  );

  const submit = (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name.trim()) return setErr("Student name is required.");
    if (!form.course.trim()) return setErr("Course is required.");
    onSave({
      ...form,
      name: form.name.trim(),
      course: form.course.trim(),
      dueAmount: due,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          Basic Information
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Student ID
            </label>
            <input
              value={form.studentId}
              onChange={(e) => set("studentId", e.target.value)}
              placeholder="Auto-generated if empty"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone
            </label>
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Remarks
            </label>
            <input
              value={form.remarks || ""}
              onChange={(e) => set("remarks", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Gender
            </label>
            <select
              value={form.gender}
              onChange={(e) => set("gender", e.target.value)}
              className={inputCls}
            >
              <option value="">—</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          Course & Department
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department *
            </label>
            <select
              value={form.department}
              onChange={(e) => {
                set("department", e.target.value);
                set("batchId", ""); // reset batch if department changes
              }}
              className={inputCls}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course *
            </label>
            <input
              value={form.course}
              onChange={(e) => set("course", e.target.value)}
              placeholder="e.g. Diploma in Islamic Studies"
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Batch
            </label>
            <select
              value={form.batchId || ""}
              onChange={(e) => set("batchId", e.target.value)}
              className={inputCls}
            >
              <option value="">— No Batch —</option>
              {(batches || [])
                .filter(
                  (b) =>
                    !form.department ||
                    String(b.department || "").toLowerCase() ===
                      String(form.department || "").toLowerCase(),
                )
                .map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name} ({b.course})
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">Fees</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Course Fee
            </label>
            <input
              type="number"
              min="0"
              value={form.courseFee}
              onChange={(e) => setNum("courseFee", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Scholarship
            </label>
            <input
              type="number"
              min="0"
              value={form.scholarshipAmount}
              onChange={(e) => setNum("scholarshipAmount", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Paid Amount
            </label>
            <input
              type="number"
              min="0"
              value={form.paidAmount}
              onChange={(e) => setNum("paidAmount", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div className="mt-3 bg-[#004d5a]/5 rounded-lg px-4 py-2 flex justify-between">
          <span className="text-sm font-semibold text-gray-700">
            Due Amount
          </span>
          <span className="font-bold text-red-700">{taka(due)}</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          rows={2}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="flex gap-3 pt-2 border-t border-gray-200">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving
            ? "Saving..."
            : initial?._id
              ? "Update Student"
              : "Add Student"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// TEACHER FORM MODAL
// ============================================================
const EMPTY_TEACHER = {
  name: "",
  email: "",
  phone: "",
  gender: "",
  designation: "Teacher",
  department: "Quran Studies",
  qualification: "",
  joinDate: "",
  baseSalary: 0,
  perClassRate: 0,
  bio: "",
  address: "",
  remarks: "",
  status: "Active",
};

const TeacherFormModal = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    ...EMPTY_TEACHER,
    ...(initial || {}),
    joinDate: initial?.joinDate ? String(initial.joinDate).slice(0, 10) : "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setNum = (k, v) => setForm((f) => ({ ...f, [k]: Number(v) || 0 }));

  const submit = (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name.trim()) return setErr("Teacher name is required.");
    if (!form.email.trim()) return setErr("Email is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setErr("Please enter a valid email.");
    onSave({
      ...form,
      name: form.name.trim(),
      email: form.email.toLowerCase().trim(),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          Basic Information
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Remarks
            </label>
            <input
              value={form.remarks || ""}
              onChange={(e) => set("remarks", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone
            </label>
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Gender
            </label>
            <select
              value={form.gender}
              onChange={(e) => set("gender", e.target.value)}
              className={inputCls}
            >
              <option value="">—</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Designation
            </label>
            <input
              value={form.designation}
              onChange={(e) => set("designation", e.target.value)}
              placeholder="e.g. Senior Teacher"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department *
            </label>
            <select
              value={form.department}
              onChange={(e) => set("department", e.target.value)}
              className={inputCls}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Qualification
            </label>
            <input
              value={form.qualification}
              onChange={(e) => set("qualification", e.target.value)}
              placeholder="e.g. B.A. Islamic Studies"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Join Date
            </label>
            <input
              type="date"
              value={form.joinDate}
              onChange={(e) => set("joinDate", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">Salary</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Base Salary (৳/month)
            </label>
            <input
              type="number"
              min="0"
              value={form.baseSalary}
              onChange={(e) => setNum("baseSalary", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Per Class Rate (৳)
            </label>
            <input
              type="number"
              min="0"
              value={form.perClassRate}
              onChange={(e) => setNum("perClassRate", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address
        </label>
        <input
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Bio / Notes
        </label>
        <textarea
          rows={3}
          value={form.bio}
          onChange={(e) => set("bio", e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="flex gap-3 pt-2 border-t border-gray-200">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving
            ? "Saving..."
            : initial?._id
              ? "Update Teacher"
              : "Add Teacher"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: LEAVE FORM
// ============================================================
const LeaveFormModal = ({ initial, staff, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    staffId: initial?.staffId || "",
    staffName: initial?.staffName || "",
    leaveType: initial?.leaveType || "Casual",
    fromDate: initial?.fromDate ? String(initial.fromDate).slice(0, 10) : "",
    toDate: initial?.toDate ? String(initial.toDate).slice(0, 10) : "",
    reason: initial?.reason || "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.staffId) return setErr("Select a staff member");
    if (!form.fromDate || !form.toDate) return setErr("Dates required");
    if (new Date(form.toDate) < new Date(form.fromDate))
      return setErr("End date must be after start date");
    const staffMember = staff.find((s) => s._id === form.staffId);
    onSave({ ...form, staffName: staffMember?.name || "" });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Staff *
        </label>
        <select
          value={form.staffId}
          onChange={(e) => set("staffId", e.target.value)}
          className={inputCls}
        >
          <option value="">— Select Staff —</option>
          {staff
            .filter((s) => s.status === "Active")
            .map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.designation})
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Leave Type
        </label>
        <select
          value={form.leaveType}
          onChange={(e) => set("leaveType", e.target.value)}
          className={inputCls}
        >
          <option value="Casual">Casual</option>
          <option value="Sick">Sick</option>
          <option value="Annual">Annual</option>
          <option value="Emergency">Emergency</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Maternity">Maternity</option>
          <option value="Paternity">Paternity</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            From *
          </label>
          <input
            type="date"
            value={form.fromDate}
            onChange={(e) => set("fromDate", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            To *
          </label>
          <input
            type="date"
            value={form.toDate}
            onChange={(e) => set("toDate", e.target.value)}
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Reason
        </label>
        <textarea
          rows={3}
          value={form.reason}
          onChange={(e) => set("reason", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: PERFORMANCE FORM
// ============================================================
const PerformanceFormModal = ({ initial, staff, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    staffId: initial?.staffId || "",
    staffName: initial?.staffName || "",
    period:
      initial?.period ||
      `${new Date().getFullYear()}-Q${Math.ceil((new Date().getMonth() + 1) / 3)}`,
    scores: initial?.scores || {
      studentProgress: 0,
      classQuality: 0,
      attendance: 0,
      punctuality: 0,
      professionalDev: 0,
    },
    strengths: initial?.strengths || "",
    improvements: initial?.improvements || "",
    notes: initial?.notes || "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setScore = (k, v) =>
    setForm((f) => ({ ...f, scores: { ...f.scores, [k]: Number(v) || 0 } }));

  const KPI = [
    ["studentProgress", "Student Progress", 30],
    ["classQuality", "Class Quality", 25],
    ["attendance", "Attendance", 20],
    ["punctuality", "Punctuality", 15],
    ["professionalDev", "Professional Dev", 10],
  ];

  const calcOverall = () => {
    let total = 0,
      weighted = 0;
    KPI.forEach(([k, , w]) => {
      total += w;
      weighted += w * (Number(form.scores[k]) || 0);
    });
    return total > 0 ? Math.round((weighted / total) * 100) / 100 : 0;
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.staffId) return setErr("Select staff");
    if (!form.period) return setErr("Period required");
    const staffMember = staff.find((s) => s._id === form.staffId);
    onSave({ ...form, staffName: staffMember?.name || "" });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Staff *
          </label>
          <select
            value={form.staffId}
            onChange={(e) => set("staffId", e.target.value)}
            className={inputCls}
          >
            <option value="">— Select —</option>
            {staff
              .filter((s) => s.status === "Active")
              .map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Period *
          </label>
          <input
            value={form.period}
            onChange={(e) => set("period", e.target.value)}
            placeholder="2025-Q1"
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <h4 className="text-sm font-bold text-[#004d5a] mb-2">
          KPI Scores (0–100)
        </h4>
        <div className="space-y-2">
          {KPI.map(([key, label, weight]) => (
            <div key={key} className="flex items-center gap-3">
              <span className="text-sm text-gray-600 flex-1">
                {label}{" "}
                <span className="text-xs text-gray-400">({weight}%)</span>
              </span>
              <input
                type="number"
                min="0"
                max="100"
                value={form.scores[key]}
                onChange={(e) => setScore(key, e.target.value)}
                className="w-24 border border-gray-300 rounded-lg px-2 py-1 text-sm text-right"
              />
            </div>
          ))}
        </div>
        <div className="mt-3 bg-[#004d5a]/5 rounded-lg px-4 py-2 flex justify-between">
          <span className="text-sm font-semibold text-gray-700">
            Overall Score
          </span>
          <span className="font-bold text-[#004d5a]">{calcOverall()}%</span>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Strengths
        </label>
        <textarea
          rows={2}
          value={form.strengths}
          onChange={(e) => set("strengths", e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Areas for Improvement
        </label>
        <textarea
          rows={2}
          value={form.improvements}
          onChange={(e) => set("improvements", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save Review"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: JOB FORM
// ============================================================
const JobFormModal = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    title: initial?.title || "",
    department: initial?.department || "Quran Studies",
    type: initial?.type || "Full-time",
    location: initial?.location || "",
    salary: initial?.salary || "",
    description: initial?.description || "",
    requirements: initial?.requirements || "",
    status: initial?.status || "Open",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setErr("Title required");
    onSave(form);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Job Title *</label>
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Department</label>
          <input
            list="dept-list-jobs"
            value={form.department}
            onChange={(e) => set("department", e.target.value)}
            className={inputCls}
          />
          <datalist id="dept-list-jobs">
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Type</label>
          <select
            value={form.type}
            onChange={(e) => set("type", e.target.value)}
            className={inputCls}
          >
            <option>Full-time</option>
            <option>Part-time</option>
            <option>Contract</option>
            <option>Freelance</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Location</label>
          <input
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Salary Range</label>
          <input
            value={form.salary}
            onChange={(e) => set("salary", e.target.value)}
            placeholder="e.g. 20k-30k"
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
            className={inputCls}
          >
            <option>Open</option>
            <option>On Hold</option>
            <option>Closed</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Requirements</label>
        <textarea
          rows={2}
          value={form.requirements}
          onChange={(e) => set("requirements", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: APPLICANT FORM
// ============================================================
const ApplicantFormModal = ({ initial, jobs, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    jobId: initial?.jobId || "",
    jobTitle: initial?.jobTitle || "",
    name: initial?.name || "",
    email: initial?.email || "",
    phone: initial?.phone || "",
    resumeUrl: initial?.resumeUrl || "",
    coverLetter: initial?.coverLetter || "",
    stage: initial?.stage || "Applied",
    status: initial?.status || "Active",
    interviewDate: initial?.interviewDate
      ? String(initial.interviewDate).slice(0, 10)
      : "",
    notes: initial?.notes || "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr("Name required");
    if (!form.jobId) return setErr("Job required");
    const job = jobs.find((j) => j._id === form.jobId);
    onSave({ ...form, jobTitle: job?.title || initial?.jobTitle || "" });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div>
        <label className="block text-sm font-medium mb-1">
          Applied For Job *
        </label>
        <select
          value={form.jobId}
          onChange={(e) => set("jobId", e.target.value)}
          className={inputCls}
        >
          <option value="">— Select —</option>
          {initial?.jobId && !jobs.some((j) => j._id === initial.jobId) && (
            <option value={initial.jobId}>{initial.jobTitle}</option>
          )}
          {jobs.map((j) => (
            <option key={j._id} value={j._id}>
              {j.title} — {j.department}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name *</label>
          <input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Resume URL</label>
          <input
            value={form.resumeUrl}
            onChange={(e) => set("resumeUrl", e.target.value)}
            placeholder="https://..."
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Stage</label>
          <select
            value={form.stage}
            onChange={(e) => set("stage", e.target.value)}
            className={inputCls}
          >
            <option>Applied</option>
            <option>Screening</option>
            <option>Interview</option>
            <option>Offer</option>
            <option>Hired</option>
            <option>Rejected</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Interview Date
          </label>
          <input
            type="date"
            value={form.interviewDate}
            onChange={(e) => set("interviewDate", e.target.value)}
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">
          Cover Letter / Notes
        </label>
        <textarea
          rows={3}
          value={form.coverLetter}
          onChange={(e) => set("coverLetter", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: TRAINING FORM
// ============================================================
const TrainingFormModal = ({ initial, staff, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    title: initial?.title || "",
    description: initial?.description || "",
    trainer: initial?.trainer || "",
    date: initial?.date ? String(initial.date).slice(0, 10) : "",
    duration: initial?.duration || "",
    location: initial?.location || "",
    participants: initial?.participants || [],
    status: initial?.status || "Scheduled",
    notes: initial?.notes || "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleParticipant = (id) => {
    setForm((f) => ({
      ...f,
      participants: f.participants.includes(id)
        ? f.participants.filter((p) => p !== id)
        : [...f.participants, id],
    }));
  };
  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setErr("Title required");
    onSave(form);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Title *</label>
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Trainer</label>
          <input
            value={form.trainer}
            onChange={(e) => set("trainer", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Date</label>
          <input
            type="date"
            value={form.date}
            onChange={(e) => set("date", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Duration</label>
          <input
            value={form.duration}
            onChange={(e) => set("duration", e.target.value)}
            placeholder="e.g. 2 hours"
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Location</label>
          <input
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            className={inputCls}
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
            className={inputCls}
          >
            <option>Scheduled</option>
            <option>Ongoing</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">
          Participants ({form.participants.length})
        </label>
        <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-1">
          {staff
            .filter((s) => s.status === "Active")
            .map((s) => (
              <label
                key={s._id}
                className="flex items-center gap-2 text-sm cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={form.participants.includes(s._id)}
                  onChange={() => toggleParticipant(s._id)}
                  className="accent-[#004d5a]"
                />
                {s.name}{" "}
                <span className="text-xs text-gray-400">({s.designation})</span>
              </label>
            ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          rows={2}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: DOCUMENT FORM
// ============================================================
const DocumentFormModal = ({ staff, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    staffId: "",
    staffName: "",
    title: "",
    type: "Contract",
    fileUrl: "",
    notes: "",
    expiryDate: "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.staffId) return setErr("Staff required");
    if (!form.title.trim()) return setErr("Title required");
    const staffMember = staff.find((s) => s._id === form.staffId);
    onSave({ ...form, staffName: staffMember?.name || "" });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div>
        <label className="block text-sm font-medium mb-1">Staff *</label>
        <select
          value={form.staffId}
          onChange={(e) => set("staffId", e.target.value)}
          className={inputCls}
        >
          <option value="">— Select —</option>
          {staff.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Title *</label>
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Type</label>
          <select
            value={form.type}
            onChange={(e) => set("type", e.target.value)}
            className={inputCls}
          >
            <option>Contract</option>
            <option>Certificate</option>
            <option>ID</option>
            <option>Resume</option>
            <option>Other</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">File URL</label>
          <input
            value={form.fileUrl}
            onChange={(e) => set("fileUrl", e.target.value)}
            placeholder="https://..."
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Expiry Date</label>
          <input
            type="date"
            value={form.expiryDate}
            onChange={(e) => set("expiryDate", e.target.value)}
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Notes</label>
        <textarea
          rows={2}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// HRM: ANNOUNCEMENT FORM
// ============================================================
const AnnouncementFormModal = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    title: initial?.title || "",
    message: initial?.message || "",
    priority: initial?.priority || "Normal",
    pinned: initial?.pinned || false,
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim())
      return setErr("Title and message required");
    onSave(form);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {err}
        </div>
      )}
      <div>
        <label className="block text-sm font-medium mb-1">Title *</label>
        <input
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Priority</label>
          <select
            value={form.priority}
            onChange={(e) => set("priority", e.target.value)}
            className={inputCls}
          >
            <option>Low</option>
            <option>Normal</option>
            <option>High</option>
            <option>Urgent</option>
          </select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => set("pinned", e.target.checked)}
              className="accent-[#004d5a]"
            />
            <span className="text-sm">Pin to top</span>
          </label>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Message *</label>
        <textarea
          rows={5}
          value={form.message}
          onChange={(e) => set("message", e.target.value)}
          className={inputCls}
        />
      </div>
      <div className="flex gap-3 pt-2 border-t">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </form>
  );
};

// ============================================================
// MAIN DASHBOARD
// ============================================================
// ============================================================
// MAIN DASHBOARD
// ==========================================================
const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());

  // ===== Data =====
  const [staff, setStaff] = useState([]);
  const [staffMeta, setStaffMeta] = useState({});
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [overview, setOverview] = useState({});
  const [settings, setSettings] = useState({
    taxPercent: 0,
    pfPercent: 0,
    workingDays: 26,
    overtimeRate: 0,
  });
  const [managerProfile, setManagerProfile] = useState(null);
  const [managerEmail, setManagerEmail] = useState("");

  // ===== Contacts (ওয়েবসাইটের ফর্ম) =====
  const [contacts, setContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState("");
  const [contactsUpdatedAt, setContactsUpdatedAt] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);

  // ===== UI =====
  const [loading, setLoading] = useState(false);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState({ type: null, data: null });
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [complaintEdit, setComplaintEdit] = useState({
    status: "new",
    managerNotes: "",
  });
  const [savingComplaint, setSavingComplaint] = useState(false);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState("");
  const [appointmentsUpdatedAt, setAppointmentsUpdatedAt] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [appointmentEdit, setAppointmentEdit] = useState({
    status: "new",
    managerNotes: "",
  });
  const [savingAppointment, setSavingAppointment] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyNote, setReplyNote] = useState(null); // { ok, text }

  // Staff filters
  const [staffSearch, setStaffSearch] = useState("");
  const [staffDeptFilter, setStaffDeptFilter] = useState("All");
  const [staffEmpFilter, setStaffEmpFilter] = useState("All");
  const [staffStatusFilter, setStaffStatusFilter] = useState("All");

  // ===== Auth check =====
  useEffect(() => {
    if (!getToken()) navigate("/manager/login");
  }, [navigate]);

  // ===== Safe API (handles 401) =====
  const safeApi = useCallback(
    async (path, options) => {
      try {
        return await api(path, options);
      } catch (e) {
        if (e.code === 401) {
          clearToken();
          navigate("/manager/login");
          return null;
        }
        throw e;
      }
    },
    [navigate],
  );

  // ===== Loaders =====
  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeApi("/staff");
      if (res) {
        const list = pickItems(res, "staff").map(normStaff);
        setStaff(list);
        setStaffMeta({ source: "api", collection: "staff" });
      }
    } catch (e) {
      console.error("loadStaff:", e.message);
    } finally {
      setLoading(false);
    }
  }, [safeApi]);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeApi("/students");
      if (res) setStudents(pickItems(res, "students"));
    } catch (e) {
      console.error("loadStudents:", e.message);
    } finally {
      setLoading(false);
    }
  }, [safeApi]);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeApi("/teachers");
      if (res) setTeachers(pickItems(res, "teachers"));
    } catch (e) {
      console.error("loadTeachers:", e.message);
    } finally {
      setLoading(false);
    }
  }, [safeApi]);

  const loadBatches = useCallback(async () => {
    try {
      const res = await safeApi("/batches");
      if (res) setBatches(pickItems(res, "batches"));
    } catch (e) {
      console.error("loadBatches:", e.message);
    }
  }, [safeApi]);

  const loadComplaints = useCallback(async () => {
    setComplaintsLoading(true);
    try {
      const res = await safeApi("/complaints");
      if (res) setComplaints(pickItems(res, "complaints"));
    } catch (e) {
      console.error("loadComplaints:", e.message);
    } finally {
      setComplaintsLoading(false);
    }
  }, [safeApi]);

  const loadAppointments = useCallback(
    async (silent = false) => {
      if (!silent) setAppointmentsLoading(true);
      try {
        const res = await safeApi("/appointments");
        if (res) {
          setAppointments(pickItems(res, "appointments"));
          setAppointmentsError("");
          setAppointmentsUpdatedAt(new Date());
        }
      } catch (e) {
        console.error("loadAppointments:", e.message);
        setAppointmentsError(e.message || "Failed to load appointments");
      } finally {
        if (!silent) setAppointmentsLoading(false);
      }
    },
    [safeApi],
  );

  const loadContacts = useCallback(
    async (silent = false) => {
      if (!silent) setContactsLoading(true);
      try {
        const res = await safeApi("/contacts");
        if (res) {
          setContacts(pickItems(res, "contacts"));
          setContactsError("");
          setContactsUpdatedAt(new Date());
        }
      } catch (e) {
        console.error("loadContacts:", e.message);
        setContactsError(e.message || "Failed to load contacts");
      } finally {
        if (!silent) setContactsLoading(false);
      }
    },
    [safeApi],
  );

  const changeContactStatus = async (c, status) => {
    try {
      await safeApi(`/contacts/${c._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setContacts((list) =>
        list.map((x) => (x._id === c._id ? { ...x, status } : x)),
      );
    } catch (e) {
      alert(e.message);
    }
  };

  const openContact = (c) => {
    setSelectedContact(c);
    if (c.status === "new") changeContactStatus(c, "read");
  };

  const deleteContact = async (c) => {
    if (!window.confirm(`Delete message from ${c.name || c.email}?`)) return;
    try {
      await safeApi(`/contacts/${c._id}`, { method: "DELETE" });
      setContacts((list) => list.filter((x) => x._id !== c._id));
    } catch (e) {
      alert(e.message);
    }
  };

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeApi("/leaves");
      if (res) setLeaves(pickItems(res, "leaves"));
    } catch (e) {
      console.error("loadLeaves:", e.message);
    } finally {
      setLoading(false);
    }
  }, [safeApi]);

  const loadPerformance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeApi("/performance");
      if (res) setPerformance(pickItems(res, "performance"));
    } catch (e) {
      console.error("loadPerformance:", e.message);
    } finally {
      setLoading(false);
    }
  }, [safeApi]);

  const loadRecruitment = useCallback(async () => {
    try {
      const [j, a] = await Promise.all([
        safeApi("/jobs").catch(() => null),
        safeApi("/applicants").catch(() => null),
      ]);
      if (j) setJobs(pickItems(j, "jobs"));
      if (a) setApplicants(pickItems(a, "applicants"));
    } catch (e) {
      console.error("loadRecruitment:", e.message);
    }
  }, [safeApi]);

  const loadTraining = useCallback(async () => {
    try {
      const res = await safeApi("/trainings");
      if (res) setTrainings(pickItems(res, "trainings"));
    } catch (e) {
      console.error("loadTraining:", e.message);
    }
  }, [safeApi]);

  const loadDocuments = useCallback(async () => {
    try {
      const res = await safeApi("/documents");
      if (res) setDocuments(pickItems(res, "documents"));
    } catch (e) {
      console.error("loadDocuments:", e.message);
    }
  }, [safeApi]);

  const loadAnnouncements = useCallback(async () => {
    try {
      const res = await safeApi("/announcements");
      if (res) setAnnouncements(pickItems(res, "announcements"));
    } catch (e) {
      console.error("loadAnnouncements:", e.message);
    }
  }, [safeApi]);

  const loadPayroll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await safeApi(`/payroll?month=${month}`);
      if (res) setPayroll(pickItems(res, "payroll"));
    } catch (e) {
      console.error("loadPayroll:", e.message);
    } finally {
      setLoading(false);
    }
  }, [safeApi, month]);

  // ===== Initial load =====
  useEffect(() => {
    (async () => {
      const [ov, prof, st] = await Promise.all([
        safeApi("/overview").catch(() => null),
        safeApi("/profile").catch(() => null),
        safeApi("/settings").catch(() => null),
      ]);
      if (ov) setOverview(ov);
      if (prof) setManagerProfile(prof.manager || null);
      if (st) setSettings((s) => ({ ...s, ...(st.settings || st) }));
    })();
  }, [safeApi]);

  // ===== Login email (হাজিরার জন্য) =====
  useEffect(() => {
    safeApi("/auth/me")
      .then((me) => me && setManagerEmail(me.email))
      .catch((e) => console.error("auth/me:", e.message));
  }, [safeApi]);

  // ===== Load appointments once (sidebar badge) =====
  // + auto-refresh every 15s and when the window regains focus
  useEffect(() => {
    loadAppointments();
    const id = setInterval(() => {
      if (!document.hidden) loadAppointments(true);
    }, 15000);
    const onFocus = () => loadAppointments(true);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadAppointments]);

  // ===== Contacts: শুরুতে লোড + প্রতি ১৫ সেকেন্ডে refresh =====
  useEffect(() => {
    loadContacts();
    const id = setInterval(() => {
      if (!document.hidden) loadContacts(true);
    }, 15000);
    return () => clearInterval(id);
  }, [loadContacts]);

  // ===== ওয়েবসাইট থেকে আসা আবেদন: শুরুতে লোড + প্রতি ৩০ সেকেন্ডে refresh =====
  useEffect(() => {
    loadRecruitment();
    const id = setInterval(() => {
      if (!document.hidden) loadRecruitment();
    }, 30000);
    return () => clearInterval(id);
  }, [loadRecruitment]);

  // ===== CV ডাউনলোড (টোকেন লাগে, তাই সরাসরি লিংক নয়) =====
  const downloadCv = async (a) => {
    try {
      const res = await fetch(`${API}/api/manager/applicants/${a._id}/cv`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("CV পাওয়া যায়নি");
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = a.cvName || "cv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      alert(e.message || "Download failed");
    }
  };

  // ===== Tab-based loading =====
  useEffect(() => {
    if (tab === "staff") loadStaff();
    else if (tab === "complaints") loadComplaints();
    else if (tab === "appointments") loadAppointments();
    else if (tab === "contacts") loadContacts();
    else if (tab === "students") {
      loadStudents();
      loadBatches();
    } else if (tab === "teachers") loadTeachers();
    else if (tab === "batches") loadBatches();
    else if (tab === "leaves") {
      loadLeaves();
      if (staff.length === 0) loadStaff();
    } else if (tab === "performance") {
      loadPerformance();
      if (staff.length === 0) loadStaff();
    } else if (tab === "recruitment") loadRecruitment();
    else if (tab === "training") {
      loadTraining();
      if (staff.length === 0) loadStaff();
    } else if (tab === "documents") {
      loadDocuments();
      if (staff.length === 0) loadStaff();
    } else if (tab === "announcements") loadAnnouncements();
    else if (tab === "payroll") {
      loadPayroll();
      if (staff.length === 0) loadStaff();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // ===== Logout =====
  const logout = () => {
    if (!window.confirm("Log out from manager dashboard?")) return;
    clearToken();
    navigate("/manager/login");
  };

  // ===== Generic save helper =====
  const saveEntity = async (endpoint, form, id) => {
    setSaving(true);
    try {
      const res = id
        ? await safeApi(`${endpoint}/${id}`, {
            method: "PUT",
            body: JSON.stringify(form),
          })
        : await safeApi(endpoint, {
            method: "POST",
            body: JSON.stringify(form),
          });
      setModal({ type: null, data: null });
      return res;
    } catch (e) {
      alert(e.message || "Save failed");
      return null;
    } finally {
      setSaving(false);
    }
  };

  // ===== Staff CRUD =====
  const saveStaff = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/staff", form, id);
    if (res) loadStaff();
  };
  const deleteStaff = async (s) => {
    if (!window.confirm(`Delete ${s.name || "this staff"}?`)) return;
    try {
      await safeApi(`/staff/${s._id}`, { method: "DELETE" });
      setStaff((prev) => prev.filter((x) => x._id !== s._id));
      setModal({ type: null, data: null });
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Students CRUD =====
  const saveStudent = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/students", form, id);
    if (res) loadStudents();
  };
  const deleteStudent = async (s) => {
    if (!window.confirm(`Delete ${s.name}?`)) return;
    try {
      await safeApi(`/students/${s._id}`, { method: "DELETE" });
      setStudents((prev) => prev.filter((x) => x._id !== s._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Teachers CRUD =====
  const saveTeacher = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/teachers", form, id);
    if (res) loadTeachers();
  };
  const deleteTeacher = async (t) => {
    if (!window.confirm(`Delete ${t.name}?`)) return;
    try {
      await safeApi(`/teachers/${t._id}`, { method: "DELETE" });
      setTeachers((prev) => prev.filter((x) => x._id !== t._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Batches CRUD =====
  const saveBatch = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/batches", form, id);
    if (res) loadBatches();
  };
  const deleteBatch = async (b) => {
    if (!window.confirm(`Delete ${b.name}?`)) return;
    try {
      await safeApi(`/batches/${b._id}`, { method: "DELETE" });
      setBatches((prev) => prev.filter((x) => x._id !== b._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Leaves =====
  const saveLeave = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/leaves", form, id);
    if (res) loadLeaves();
  };
  const deleteLeave = async (l) => {
    if (!window.confirm("Delete this leave request?")) return;
    try {
      await safeApi(`/leaves/${l._id}`, { method: "DELETE" });
      setLeaves((prev) => prev.filter((x) => x._id !== l._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Performance =====
  const savePerformance = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/performance", form, id);
    if (res) loadPerformance();
  };
  const deletePerformance = async (p) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await safeApi(`/performance/${p._id}`, { method: "DELETE" });
      setPerformance((prev) => prev.filter((x) => x._id !== p._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Recruitment =====
  const saveJob = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/jobs", form, id);
    if (res) loadRecruitment();
  };
  const deleteJob = async (j) => {
    if (!window.confirm(`Delete ${j.title}?`)) return;
    try {
      await safeApi(`/jobs/${j._id}`, { method: "DELETE" });
      setJobs((prev) => prev.filter((x) => x._id !== j._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };
  const saveApplicant = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/applicants", form, id);
    if (res) loadRecruitment();
  };
  const deleteApplicant = async (a) => {
    if (!window.confirm(`Delete ${a.name}?`)) return;
    try {
      await safeApi(`/applicants/${a._id}`, { method: "DELETE" });
      setApplicants((prev) => prev.filter((x) => x._id !== a._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Training =====
  const saveTraining = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/trainings", form, id);
    if (res) loadTraining();
  };
  const deleteTraining = async (t) => {
    if (!window.confirm(`Delete ${t.title}?`)) return;
    try {
      await safeApi(`/trainings/${t._id}`, { method: "DELETE" });
      setTrainings((prev) => prev.filter((x) => x._id !== t._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Documents =====
  const saveDocument = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/documents", form, id);
    if (res) loadDocuments();
  };
  const deleteDocument = async (d) => {
    if (!window.confirm(`Delete ${d.title}?`)) return;
    try {
      await safeApi(`/documents/${d._id}`, { method: "DELETE" });
      setDocuments((prev) => prev.filter((x) => x._id !== d._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Announcements =====
  const saveAnnouncement = async (form) => {
    const id = modal.data?._id;
    const res = await saveEntity("/announcements", form, id);
    if (res) loadAnnouncements();
  };
  const deleteAnnouncement = async (a) => {
    if (!window.confirm(`Delete ${a.title}?`)) return;
    try {
      await safeApi(`/announcements/${a._id}`, { method: "DELETE" });
      setAnnouncements((prev) => prev.filter((x) => x._id !== a._id));
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Complaints =====
  const openComplaint = (c) => {
    setSelectedComplaint(c);
    setComplaintEdit({
      status: c.status || "new",
      managerNotes: c.managerNotes || "",
    });
  };
  const saveComplaint = async () => {
    if (!selectedComplaint) return;
    setSavingComplaint(true);
    try {
      const res = await safeApi(`/complaints/${selectedComplaint._id}`, {
        method: "PATCH",
        body: JSON.stringify(complaintEdit),
      });
      setComplaints((prev) =>
        prev.map((c) =>
          c._id === selectedComplaint._id
            ? res?.complaint || { ...c, ...complaintEdit }
            : c,
        ),
      );
      setSelectedComplaint(null);
    } catch (e) {
      alert(e.message || "Update failed");
    } finally {
      setSavingComplaint(false);
    }
  };
  const deleteComplaint = async (c) => {
    if (!window.confirm("Delete this complaint permanently?")) return;
    try {
      await safeApi(`/complaints/${c._id}`, { method: "DELETE" });
      setComplaints((prev) => prev.filter((x) => x._id !== c._id));
      if (selectedComplaint?._id === c._id) setSelectedComplaint(null);
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Appointments =====
  const openAppointment = (a) => {
    setSelectedAppointment(a);
    setReplyText("");
    setReplyNote(null);
    setAppointmentEdit({
      status: a.status || "new",
      managerNotes: a.managerNotes || "",
    });
  };
  const sendReply = async (channel) => {
    const appt = selectedAppointment;
    const message = replyText.trim();
    if (!appt || !message) return;
    // click-এর সাথে সাথেই খুলতে হবে, নাহলে browser popup আটকে দেয়
    const url =
      channel === "whatsapp"
        ? `https://wa.me/${waNumber(appt.phone)}?text=${encodeURIComponent(message)}`
        : `https://mail.google.com/mail/?authuser=${encodeURIComponent(REPLY_EMAIL)}&view=cm&fs=1&to=${encodeURIComponent(appt.email)}&su=${encodeURIComponent(`Re: ${appt.subject || appt.service || "আপনার অ্যাপয়েন্টমেন্ট"}`)}&body=${encodeURIComponent(message)}`;
    // "email" হলে server নিজেই পাঠায়, তাই কোনো জানালা খোলে না
    if (channel !== "email") window.open(url, "_blank", "noopener");
    setSendingReply(true);
    setReplyNote(null);
    try {
      const res = await safeApi(`/appointments/${appt._id}/reply`, {
        method: "POST",
        body: JSON.stringify({ channel, message }),
      });
      if (!res?.appointment) return;
      const updated = res.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a)),
      );
      setSelectedAppointment((cur) =>
        cur?._id === updated._id ? updated : cur,
      );
      setAppointmentEdit((f) => ({ ...f, status: updated.status }));
      setReplyNote({
        ok: true,
        text:
          channel === "email"
            ? "✅ Reply পাঠানো হয়েছে"
            : `${channel === "gmail" ? "Gmail" : "WhatsApp"} খোলা হয়েছে, সেখানে Send চাপুন`,
      });
    } catch (e) {
      setReplyNote({ ok: false, text: e.message || "Reply পাঠানো যায়নি" });
    } finally {
      setSendingReply(false);
    }
  };
  const saveAppointment = async () => {
    if (!selectedAppointment) return;
    setSavingAppointment(true);
    try {
      const res = await safeApi(`/appointments/${selectedAppointment._id}`, {
        method: "PATCH",
        body: JSON.stringify(appointmentEdit),
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === selectedAppointment._id
            ? res?.appointment || { ...a, ...appointmentEdit }
            : a,
        ),
      );
      setSelectedAppointment(null);
    } catch (e) {
      alert(e.message || "Update failed");
    } finally {
      setSavingAppointment(false);
    }
  };
  const changeAppointmentStatus = async (a, status) => {
    const prevStatus = a.status;
    setAppointments((prev) =>
      prev.map((x) => (x._id === a._id ? { ...x, status } : x)),
    );
    try {
      await safeApi(`/appointments/${a._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
    } catch (e) {
      setAppointments((prev) =>
        prev.map((x) => (x._id === a._id ? { ...x, status: prevStatus } : x)),
      );
      alert(e.message || "Update failed");
    }
  };
  const deleteAppointment = async (a) => {
    if (!window.confirm("Delete this appointment permanently?")) return;
    try {
      await safeApi(`/appointments/${a._id}`, { method: "DELETE" });
      setAppointments((prev) => prev.filter((x) => x._id !== a._id));
      if (selectedAppointment?._id === a._id) setSelectedAppointment(null);
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Settings =====
  const saveSettings = async (form) => {
    setSaving(true);
    try {
      await safeApi("/settings", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setSettings(form);
      alert("Settings saved");
    } catch (e) {
      alert(e.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // ===== Profile =====
  const saveProfile = async (role, form, exists) => {
    setSaving(true);
    try {
      const res = exists
        ? await safeApi(`/profile/${role}`, {
            method: "PUT",
            body: JSON.stringify(form),
          })
        : await safeApi(`/profile/${role}`, {
            method: "POST",
            body: JSON.stringify(form),
          });
      setManagerProfile(res?.profile || form);
      return true;
    } catch (e) {
      alert(e.message || "Save failed");
      return false;
    } finally {
      setSaving(false);
    }
  };
  const deleteProfile = async (role) => {
    if (!window.confirm("Delete profile?")) return;
    try {
      await safeApi(`/profile/${role}`, { method: "DELETE" });
      setManagerProfile(null);
    } catch (e) {
      alert(e.message || "Delete failed");
    }
  };

  // ===== Payroll =====
  const saveSalarySlip = async (slip, markPaid) => {
    setSaving(true);
    try {
      const body = { ...slip, status: markPaid ? "paid" : "draft" };
      if (markPaid) body.paidAt = new Date().toISOString();
      await safeApi(`/payroll/${slip._id || "new"}`, {
        method: slip._id ? "PUT" : "POST",
        body: JSON.stringify(body),
      });
      setModal({ type: null, data: null });
      loadPayroll();
    } catch (e) {
      alert(e.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // ========================================================
  // RENDER
  // ===========================================================
  const currentMenuItem = MENU.find((m) => m.key === tab);

  return (
    <div className="min-h-screen bg-[#f1f5f3] text-gray-800">
      {/* Header */}
      <header className="bg-[#004d5a] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden text-2xl w-9 h-9 rounded hover:bg-white/10"
            aria-label="Menu"
          >
            ☰
          </button>
          <img src={logo} alt="Tarbiyah" className="h-9 w-auto" />
          <div className="flex-1 min-w-0">
            <p className="text-xs opacity-80">Tarbiyah Online Madrasha</p>
            <h1 className="text-base sm:text-lg font-bold truncate">
              Incharge Dashboard
            </h1>
          </div>
          {managerEmail && (
            <AdminAttendance
              email={managerEmail}
              name={managerProfile?.name || "Manager"}
              department="Management"
            />
          )}
          <span className="hidden sm:block text-sm opacity-90">
            {managerProfile?.name || "Manager"}
          </span>
          <button
            onClick={logout}
            className="text-xs sm:text-sm bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`${
            menuOpen ? "block" : "hidden"
          } md:block w-full md:w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-64px)] md:sticky md:top-[64px] md:h-[calc(100vh-64px)] md:overflow-y-auto z-20 fixed inset-0 top-[64px] md:relative md:inset-auto`}
        >
          <nav className="p-3 space-y-1">
            {MENU.map((m) => (
              <button
                key={m.key}
                onClick={() => {
                  setTab(m.key);
                  setMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${
                  tab === m.key
                    ? "bg-[#004d5a] text-white"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {m.label}
                {m.key === "appointments" &&
                  appointments.filter((a) => a.status === "new").length > 0 && (
                    <span className="ml-2 text-[10px] bg-[#b8892b] text-white px-1.5 py-0.5 rounded-full">
                      {appointments.filter((a) => a.status === "new").length}
                    </span>
                  )}
                {m.key === "contacts" &&
                  contacts.filter((c) => c.status === "new").length > 0 && (
                    <span className="ml-2 text-[10px] bg-[#b8892b] text-white px-1.5 py-0.5 rounded-full">
                      {contacts.filter((c) => c.status === "new").length}
                    </span>
                  )}
                {m.key === "recruitment" &&
                  applicants.some((a) => a.stage === "Applied") && (
                    <span className="ml-2 text-[10px] bg-[#b8892b] text-white px-1.5 py-0.5 rounded-full">
                      {applicants.filter((a) => a.stage === "Applied").length}
                    </span>
                  )}
                {m.key === "complaints" && complaints.length > 0 && (
                  <span className="ml-2 text-[10px] bg-[#b8892b] text-white px-1.5 py-0.5 rounded-full">
                    {complaints.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-7xl mx-auto w-full">
          <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-bold text-[#004d5a]">
              {currentMenuItem?.label || "Dashboard"}
            </h2>
            {["payroll", "finance"].includes(tab) && (
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className={`${inputCls} sm:w-48`}
              />
            )}
          </div>
          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Stat
                  label="Total Students"
                  value={overview.totalStudents ?? students.length ?? "—"}
                />
                <Stat
                  label="Total Teachers"
                  value={overview.totalTeachers ?? teachers.length ?? "—"}
                />
                <Stat
                  label="Total Staff"
                  value={overview.totalStaff ?? staff.length ?? "—"}
                />
                <Stat
                  label="Total Batches"
                  value={overview.totalBatches ?? batches.length ?? "—"}
                />
                <Stat
                  label="Total Complaints"
                  value={overview.totalComplaints ?? complaints.length ?? "—"}
                  tone="text-blue-600"
                />
                <Stat
                  label="Pending Complaints"
                  value={
                    overview.pendingComplaints ??
                    complaints.filter((c) => c.status === "new").length
                  }
                  tone="text-amber-600"
                />
                <Stat
                  label="Active Batches"
                  value={
                    overview.activeBatches ??
                    batches.filter((b) => b.status === "Active").length
                  }
                  tone="text-green-600"
                />
                <Stat
                  label="Payroll (This Month)"
                  value={taka(overview.payrollTotal ?? 0)}
                  tone="text-[#b8892b]"
                />
              </div>

              {/* Recent complaints */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-[#004d5a]">
                    Recent Complaints
                  </h3>
                  <button
                    onClick={() => {
                      setTab("complaints");
                      loadComplaints();
                    }}
                    className="text-sm font-semibold text-[#004d5a] hover:underline"
                  >
                    View all →
                  </button>
                </div>
                {complaints.length === 0 ? (
                  <p className="text-sm text-gray-500 py-4 text-center">
                    No complaints yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {complaints.slice(0, 5).map((c) => (
                      <li key={c._id} className="py-2.5 flex items-start gap-3">
                        <ComplaintStatusBadge status={c.status} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-800 line-clamp-1">
                            {c.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {c.anonymous ? "Anonymous" : c.name || "—"} ·{" "}
                            {fmtDate(c.submittedAt)}
                          </p>
                        </div>
                        <button
                          onClick={() => openComplaint(c)}
                          className="text-xs font-semibold text-[#004d5a] hover:underline"
                        >
                          View
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
          {/* PROFILE */}
          {tab === "manager" && (
            <ProfileSection
              role="manager"
              title="Manager"
              person={managerProfile}
              onSave={saveProfile}
              onDelete={deleteProfile}
              saving={saving}
            />
          )}
          {/* STUDENTS */}
          {tab === "students" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "student", data: null })}
                  className={btnPrimary}
                >
                  + Add Student
                </button>
                <button onClick={loadStudents} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{students.length}</b>
                </span>
              </div>
              {loading && students.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
                  Loading students…
                </div>
              ) : students.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">No students yet</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                      <tr>
                        <th className="text-left px-4 py-2">Name</th>
                        <th className="text-left px-4 py-2">ID</th>
                        <th className="text-left px-4 py-2">Course</th>
                        <th className="text-left px-4 py-2">Dept</th>
                        <th className="text-left px-4 py-2">Phone</th>
                        <th className="text-left px-4 py-2">Due</th>
                        <th className="text-left px-4 py-2">Status</th>
                        <th className="text-right px-4 py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {students.map((s) => (
                        <tr key={s._id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium">{s.name}</td>
                          <td className="px-4 py-2 font-mono text-xs">
                            {s.studentId || "—"}
                          </td>
                          <td className="px-4 py-2">{s.course || "—"}</td>
                          <td className="px-4 py-2">{s.department || "—"}</td>
                          <td className="px-4 py-2">{s.phone || "—"}</td>
                          <td className="px-4 py-2 text-red-700">
                            {taka(s.dueAmount || 0)}
                          </td>
                          <td className="px-4 py-2">
                            <Badge status={s.status} />
                          </td>
                          <td className="px-4 py-2 text-right whitespace-nowrap">
                            <button
                              onClick={() =>
                                setModal({ type: "student", data: s })
                              }
                              className="text-xs font-semibold text-[#004d5a] hover:underline mr-3"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteStudent(s)}
                              className="text-xs font-semibold text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {/* TEACHERS */}
          {tab === "teachers" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "teacher", data: null })}
                  className={btnPrimary}
                >
                  + Add Teacher
                </button>
                <button onClick={loadTeachers} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{teachers.length}</b>
                </span>
              </div>
              {loading && teachers.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">
                  Loading teachers…
                </div>
              ) : teachers.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">No teachers yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {teachers.map((t) => (
                    <div
                      key={t._id}
                      className="bg-white rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-gray-900">{t.name}</p>
                          <p className="text-xs text-gray-500">
                            {t.designation} · {t.department}
                          </p>
                        </div>
                        <Badge status={t.status} />
                      </div>
                      <dl className="mt-3 text-xs space-y-1 text-gray-600">
                        {t.email && <div>✉ {t.email}</div>}
                        {t.phone && <div>📞 {t.phone}</div>}
                        <div>💰 {taka(t.baseSalary || 0)}/mo</div>
                      </dl>
                      <div className="mt-3 pt-3 border-t border-gray-100 flex gap-3">
                        <button
                          onClick={() => setModal({ type: "teacher", data: t })}
                          className="text-xs font-semibold text-[#004d5a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTeacher(t)}
                          className="text-xs font-semibold text-red-600 hover:underline ml-auto"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* BATCHES */}
          {tab === "batches" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "batch", data: null })}
                  className={btnPrimary}
                >
                  + Add Batch
                </button>
                <button onClick={loadBatches} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{batches.length}</b>
                </span>
              </div>
              {batches.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">No batches yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {batches.map((b) => (
                    <div
                      key={b._id}
                      className="bg-white rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-gray-900">{b.name}</p>
                          <p className="text-xs text-gray-500">
                            {b.course} · {b.department}
                          </p>
                        </div>
                        <Badge status={b.status} />
                      </div>
                      <dl className="mt-3 text-xs space-y-1 text-gray-600">
                        {b.schedule && <div>🕒 {b.schedule}</div>}
                        {b.teacher && <div>👤 {b.teacher}</div>}
                        <div>👥 {b.students || 0} students</div>
                      </dl>
                      <div className="mt-3 pt-3 border-t border-gray-100 flex gap-3">
                        <button
                          onClick={() => setModal({ type: "batch", data: b })}
                          className="text-xs font-semibold text-[#004d5a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteBatch(b)}
                          className="text-xs font-semibold text-red-600 hover:underline ml-auto"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* STAFF DIRECTORY */}
          {tab === "staff" && (
            <StaffDirectoryTab
              staff={staff}
              staffMeta={staffMeta}
              loading={loading}
              loadAll={loadStaff}
              staffSearch={staffSearch}
              setStaffSearch={setStaffSearch}
              staffDeptFilter={staffDeptFilter}
              setStaffDeptFilter={setStaffDeptFilter}
              staffEmpFilter={staffEmpFilter}
              setStaffEmpFilter={setStaffEmpFilter}
              staffStatusFilter={staffStatusFilter}
              setStaffStatusFilter={setStaffStatusFilter}
              setModal={setModal}
              deleteStaff={deleteStaff}
            />
          )}
          {/* COMPLAINTS — main feature */}
          {tab === "complaints" && (
            <ComplaintsTab
              complaints={complaints}
              loading={complaintsLoading}
              refresh={loadComplaints}
              onView={openComplaint}
              onDelete={deleteComplaint}
            />
          )}
          {/* CONTACTS */}
          {tab === "contacts" && (
            <ContactsTab
              contacts={contacts}
              loading={contactsLoading}
              error={contactsError}
              updatedAt={contactsUpdatedAt}
              refresh={() => loadContacts()}
              onView={openContact}
              onDelete={deleteContact}
              onStatusChange={changeContactStatus}
            />
          )}
          <Modal
            open={!!selectedContact}
            onClose={() => setSelectedContact(null)}
            title="Contact Details"
          >
            {selectedContact && (
              <div className="space-y-2 text-sm text-gray-700 break-words">
                <p>
                  <b>Name:</b> {selectedContact.name || "—"}
                </p>
                <p>
                  <b>Email:</b> {selectedContact.email || "—"}
                </p>
                <p>
                  <b>Mobile:</b> {selectedContact.phone || "—"}
                </p>
                <p>
                  <b>Submitted:</b> {fmtDateTime(selectedContact.createdAt)}
                </p>
                {selectedContact.message && (
                  <p className="whitespace-pre-wrap">
                    {selectedContact.message}
                  </p>
                )}
              </div>
            )}
          </Modal>
          {/* APPOINTMENTS */}

          {tab === "appointments" && (
            <AppointmentsTab
              appointments={appointments}
              loading={appointmentsLoading}
              error={appointmentsError}
              updatedAt={appointmentsUpdatedAt}
              refresh={() => loadAppointments()}
              onView={openAppointment}
              onDelete={deleteAppointment}
              onStatusChange={changeAppointmentStatus}
            />
          )}

          {/* LEAVES */}
          {tab === "leaves" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "leave", data: null })}
                  className={btnPrimary}
                >
                  + Add Leave
                </button>
                <button onClick={loadLeaves} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{leaves.length}</b>
                </span>
              </div>
              {leaves.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">
                    No leave requests
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
                  {leaves.map((l) => (
                    <div key={l._id} className="p-4 flex items-start gap-3">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">
                          {l.staffName}{" "}
                          <span className="text-xs text-gray-500">
                            ({l.leaveType})
                          </span>
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {fmtDate(l.fromDate)} → {fmtDate(l.toDate)}
                        </p>
                        {l.reason && (
                          <p className="text-sm text-gray-700 mt-1">
                            {l.reason}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setModal({ type: "leave", data: l })}
                          className="text-xs font-semibold text-[#004d5a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteLeave(l)}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* PERFORMANCE */}
          {tab === "performance" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "performance", data: null })}
                  className={btnPrimary}
                >
                  + Add Review
                </button>
                <button onClick={loadPerformance} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{performance.length}</b>
                </span>
              </div>
              {performance.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">
                    No performance reviews
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {performance.map((p) => (
                    <div
                      key={p._id}
                      className="bg-white rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold">{p.staffName}</p>
                          <p className="text-xs text-gray-500">{p.period}</p>
                        </div>
                        <span className="text-lg font-bold text-[#004d5a]">
                          {p.overallScore || 0}%
                        </span>
                      </div>
                      {p.strengths && (
                        <p className="mt-2 text-xs text-gray-600">
                          <b>Strengths:</b> {p.strengths}
                        </p>
                      )}
                      {p.improvements && (
                        <p className="mt-1 text-xs text-gray-600">
                          <b>Improvements:</b> {p.improvements}
                        </p>
                      )}
                      <div className="mt-3 pt-3 border-t flex gap-3">
                        <button
                          onClick={() =>
                            setModal({ type: "performance", data: p })
                          }
                          className="text-xs font-semibold text-[#004d5a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deletePerformance(p)}
                          className="text-xs font-semibold text-red-600 hover:underline ml-auto"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* RECRUITMENT */}
          {tab === "recruitment" && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-[#004d5a]">Jobs</h3>
                  <button
                    onClick={() => setModal({ type: "job", data: null })}
                    className={btnPrimary}
                  >
                    + Add Job
                  </button>
                </div>
                {jobs.length === 0 ? (
                  <div className="bg-white border border-dashed rounded-xl p-6 text-center text-sm text-gray-500">
                    No jobs posted
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {jobs.map((j) => (
                      <div
                        key={j._id}
                        className="bg-white rounded-xl border border-gray-200 p-4"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold">{j.title}</p>
                            <p className="text-xs text-gray-500">
                              {j.department} · {j.type}
                            </p>
                          </div>
                          <Badge status={j.status} />
                        </div>
                        <div className="mt-3 flex gap-3 text-xs">
                          <button
                            onClick={() => setModal({ type: "job", data: j })}
                            className="font-semibold text-[#004d5a] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteJob(j)}
                            className="font-semibold text-red-600 hover:underline ml-auto"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-[#004d5a]">Applicants</h3>
                  <button
                    onClick={() => setModal({ type: "applicant", data: null })}
                    className={btnPrimary}
                    disabled={jobs.length === 0}
                  >
                    + Add Applicant
                  </button>
                </div>
                {applicants.length === 0 ? (
                  <div className="bg-white border border-dashed rounded-xl p-6 text-center text-sm text-gray-500">
                    No applicants yet
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-200 divide-y">
                    {applicants.map((a) => (
                      <div
                        key={a._id}
                        className="p-3 flex flex-wrap items-center gap-3"
                      >
                        <div className="flex-1 min-w-[200px]">
                          <p className="font-semibold text-sm">{a.name}</p>
                          <p className="text-xs text-gray-500">
                            {a.jobTitle} · {a.stage}
                          </p>
                          <p className="text-xs text-gray-600 flex flex-wrap gap-x-4 mt-1">
                            {a.phone && (
                              <a href={`tel:${a.phone}`}>📞 {a.phone}</a>
                            )}
                            {a.email && (
                              <a
                                href={`mailto:${a.email}`}
                                className="break-all"
                              >
                                ✉ {a.email}
                              </a>
                            )}
                            <span>🕒 {fmtDateTime(a.createdAt)}</span>
                          </p>
                        </div>
                        {a.cvFile && (
                          <button
                            onClick={() => downloadCv(a)}
                            className="text-xs font-semibold bg-[#004d5a] text-white px-3 py-1.5 rounded-lg hover:bg-[#003842]"
                          >
                            ⬇ CV
                          </button>
                        )}
                        <button
                          onClick={() =>
                            setModal({ type: "applicant", data: a })
                          }
                          className="text-xs font-semibold text-[#004d5a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteApplicant(a)}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {/* TRAINING */}
          {tab === "training" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "training", data: null })}
                  className={btnPrimary}
                >
                  + Add Training
                </button>
                <button onClick={loadTraining} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{trainings.length}</b>
                </span>
              </div>
              {trainings.length === 0 ? (
                <div className="bg-white border border-dashed rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">No trainings</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {trainings.map((t) => (
                    <div
                      key={t._id}
                      className="bg-white rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold">{t.title}</p>
                          <p className="text-xs text-gray-500">
                            {t.trainer || "—"} · {fmtDate(t.date)}
                          </p>
                        </div>
                        <Badge status={t.status} />
                      </div>
                      <div className="mt-3 flex gap-3 text-xs">
                        <button
                          onClick={() =>
                            setModal({ type: "training", data: t })
                          }
                          className="font-semibold text-[#004d5a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTraining(t)}
                          className="font-semibold text-red-600 hover:underline ml-auto"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* DOCUMENTS */}
          {tab === "documents" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "document", data: null })}
                  className={btnPrimary}
                >
                  + Add Document
                </button>
                <button onClick={loadDocuments} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  Total: <b>{documents.length}</b>
                </span>
              </div>
              {documents.length === 0 ? (
                <div className="bg-white border border-dashed rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">No documents</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 divide-y">
                  {documents.map((d) => (
                    <div key={d._id} className="p-3 flex items-center gap-3">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{d.title}</p>
                        <p className="text-xs text-gray-500">
                          {d.staffName} · {d.type}
                        </p>
                      </div>
                      {d.fileUrl && (
                        <a
                          href={d.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-[#004d5a] hover:underline"
                        >
                          Open
                        </a>
                      )}
                      <button
                        onClick={() => deleteDocument(d)}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* ANNOUNCEMENTS */}
          {tab === "announcements" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "announcement", data: null })}
                  className={btnPrimary}
                >
                  + Add Announcement
                </button>
                <button onClick={loadAnnouncements} className={btnOutline}>
                  🔄 Refresh
                </button>
              </div>
              {announcements.length === 0 ? (
                <div className="bg-white border border-dashed rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">
                    No announcements
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div
                      key={a._id}
                      className="bg-white rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold">
                            {a.pinned && "📌 "}
                            {a.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {a.priority} · {fmtDate(a.createdAt)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              setModal({ type: "announcement", data: a })
                            }
                            className="text-xs font-semibold text-[#004d5a] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteAnnouncement(a)}
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                        {a.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* PAYROLL */}
          {tab === "payroll" && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
                <button
                  onClick={() => setModal({ type: "payroll", data: null })}
                  className={btnPrimary}
                  disabled={staff.length === 0}
                >
                  + New Salary Slip
                </button>
                <button onClick={loadPayroll} className={btnOutline}>
                  🔄 Refresh
                </button>
                <span className="text-sm text-gray-500 ml-auto">
                  {monthLabel(month)} · Total: <b>{payroll.length}</b>
                </span>
              </div>
              {payroll.length === 0 ? (
                <div className="bg-white border border-dashed rounded-xl p-10 text-center">
                  <p className="text-gray-700 font-semibold">
                    No salary slips for {monthLabel(month)}
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                      <tr>
                        <th className="text-left px-4 py-2">Employee</th>
                        <th className="text-left px-4 py-2">Month</th>
                        <th className="text-right px-4 py-2">Gross</th>
                        <th className="text-right px-4 py-2">Net</th>
                        <th className="text-left px-4 py-2">Status</th>
                        <th className="text-right px-4 py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {payroll.map((p) => (
                        <tr key={p._id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium">
                            {p.staffName}
                          </td>
                          <td className="px-4 py-2">{monthLabel(p.month)}</td>
                          <td className="px-4 py-2 text-right">
                            {taka(payrollCalc(p).gross)}
                          </td>
                          <td className="px-4 py-2 text-right font-semibold">
                            {taka(payrollCalc(p).net)}
                          </td>
                          <td className="px-4 py-2">
                            <Badge status={p.status} />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              onClick={() =>
                                setModal({ type: "payroll", data: p })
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
          )}
          {/* SETTINGS */}
          {tab === "settings" && (
            <SettingsPanel
              settings={settings}
              onSave={saveSettings}
              saving={saving}
            />
          )}
          {/* Placeholder tabs */}
          {["attendance", "finance", "history", "reports"].includes(tab) && (
            <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
              <p className="text-gray-700 font-semibold">
                {currentMenuItem?.label}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                এই সেকশনটি এখনো তৈরি হয়নি — আপনার backend অনুযায়ী যোগ করা
                যাবে।
              </p>
            </div>
          )}
          {tab === "employee-updates" && (
            <>
              <DutyBoard api={safeApi} />
              <EmployeeUpdates />
            </>
          )}
        </main>
      </div>

      {/* ============================================================ */}
      {/* MODALS */}
      {/* ============================================================ */}

      {/* Staff create/edit */}
      <Modal
        open={modal.type === "staff"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data ? "Edit Staff" : "Add Staff"}
      >
        <StaffForm
          initial={modal.data}
          onSave={saveStaff}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Staff view */}
      <Modal
        open={modal.type === "view-staff"}
        onClose={() => setModal({ type: null, data: null })}
        title="Staff Details"
      >
        {modal.data && (
          <StaffDetails
            s={modal.data}
            onEdit={() => setModal({ type: "staff", data: modal.data })}
            onDelete={() => deleteStaff(modal.data)}
            onClose={() => setModal({ type: null, data: null })}
          />
        )}
      </Modal>

      {/* Student create/edit */}
      <Modal
        open={modal.type === "student"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Student" : "Add Student"}
      >
        <StudentFormModal
          initial={modal.data}
          batches={batches}
          onSave={saveStudent}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Teacher create/edit */}
      <Modal
        open={modal.type === "teacher"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Teacher" : "Add Teacher"}
      >
        <TeacherFormModal
          initial={modal.data}
          onSave={saveTeacher}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Batch create/edit */}
      <Modal
        open={modal.type === "batch"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Batch" : "Add Batch"}
      >
        <BatchFormModal
          initial={modal.data}
          onSave={saveBatch}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Leave create/edit */}
      <Modal
        open={modal.type === "leave"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Leave" : "Add Leave"}
      >
        <LeaveFormModal
          initial={modal.data}
          staff={staff}
          onSave={saveLeave}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Performance create/edit */}
      <Modal
        open={modal.type === "performance"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Review" : "Add Review"}
      >
        <PerformanceFormModal
          initial={modal.data}
          staff={staff}
          onSave={savePerformance}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Job create/edit */}
      <Modal
        open={modal.type === "job"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Job" : "Add Job"}
      >
        <JobFormModal
          initial={modal.data}
          onSave={saveJob}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Applicant create/edit */}
      <Modal
        open={modal.type === "applicant"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Applicant" : "Add Applicant"}
      >
        <ApplicantFormModal
          initial={modal.data}
          jobs={jobs}
          onSave={saveApplicant}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Training create/edit */}
      <Modal
        open={modal.type === "training"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Training" : "Add Training"}
      >
        <TrainingFormModal
          initial={modal.data}
          staff={staff}
          onSave={saveTraining}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Document create/edit */}
      <Modal
        open={modal.type === "document"}
        onClose={() => setModal({ type: null, data: null })}
        title="Add Document"
      >
        <DocumentFormModal
          staff={staff}
          onSave={saveDocument}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Announcement create/edit */}
      <Modal
        open={modal.type === "announcement"}
        onClose={() => setModal({ type: null, data: null })}
        title={modal.data?._id ? "Edit Announcement" : "Add Announcement"}
      >
        <AnnouncementFormModal
          initial={modal.data}
          onSave={saveAnnouncement}
          onCancel={() => setModal({ type: null, data: null })}
          saving={saving}
        />
      </Modal>

      {/* Payroll create/edit */}
      <Modal
        open={modal.type === "payroll"}
        onClose={() => setModal({ type: null, data: null })}
        title="Salary Slip"
      >
        {modal.data?._id ? (
          <SalarySlip
            slip={modal.data}
            staffProfile={
              staff.find((s) => s._id === modal.data.staffId) || modal.data
            }
            settings={settings}
            onSave={saveSalarySlip}
            onClose={() => setModal({ type: null, data: null })}
            saving={saving}
          />
        ) : (
          <PayrollNewForm
            staff={staff}
            settings={settings}
            month={month}
            onSave={saveSalarySlip}
            onCancel={() => setModal({ type: null, data: null })}
            saving={saving}
          />
        )}
      </Modal>

      {/* APPOINTMENT DETAIL MODAL */}
      <Modal
        open={!!selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        title="Appointment Details"
      >
        {selectedAppointment && (
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white rounded-xl p-4">
              <p className="text-xs uppercase opacity-80">
                {selectedAppointment.service || "Appointment Request"}
              </p>
              <p className="text-lg font-bold mt-1">
                {`${selectedAppointment.firstName || ""} ${
                  selectedAppointment.lastName || ""
                }`.trim() || "—"}
              </p>
              <p className="text-sm opacity-90 mt-1">
                🕒 Submitted:{" "}
                {fmtDateTime(
                  selectedAppointment.submittedAt ||
                    selectedAppointment.createdAt,
                )}
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {[
                ["Phone", selectedAppointment.phone],
                ["Email", selectedAppointment.email],
                ["Service", selectedAppointment.service],
                ["Subject", selectedAppointment.subject],
                [
                  "Submitted At",
                  fmtDateTime(
                    selectedAppointment.submittedAt ||
                      selectedAppointment.createdAt,
                  ),
                ],
                ["Last Updated", fmtDateTime(selectedAppointment.updatedAt)],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-gray-100 pb-1.5">
                  <dt className="text-xs text-gray-500">{k}</dt>
                  <dd className="font-medium break-words">{v || "—"}</dd>
                </div>
              ))}
            </dl>

            <div>
              <h4 className="text-sm font-bold text-[#004d5a] mb-1">Message</h4>
              <p className="text-sm text-gray-800 whitespace-pre-wrap bg-gray-50 border border-gray-200 rounded-lg p-3">
                {selectedAppointment.message || "No message"}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-[#004d5a]">Reply</h4>
              {(selectedAppointment.replies || []).map((r) => (
                <div
                  key={r.sentAt}
                  className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm"
                >
                  <p className="text-xs text-gray-500">
                    {r.channel === "whatsapp" ? "💬 WhatsApp" : "✉ Email"}{" "}
                    {r.channel === "email"
                      ? "(পাঠানো হয়েছে)"
                      : "(খোলা হয়েছে)"}{" "}
                    · {fmtDateTime(r.sentAt)}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{r.message}</p>
                </div>
              ))}
              <textarea
                rows={4}
                maxLength={3000}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className={inputCls}
                placeholder="আপনার reply লিখুন…"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => sendReply("email")}
                  disabled={
                    sendingReply ||
                    !replyText.trim() ||
                    !selectedAppointment.email
                  }
                  className={btnPrimary}
                >
                  {sendingReply ? "Sending..." : "✉ Reply পাঠান"}
                </button>
                <button
                  onClick={() => sendReply("gmail")}
                  disabled={
                    sendingReply ||
                    !replyText.trim() ||
                    !selectedAppointment.email
                  }
                  className={`${btnOutline} disabled:opacity-60`}
                >
                  ✉ Gmail-এ পাঠান
                </button>
                <button
                  onClick={() => sendReply("whatsapp")}
                  disabled={
                    sendingReply ||
                    !replyText.trim() ||
                    !waNumber(selectedAppointment.phone)
                  }
                  className={`${btnOutline} disabled:opacity-60`}
                >
                  💬 WhatsApp-এ পাঠান
                </button>
              </div>
              {replyNote && (
                <p
                  role="status"
                  className={`text-sm font-semibold ${replyNote.ok ? "text-green-700" : "text-red-700"}`}
                >
                  {replyNote.text}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={appointmentEdit.status}
                onChange={(e) =>
                  setAppointmentEdit((f) => ({ ...f, status: e.target.value }))
                }
                className={inputCls}
              >
                {Object.entries(APPT_STATUS_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Manager Notes
              </label>
              <textarea
                rows={3}
                value={appointmentEdit.managerNotes}
                onChange={(e) =>
                  setAppointmentEdit((f) => ({
                    ...f,
                    managerNotes: e.target.value,
                  }))
                }
                className={inputCls}
                placeholder="Internal notes…"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-200">
              <button
                onClick={saveAppointment}
                disabled={savingAppointment}
                className={btnPrimary}
              >
                {savingAppointment ? "Saving..." : "Save Changes"}
              </button>
              <button
                onClick={() => deleteAppointment(selectedAppointment)}
                className={btnDanger}
              >
                Delete
              </button>
              <button
                onClick={() => setSelectedAppointment(null)}
                className={btnOutline}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* COMPLAINT DETAIL MODAL — main feature */}
      <Modal
        open={!!selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        title="Complaint Details"
      >
        {selectedComplaint && (
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white rounded-xl p-4">
              <p className="text-xs uppercase opacity-80">
                {COMPLAINT_TYPE_LABEL[selectedComplaint.type] ||
                  selectedComplaint.type}
              </p>
              <p className="text-lg font-bold mt-1">
                {selectedComplaint.anonymous
                  ? "Anonymous"
                  : selectedComplaint.name || "—"}
              </p>
              <p className="text-sm opacity-90 mt-1">
                {COMPLAINT_ROLE_LABEL[selectedComplaint.role]}
                {selectedComplaint.department &&
                  ` · ${
                    COMPLAINT_DEPT_LABEL[selectedComplaint.department] ||
                    selectedComplaint.department
                  }`}
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div className="border-b border-gray-100 pb-1.5">
                <dt className="text-xs text-gray-500">
                  {selectedComplaint.role === "employee"
                    ? "Employee ID"
                    : "Student ID"}
                </dt>
                <dd className="font-medium">
                  {selectedComplaint.anonymous
                    ? "Hidden"
                    : selectedComplaint.studentId ||
                      selectedComplaint.employeeId ||
                      "—"}
                </dd>
              </div>
              <div className="border-b border-gray-100 pb-1.5">
                <dt className="text-xs text-gray-500">Submitted</dt>
                <dd className="font-medium">
                  {new Date(selectedComplaint.submittedAt).toLocaleString(
                    "en-GB",
                  )}
                </dd>
              </div>
              <div className="border-b border-gray-100 pb-1.5">
                <dt className="text-xs text-gray-500">Rating</dt>
                <dd className="font-medium">
                  {selectedComplaint.rating
                    ? `★ ${selectedComplaint.rating}/5`
                    : "—"}
                </dd>
              </div>
            </dl>

            <div>
              <h4 className="text-sm font-bold text-[#004d5a] mb-1">Message</h4>
              <p className="text-sm text-gray-800 whitespace-pre-wrap bg-gray-50 border border-gray-200 rounded-lg p-3">
                {selectedComplaint.message}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={complaintEdit.status}
                onChange={(e) =>
                  setComplaintEdit((f) => ({
                    ...f,
                    status: e.target.value,
                  }))
                }
                className={inputCls}
              >
                <option value="new">New</option>
                <option value="in_review">In Review</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Manager Notes
              </label>
              <textarea
                rows={3}
                value={complaintEdit.managerNotes}
                onChange={(e) =>
                  setComplaintEdit((f) => ({
                    ...f,
                    managerNotes: e.target.value,
                  }))
                }
                className={inputCls}
                placeholder="Internal notes about this complaint…"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-200">
              <button
                onClick={saveComplaint}
                disabled={savingComplaint}
                className={btnPrimary}
              >
                {savingComplaint ? "Saving..." : "Save Changes"}
              </button>
              <button
                onClick={() => deleteComplaint(selectedComplaint)}
                className={btnDanger}
              >
                Delete
              </button>
              <button
                onClick={() => setSelectedComplaint(null)}
                className={btnOutline}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// =========================================================
// New payroll form (choose staff → build slip)
// ===========================================================
const PayrollNewForm = ({
  staff,
  settings,
  month,
  onSave,
  onCancel,
  saving,
}) => {
  const [staffId, setStaffId] = useState("");
  const selected = staff.find((s) => s._id === staffId);

  const handleCreate = () => {
    if (!selected) {
      alert("Select a staff member first");
      return;
    }
    const base = salaryGross(selected.salary || {});
    const tax = Math.round((base * (settings.taxPercent || 0)) / 100);
    const pf = Math.round((base * (settings.pfPercent || 0)) / 100);
    const slip = {
      staffId: selected._id,
      staffName: selected.name,
      month,
      basic: selected.salary?.basic || 0,
      houseRent: selected.salary?.houseRent || 0,
      transport: selected.salary?.transport || 0,
      medical: selected.salary?.medical || 0,
      otherAllowance: selected.salary?.otherAllowance || 0,
      bonus: 0,
      overtimeHours: 0,
      overtimeAmount: 0,
      tax,
      providentFund: pf,
      loan: 0,
      otherDeduction: 0,
      absentDays: 0,
      absentDeduction: 0,
      status: "draft",
    };
    onSave(slip, false);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Select Staff *
        </label>
        <select
          value={staffId}
          onChange={(e) => setStaffId(e.target.value)}
          className={inputCls}
        >
          <option value="">— Select —</option>
          {staff
            .filter((s) => s.status === "Active")
            .map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.designation})
              </option>
            ))}
        </select>
      </div>

      {selected && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm space-y-1">
          <p>
            <b>{selected.name}</b> · {selected.designation}
          </p>
          <p className="text-gray-600">
            Gross: {taka(salaryGross(selected.salary || {}))}
          </p>
          <p className="text-gray-600">Month: {monthLabel(month)}</p>
        </div>
      )}

      <div className="flex gap-3 pt-2 border-t border-gray-200">
        <button
          onClick={handleCreate}
          disabled={saving || !staffId}
          className={btnPrimary}
        >
          {saving ? "Creating..." : "Create Slip"}
        </button>
        <button onClick={onCancel} className={btnOutline}>
          Cancel
        </button>
      </div>
    </div>
  );
};
function EmployeeUpdates() {
  const [data, setData] = useState({});
  const [type, setType] = useState("attendance");
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api("/employee-activity")
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const decide = (id, status) =>
    api(`/employee-activity/${type}/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    })
      .then(load)
      .catch((e) => setError(e.message));

  const { fields = [], items = [] } = data[type] || {};

  return (
    <div className="space-y-3">
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className={inputCls}
      >
        {[
          ["attendance", "হাজিরা"],
          ["leaves", "ছুটির আবেদন"],
          ["corrections", "হাজিরা সংশোধন"],
          ["reports", "দৈনিক রিপোর্ট"],
          ["requests", "অগ্রিম ও খরচ"],
          ["messages", "বার্তা"],
          ["tasks", "টাস্ক"],
          ["documents", "ডকুমেন্ট"],
          ["profiles", "প্রোফাইল"],
        ].map(([key, label]) => (
          <option key={key} value={key}>
            {label} ({data[key]?.items.length || 0})
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {items.length === 0 && (
        <p className="text-sm text-gray-500">কোনো তথ্য নেই।</p>
      )}
      {items.map((x) => (
        <div
          key={x._id}
          className="bg-white border border-gray-200 rounded-xl p-4 text-sm"
        >
          <p className="font-bold text-[#004d5a]">{x.name}</p>
          {fields.map(
            (f) =>
              x[f] !== undefined &&
              x[f] !== "" && (
                <p key={f} className="break-words">
                  <span className="text-gray-500">{f}:</span> {String(x[f])}
                </p>
              ),
          )}
          {["leaves", "requests", "corrections"].includes(type) &&
            x.status === "Pending" && (
              <div className="mt-2 flex gap-4 font-semibold">
                <button
                  onClick={() => decide(x._id, "Approved")}
                  className="text-green-700"
                >
                  অনুমোদন
                </button>
                <button
                  onClick={() => decide(x._id, "Rejected")}
                  className="text-red-600"
                >
                  বাতিল
                </button>
              </div>
            )}
        </div>
      ))}
    </div>
  );
}

export default ManagerDashboard;

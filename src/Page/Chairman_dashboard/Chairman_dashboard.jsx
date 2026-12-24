import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";
// Robust list extractor — handles {items}, {staff}, {data}, or raw array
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
const TOKEN_KEY = "chairman_token";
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
  localStorage.removeItem("chairman_auth");
  sessionStorage.removeItem("chairman_auth");
};

// chairman token: base64(payload).signature ; exp milliseconds e
const isTokenExpired = (token) => {
  try {
    return JSON.parse(atob(token.split(".")[0])).exp <= Date.now();
  } catch {
    return true;
  }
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
    const e = new Error(
      "Server chairman token accept koreni (401). Server e notun manager.js boshiye restart korun.",
    );
    e.code = 401;
    throw e;
  }
  if (!res.ok) throw new Error(data.message || `Server error (${res.status})`);
  return data;
}

// ===== helpers =====
// Bangladesh er local date (toISOString UTC date dey)
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const currentMonth = () => today().slice(0, 7);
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
  { key: "chairman", label: "Profile" },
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
              Tarbiyah Online Academy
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

// ========================================================
// HRM: JOB FORM
// =========================================================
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
    onSave({ ...form, jobTitle: job?.title || "" });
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
const ChairmanDashboard = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());
  const [staff, setStaff] = useState([]);
  const [payroll, setPayroll] = useState({});
  const [profiles, setProfiles] = useState({ manager: null, chairman: null });
  const [settings, setSettings] = useState({
    taxPercent: 5,
    pfPercent: 5,
    workingDays: 26,
    overtimeRate: 200,
  });
  const [history, setHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [finance, setFinance] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);

  // Staff Directory filters
  const [staffSearch, setStaffSearch] = useState("");
  const [staffMeta, setStaffMeta] = useState(undefined);
  const [staffDeptFilter, setStaffDeptFilter] = useState("All");
  const [staffEmpFilter, setStaffEmpFilter] = useState("All");
  const [staffStatusFilter, setStaffStatusFilter] = useState("All");

  // Filter states
  const [studentDept, setStudentDept] = useState("All");
  const [studentBatchId, setStudentBatchId] = useState("All");
  const [teacherDept, setTeacherDept] = useState("All");

  // Modal states
  const [studentModal, setStudentModal] = useState(null);
  const [teacherModal, setTeacherModal] = useState(null);
  const [batchModal, setBatchModal] = useState(null);

  const [appointments, setAppointments] = useState([]);
  const [appointmentStatus, setAppointmentStatus] = useState("All");
  const [appointmentModal, setAppointmentModal] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(today);
  const [leaves, setLeaves] = useState([]);
  const [leaveStatus, setLeaveStatus] = useState("All");
  const [leaveModal, setLeaveModal] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [performanceModal, setPerformanceModal] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [jobModal, setJobModal] = useState(null);
  const [applicantModal, setApplicantModal] = useState(null);
  const [recruitmentTab, setRecruitmentTab] = useState("jobs");
  const [trainings, setTrainings] = useState([]);
  const [trainingModal, setTrainingModal] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [documentModal, setDocumentModal] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [announcementModal, setAnnouncementModal] = useState(null);

  const flash = (m) => {
    setNotice(m);
    setTimeout(() => setNotice(""), 3000);
  };

  const handleErr = useCallback(
    (err) => {
      const token = getToken();
      // token na thakle ba meyad sesh hole tobei logout
      if (err.code === 401 && (!token || isTokenExpired(token))) {
        clearToken();
        navigate("/chairman-login", { replace: true });
      } else setError(err.message);
    },
    [navigate],
  );

  const logout = useCallback(() => {
    clearToken();
    navigate("/", { replace: true });
  }, [navigate]);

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
          st,
          stu,
          tea,
          bat,
          notif,
          fin,
          att,
          apt,
          attRecords,
          lv,
          perf,
          jb,
          appl,
          trn,
          docs,
          anns,
        ] = await Promise.all([
          api("/profile").catch(() => ({ manager: null, chairman: null })),
          api("/staff").catch((err) => {
            handleErr(err);
            return { items: [] };
          }),
          api(`/payroll?month=${m}`).catch(() => ({ payroll: {} })),
          api("/history").catch(() => ({ items: [] })),
          api(`/reports?year=${m.slice(0, 4)}`).catch(() => ({ months: [] })),
          api("/settings").catch(() => null),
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

        // ✅ Staff — MongoDB staff_seed থেকে
        const staffList = pickItems(s, "staff").map(normStaff);
        setStaff(staffList);
        setStaffMeta(s?.meta || { total: staffList.length });

        setPayroll(pay?.payroll || {});
        setHistory(pickItems(hist));
        setReports(rep?.months || []);
        if (st) setSettings((prev) => ({ ...prev, ...st }));

        setStudents(pickItems(stu));
        setTeachers(pickItems(tea));
        setBatches(pickItems(bat));
        setNotifications(pickItems(notif));
        setFinance(fin);
        setAttendance(att);
        setAppointments(pickItems(apt));
        setAttendanceRecords(pickItems(attRecords));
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
    const token = getToken();
    if (!token || isTokenExpired(token)) {
      clearToken();
      navigate("/chairman-login", { replace: true });
      return;
    }
    loadAll(month);
  }, [navigate, month, loadAll]);

  // ===== STAFF =====
  const saveStaff = async (data) => {
    setSaving(true);
    setError("");
    try {
      if (modal?.data) {
        const { staff: updated } = await api(`/staff/${modal.data._id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
        setStaff((prev) =>
          prev.map((s) => (s._id === updated._id ? updated : s)),
        );
        flash("Staff updated.");
      } else {
        const { staff: created } = await api("/staff", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setStaff((prev) => [...prev, created]);
        flash("Staff created.");
      }
      setModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteStaff = async (s) => {
    if (!window.confirm(`Delete ${s.name}?`)) return;
    try {
      await api(`/staff/${s._id}`, { method: "DELETE" });
      setStaff((prev) => prev.filter((x) => x._id !== s._id));
      flash("Staff deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== PAYROLL =====
  const generatePayroll = async () => {
    setSaving(true);
    try {
      const { payroll: p } = await api("/payroll/generate", {
        method: "POST",
        body: JSON.stringify({ month }),
      });
      setPayroll(p);
      flash("Payroll generated.");
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const saveSlip = async (slip, markPaid) => {
    setSaving(true);
    try {
      const payload = { ...slip, status: markPaid ? "paid" : slip.status };
      if (markPaid && !slip.paidAt) payload.paidAt = new Date().toISOString();
      const { slip: updated } = await api(`/payroll/${slip.staffId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setPayroll((prev) => ({ ...prev, [slip.staffId]: updated }));
      flash(markPaid ? "Salary marked as paid." : "Draft saved.");
      if (markPaid) setModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const bulkPay = async (slips) => {
    if (!slips.length) return;
    if (!window.confirm(`Mark ${slips.length} salary records as paid?`)) return;
    setSaving(true);
    try {
      await api("/payroll/bulk-pay", {
        method: "POST",
        body: JSON.stringify({ month, staffIds: slips.map((s) => s.staffId) }),
      });
      const { payroll: p } = await api(`/payroll?month=${month}`);
      setPayroll(p);
      flash(`${slips.length} salaries marked as paid.`);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };

  // ===== PROFILES =====
  const saveProfile = async (role, data, exists) => {
    setSaving(true);
    try {
      const { profile } = await api(`/profile/${role}`, {
        method: exists ? "PUT" : "POST",
        body: JSON.stringify(data),
      });
      setProfiles((p) => ({ ...p, [role]: profile }));
      flash(exists ? "Profile updated." : "Profile created.");
      return true;
    } catch (err) {
      handleErr(err);
      return false;
    } finally {
      setSaving(false);
    }
  };
  const deleteProfile = async (role, title) => {
    if (!window.confirm(`Delete ${title} profile?`)) return;
    try {
      await api(`/profile/${role}`, { method: "DELETE" });
      setProfiles((p) => ({ ...p, [role]: null }));
      flash("Profile deleted.");
    } catch (err) {
      handleErr(err);
    }
  };
  const saveSettings = async (next) => {
    setSaving(true);
    try {
      const st = await api("/settings", {
        method: "PUT",
        body: JSON.stringify(next),
      });
      setSettings(st);
      flash("Settings saved.");
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };

  // ===== BATCHES =====
  const saveBatch = async (data) => {
    setSaving(true);
    setError("");
    try {
      if (batchModal?.data?._id) {
        // Backend API for updating batch (Assuming it exists or using Manager endpoint)
        const { batch: updated } = await api(
          `/batches/${batchModal.data._id}`,
          {
            method: "PUT",
            body: JSON.stringify(data),
          },
        );
        setBatches((prev) =>
          prev.map((b) => (b._id === updated._id ? updated : b)),
        );
        flash("Batch updated.");
      } else {
        const { batch: created } = await api("/batches", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setBatches((prev) => [...prev, created]);
        flash("Batch created.");
      }
      setBatchModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteBatch = async (b) => {
    if (!window.confirm(`Delete batch "${b.name}"?`)) return;
    try {
      await api(`/batches/${b._id}`, { method: "DELETE" });
      setBatches((prev) => prev.filter((x) => x._id !== b._id));
      flash("Batch deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== STUDENTS =====
  const saveStudent = async (data) => {
    setSaving(true);
    setError("");
    try {
      if (studentModal?.data?._id) {
        const { student: updated } = await api(
          `/students/${studentModal.data._id}`,
          { method: "PUT", body: JSON.stringify(data) },
        );
        setStudents((prev) =>
          prev.map((s) => (s._id === updated._id ? updated : s)),
        );
        flash("Student updated.");
      } else {
        const { student: created } = await api("/students", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setStudents((prev) => [created, ...prev]);
        flash("Student added.");
      }
      setStudentModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteStudent = async (s) => {
    if (!window.confirm(`Delete "${s.name}"?`)) return;
    try {
      await api(`/students/${s._id}`, { method: "DELETE" });
      setStudents((prev) => prev.filter((x) => x._id !== s._id));
      flash("Student deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== TEACHERS =====
  const saveTeacher = async (data) => {
    setSaving(true);
    setError("");
    try {
      if (teacherModal?.data?._id) {
        const { teacher: updated } = await api(
          `/teachers/${teacherModal.data._id}`,
          { method: "PUT", body: JSON.stringify(data) },
        );
        setTeachers((prev) =>
          prev.map((t) => (t._id === updated._id ? updated : t)),
        );
        flash("Teacher updated.");
      } else {
        const { teacher: created } = await api("/teachers", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setTeachers((prev) => [created, ...prev]);
        flash("Teacher added.");
      }
      setTeacherModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteTeacher = async (t) => {
    if (!window.confirm(`Delete teacher "${t.name}"?`)) return;
    try {
      await api(`/teachers/${t._id}`, { method: "DELETE" });
      setTeachers((prev) => prev.filter((x) => x._id !== t._id));
      flash("Teacher deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== APPOINTMENTS =====
  const updateAppointmentStatus = async (a, status) => {
    try {
      const { appointment } = await api(`/appointments/${a._id}`, {
        method: "PUT",
        body: JSON.stringify({ status, isRead: true }),
      });
      setAppointments((prev) =>
        prev.map((x) => (x._id === appointment._id ? appointment : x)),
      );
      flash(`Status → ${status}`);
    } catch (err) {
      handleErr(err);
    }
  };
  const markAppointmentRead = async (a) => {
    if (a.isRead) return;
    try {
      const { appointment } = await api(`/appointments/${a._id}`, {
        method: "PUT",
        body: JSON.stringify({ isRead: true }),
      });
      setAppointments((prev) =>
        prev.map((x) => (x._id === appointment._id ? appointment : x)),
      );
    } catch {
      /* silent */
    }
  };
  const deleteAppointment = async (a) => {
    if (!window.confirm(`Delete appointment from "${a.fullName}"?`)) return;
    try {
      await api(`/appointments/${a._id}`, { method: "DELETE" });
      setAppointments((prev) => prev.filter((x) => x._id !== a._id));
      flash("Appointment deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== ATTENDANCE =====
  const markAttendance = async (staffMember, status) => {
    try {
      const { record } = await api("/attendance/records", {
        method: "POST",
        body: JSON.stringify({
          staffId: staffMember._id,
          staffName: staffMember.name,
          date: attendanceDate,
          status,
        }),
      });
      setAttendanceRecords((prev) => {
        const idx = prev.findIndex(
          (r) => r.staffId === record.staffId && r.date === record.date,
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = record;
          return copy;
        }
        return [record, ...prev];
      });
      flash(`Marked ${status}`);
    } catch (err) {
      handleErr(err);
    }
  };
  const bulkMarkPresent = async () => {
    if (
      !window.confirm(`Mark all active staff as Present for ${attendanceDate}?`)
    )
      return;
    try {
      const records = staff
        .filter((s) => s.status === "Active")
        .map((s) => ({ staffId: s._id, staffName: s.name, status: "Present" }));
      await api("/attendance/bulk", {
        method: "POST",
        body: JSON.stringify({ date: attendanceDate, records }),
      });
      const { items } = await api(`/attendance/records?date=${attendanceDate}`);
      setAttendanceRecords(items || []);
      flash("Bulk attendance marked.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== LEAVES =====
  const saveLeave = async (data) => {
    setSaving(true);
    try {
      if (leaveModal?.data?._id) {
        const { leave } = await api(`/leaves/${leaveModal.data._id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
        setLeaves((prev) => prev.map((l) => (l._id === leave._id ? leave : l)));
        flash("Leave updated.");
      } else {
        const { leave } = await api("/leaves", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setLeaves((prev) => [leave, ...prev]);
        flash("Leave request created.");
      }
      setLeaveModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const updateLeaveStatus = async (l, status) => {
    try {
      const { leave } = await api(`/leaves/${l._id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      setLeaves((prev) => prev.map((x) => (x._id === leave._id ? leave : x)));
      flash(`Leave ${status}`);
    } catch (err) {
      handleErr(err);
    }
  };
  const deleteLeave = async (l) => {
    if (!window.confirm(`Delete leave request?`)) return;
    try {
      await api(`/leaves/${l._id}`, { method: "DELETE" });
      setLeaves((prev) => prev.filter((x) => x._id !== l._id));
      flash("Leave deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== PERFORMANCE =====
  const savePerformance = async (data) => {
    setSaving(true);
    try {
      if (performanceModal?.data?._id) {
        const { review } = await api(
          `/performance/${performanceModal.data._id}`,
          { method: "PUT", body: JSON.stringify(data) },
        );
        setPerformance((prev) =>
          prev.map((p) => (p._id === review._id ? review : p)),
        );
        flash("Review updated.");
      } else {
        const { review } = await api("/performance", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setPerformance((prev) => [review, ...prev]);
        flash("Review created.");
      }
      setPerformanceModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deletePerformance = async (p) => {
    if (!window.confirm(`Delete review?`)) return;
    try {
      await api(`/performance/${p._id}`, { method: "DELETE" });
      setPerformance((prev) => prev.filter((x) => x._id !== p._id));
      flash("Review deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== JOBS =====
  const saveJob = async (data) => {
    setSaving(true);
    try {
      if (jobModal?.data?._id) {
        const { job } = await api(`/jobs/${jobModal.data._id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
        setJobs((prev) => prev.map((j) => (j._id === job._id ? job : j)));
        flash("Job updated.");
      } else {
        const { job } = await api("/jobs", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setJobs((prev) => [job, ...prev]);
        flash("Job posted.");
      }
      setJobModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteJob = async (j) => {
    if (!window.confirm(`Delete job "${j.title}"?`)) return;
    try {
      await api(`/jobs/${j._id}`, { method: "DELETE" });
      setJobs((prev) => prev.filter((x) => x._id !== j._id));
      flash("Job deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== APPLICANTS =====
  const saveApplicant = async (data) => {
    setSaving(true);
    try {
      if (applicantModal?.data?._id) {
        const { applicant } = await api(
          `/applicants/${applicantModal.data._id}`,
          { method: "PUT", body: JSON.stringify(data) },
        );
        setApplicants((prev) =>
          prev.map((a) => (a._id === applicant._id ? applicant : a)),
        );
        flash("Applicant updated.");
      } else {
        const { applicant } = await api("/applicants", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setApplicants((prev) => [applicant, ...prev]);
        flash("Applicant added.");
      }
      setApplicantModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteApplicant = async (a) => {
    if (!window.confirm(`Delete applicant?`)) return;
    try {
      await api(`/applicants/${a._id}`, { method: "DELETE" });
      setApplicants((prev) => prev.filter((x) => x._id !== a._id));
      flash("Applicant deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== TRAININGS =====
  const saveTraining = async (data) => {
    setSaving(true);
    try {
      if (trainingModal?.data?._id) {
        const { training } = await api(`/trainings/${trainingModal.data._id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
        setTrainings((prev) =>
          prev.map((t) => (t._id === training._id ? training : t)),
        );
        flash("Training updated.");
      } else {
        const { training } = await api("/trainings", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setTrainings((prev) => [training, ...prev]);
        flash("Training created.");
      }
      setTrainingModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteTraining = async (t) => {
    if (!window.confirm(`Delete training "${t.title}"?`)) return;
    try {
      await api(`/trainings/${t._id}`, { method: "DELETE" });
      setTrainings((prev) => prev.filter((x) => x._id !== t._id));
      flash("Training deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== DOCUMENTS =====
  const saveDocument = async (data) => {
    setSaving(true);
    try {
      const { document } = await api("/documents", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setDocuments((prev) => [document, ...prev]);
      flash("Document added.");
      setDocumentModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteDocument = async (d) => {
    if (!window.confirm(`Delete document "${d.title}"?`)) return;
    try {
      await api(`/documents/${d._id}`, { method: "DELETE" });
      setDocuments((prev) => prev.filter((x) => x._id !== d._id));
      flash("Document deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== ANNOUNCEMENTS =====
  const saveAnnouncement = async (data) => {
    setSaving(true);
    try {
      if (announcementModal?.data?._id) {
        const { announcement } = await api(
          `/announcements/${announcementModal.data._id}`,
          { method: "PUT", body: JSON.stringify(data) },
        );
        setAnnouncements((prev) =>
          prev.map((a) => (a._id === announcement._id ? announcement : a)),
        );
        flash("Announcement updated.");
      } else {
        const { announcement } = await api("/announcements", {
          method: "POST",
          body: JSON.stringify(data),
        });
        setAnnouncements((prev) => [announcement, ...prev]);
        flash("Announcement posted.");
      }
      setAnnouncementModal(null);
    } catch (err) {
      handleErr(err);
    } finally {
      setSaving(false);
    }
  };
  const deleteAnnouncement = async (a) => {
    if (!window.confirm(`Delete announcement?`)) return;
    try {
      await api(`/announcements/${a._id}`, { method: "DELETE" });
      setAnnouncements((prev) => prev.filter((x) => x._id !== a._id));
      flash("Announcement deleted.");
    } catch (err) {
      handleErr(err);
    }
  };

  // ===== COMPUTED =====
  const filteredAppointments =
    appointmentStatus === "All"
      ? appointments
      : appointments.filter((a) => a.status === appointmentStatus);

  const deptBatches = batches.filter((b) =>
    studentDept === "All"
      ? true
      : String(b.department || "").toLowerCase() === studentDept.toLowerCase(),
  );

  const filteredStudents = students.filter((s) => {
    const matchDept =
      studentDept === "All" ||
      String(s.department || "").toLowerCase() === studentDept.toLowerCase();
    if (!matchDept) return false;

    if (studentBatchId !== "All") {
      return String(s.batchId) === String(studentBatchId);
    }

    return true;
  });

  const filteredTeachers =
    teacherDept === "All"
      ? teachers
      : teachers.filter(
          (t) =>
            String(t.department || "").toLowerCase() ===
            teacherDept.toLowerCase(),
        );

  const go = (k) => {
    setTab(k);
    setMenuOpen(false);
  };

  const activeStaff = staff.filter((s) => s.status === "Active");
  const staffDepartments = [
    ...new Set(
      staff.map((s) => String(s.department || "").trim()).filter(Boolean),
    ),
  ].sort();
  const filteredStaff = staff.filter((s) => {
    if (staffDeptFilter !== "All" && (s.department || "") !== staffDeptFilter)
      return false;
    if (staffEmpFilter !== "All" && (s.employmentType || "") !== staffEmpFilter)
      return false;
    if (staffStatusFilter !== "All" && (s.status || "") !== staffStatusFilter)
      return false;
    const q = staffSearch.trim().toLowerCase();
    if (!q) return true;
    return [
      s.employeeId,
      s.name,
      s.designation,
      s.department,
      s.phone,
      s.email,
      s.remarks,
      s.bank?.accountName,
      s.bank?.accountNumber,
      s.bank?.bankName,
    ].some((v) =>
      String(v || "")
        .toLowerCase()
        .includes(q),
    );
  });
  const monthPay = Object.values(payroll);
  const monthTotal = monthPay.reduce((a, p) => a + payrollCalc(p).net, 0);
  const monthPaid = monthPay
    .filter((p) => p.status === "paid")
    .reduce((a, p) => a + payrollCalc(p).net, 0);
  const current = MENU.find((m) => m.key === tab);

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#004d5a] text-white flex flex-col transform transition-transform lg:static lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="p-4 border-b border-white/10">
          <Link to="/" className="inline-block bg-white rounded-md px-2 py-1">
            <img src={logo} alt="Tarbiyah" className="h-9 w-auto" />
          </Link>
          <p className="text-xs text-teal-200 mt-2">Chairman Portal</p>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {MENU.map((m) => (
            <button
              key={m.key}
              onClick={() => go(m.key)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition ${tab === m.key ? "bg-white text-[#004d5a]" : "text-teal-50 hover:bg-white/10"}`}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button
            onClick={logout}
            className="w-full px-3 py-2.5 rounded-lg text-sm font-semibold bg-white/10 hover:bg-white/20"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            onClick={() => setMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-gray-100"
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
            {current?.label || "Dashboard"}
          </h1>
          {profiles.chairman && (
            <button
              onClick={() => go("chairman")}
              className="flex items-center gap-2 rounded-full hover:bg-gray-100 pr-3"
            >
              <Avatar
                name={profiles.chairman.name}
                photo={profiles.chairman.photo}
                size="w-9 h-9"
              />
              <span className="hidden sm:block text-sm font-medium text-gray-700">
                {profiles.chairman.name}
              </span>
            </button>
          )}
        </header>

        <main className="p-4 sm:p-6 space-y-5">
          {notice && (
            <div className="text-sm text-green-800 bg-green-50 border border-green-200 px-3 py-2 rounded-lg">
              {notice}
            </div>
          )}
          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}
          {loading && <p className="text-gray-500 text-sm">Loading...</p>}
          {/* ===== OVERVIEW ===== */}
          {tab === "overview" && !loading && (
            <>
              <div className="flex items-center gap-3 flex-wrap">
                <label className="text-sm text-gray-600">Month</label>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
                <span className="text-xs text-gray-400">
                  {monthLabel(month)}
                </span>
              </div>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <Stat label="Active Staff" value={activeStaff.length} />
                <Stat label="Students" value={students.length} />
                <Stat label="Teachers" value={teachers.length} />
                <Stat label="Appointments" value={appointments.length} />
                <Stat label="Monthly Payroll" value={taka(monthTotal)} />
                <Stat
                  label="Paid"
                  value={taka(monthPaid)}
                  tone="text-green-700"
                />
                <Stat
                  label="Outstanding"
                  value={taka(monthTotal - monthPaid)}
                  tone="text-amber-700"
                />
                <Stat
                  label="Student Income"
                  value={taka(finance?.income?.total)}
                  tone="text-green-700"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <button
                  onClick={() => go("students")}
                  className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-[#006b7a]"
                >
                  <div className="text-2xl mb-2">🎓</div>
                  <p className="font-semibold text-[#004d5a]">Students</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {students.length} enrolled
                  </p>
                </button>
                <button
                  onClick={() => go("appointments")}
                  className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-[#006b7a]"
                >
                  <div className="text-2xl mb-2">📅</div>
                  <p className="font-semibold text-[#004d5a]">Appointments</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {appointments.filter((a) => !a.isRead).length} unread
                  </p>
                </button>
                <button
                  onClick={() => go("attendance")}
                  className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-[#006b7a]"
                >
                  <div className="text-2xl mb-2">✅</div>
                  <p className="font-semibold text-[#004d5a]">Attendance</p>
                  <p className="text-sm text-gray-500 mt-1">Today's marks</p>
                </button>
                <button
                  onClick={() => go("finance")}
                  className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-[#006b7a]"
                >
                  <div className="text-2xl mb-2">📊</div>
                  <p className="font-semibold text-[#004d5a]">Finance</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Income vs Expense
                  </p>
                </button>
              </div>
            </>
          )}
          {/* ===== STUDENTS ===== */}
          {tab === "students" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Total Students" value={filteredStudents.length} />
                <Stat
                  label="Active"
                  value={
                    filteredStudents.filter((s) => s.status === "Active").length
                  }
                  tone="text-green-700"
                />
                <Stat
                  label="With Due"
                  value={
                    filteredStudents.filter((s) => Number(s.dueAmount || 0) > 0)
                      .length
                  }
                  tone="text-amber-700"
                />
                <Stat
                  label="Total Due"
                  value={taka(
                    filteredStudents.reduce(
                      (a, s) => a + Number(s.dueAmount || 0),
                      0,
                    ),
                  )}
                  tone="text-red-700"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex flex-wrap gap-3 flex-1">
                  <div className="flex-1 max-w-xs">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Filter by Department
                    </label>
                    <select
                      value={studentDept}
                      onChange={(e) => {
                        setStudentDept(e.target.value);
                        setStudentBatchId("All");
                      }}
                      className={inputCls}
                    >
                      <option value="All">All Departments</option>
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  {studentDept !== "All" && (
                    <div className="flex-1 max-w-xs">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Filter by Batch
                      </label>
                      <select
                        value={studentBatchId}
                        onChange={(e) => setStudentBatchId(e.target.value)}
                        className={inputCls}
                      >
                        <option value="All">All Batches</option>
                        {deptBatches.map((b) => (
                          <option key={b._id} value={b._id}>
                            {b.name} ({b.students || 0} students)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setStudentModal({ data: null })}
                  className={btnPrimary}
                >
                  + Add Student
                </button>
              </div>

              {/* Batch Summary Cards */}
              {studentDept !== "All" && studentBatchId === "All" && (
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="font-bold text-[#004d5a] mb-3 flex items-center gap-2">
                    <span>📁</span> Available Batches in {studentDept}
                  </h3>
                  {deptBatches.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No batches found in this department.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {deptBatches.map((b) => (
                        <button
                          key={b._id}
                          onClick={() => setStudentBatchId(b._id)}
                          className="text-left border border-gray-200 rounded-lg p-3 hover:border-[#006b7a] hover:bg-gray-50 transition"
                        >
                          <div className="flex justify-between items-start">
                            <p className="font-semibold text-[#004d5a] truncate">
                              {b.name}
                            </p>
                            <span className="bg-[#004d5a]/10 text-[#004d5a] text-xs font-bold px-2 py-0.5 rounded-full shrink-0">
                              {b.students || 0} Students
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            {b.course}
                          </p>
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            📅 {b.schedule || "No schedule"}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Course</th>
                      <th className="px-4 py-3 font-semibold">Department</th>
                      <th className="px-4 py-3 font-semibold">Batch</th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Fee
                      </th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Paid
                      </th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Due
                      </th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td
                          colSpan="9"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No students found for the selected filters.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => {
                        const batchObj = batches.find(
                          (b) => String(b._id) === String(s.batchId),
                        );
                        return (
                          <tr
                            key={s._id || s.studentId}
                            className="hover:bg-gray-50"
                          >
                            <td className="px-4 py-3">
                              <p className="font-semibold text-gray-900">
                                {s.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                ID: {s.studentId} • {s.phone}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {s.course}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {s.department || "—"}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {batchObj ? batchObj.name : s.batchId || "—"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {taka(s.courseFee)}
                            </td>
                            <td className="px-4 py-3 text-right text-green-700">
                              {taka(s.paidAmount)}
                            </td>
                            <td className="px-4 py-3 text-right text-red-700 font-semibold">
                              {taka(s.dueAmount)}
                            </td>
                            <td className="px-4 py-3">
                              <Badge status={s.status || "Active"} />
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                onClick={() => setStudentModal({ data: s })}
                                className="text-[#004d5a] font-semibold hover:underline mr-3"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteStudent(s)}
                                className="text-red-600 font-semibold hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ===== TEACHERS ===== */}
          {tab === "teachers" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex-1 max-w-xs">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Filter by Department
                  </label>
                  <select
                    value={teacherDept}
                    onChange={(e) => setTeacherDept(e.target.value)}
                    className={inputCls}
                  >
                    <option value="All">All Departments</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => setTeacherModal({ data: null })}
                  className={btnPrimary}
                >
                  + Add Teacher
                </button>
              </div>
              <p className="text-sm text-gray-600">
                {filteredTeachers.length} teacher(s)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTeachers.length === 0 ? (
                  <div className="col-span-full bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                    No teachers in this department.
                  </div>
                ) : (
                  filteredTeachers.map((t) => (
                    <div
                      key={t._id || t.id}
                      className="bg-white border border-gray-200 rounded-xl p-4 flex gap-3"
                    >
                      <Avatar
                        name={t.name}
                        photo={t.photo || t.profileImage}
                        size="w-12 h-12"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-900 truncate">
                          {t.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {t.designation || "Teacher"}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {t.email}
                        </p>
                        <p className="text-xs text-[#006b7a] mt-1">
                          {t.department || "—"}
                        </p>
                        <div className="mt-2 flex gap-3">
                          <button
                            onClick={() => setTeacherModal({ data: t })}
                            className="text-[#004d5a] text-xs font-semibold hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteTeacher(t)}
                            className="text-red-600 text-xs font-semibold hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {/* ===== BATCHES ===== */}
          {tab === "batches" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <Stat label="Total Batches" value={batches.length} />
                <Stat
                  label="Active"
                  value={batches.filter((b) => b.status === "Active").length}
                  tone="text-green-700"
                />
                <Stat
                  label="Upcoming"
                  value={batches.filter((b) => b.status === "Upcoming").length}
                  tone="text-amber-700"
                />
                <Stat
                  label="Total Students"
                  value={batches.reduce(
                    (sum, b) => sum + (Number(b.students) || 0),
                    0,
                  )}
                  tone="text-blue-700"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
                <div>
                  <h3 className="font-bold text-[#004d5a]">Batch List</h3>
                  <p className="text-sm text-gray-500">
                    Create and manage all batches
                  </p>
                </div>
                <button
                  onClick={() => setBatchModal({ data: null })}
                  className={btnPrimary}
                >
                  + Create Batch
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {batches.length === 0 ? (
                  <div className="col-span-full bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                    No batches created yet.
                  </div>
                ) : (
                  batches.map((b) => (
                    <div
                      key={b._id || b.id}
                      className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition"
                    >
                      <div
                        className={`h-1 ${b.status === "Active" ? "bg-green-500" : b.status === "Upcoming" ? "bg-yellow-500" : b.status === "Completed" ? "bg-blue-500" : "bg-red-500"}`}
                      />
                      <div className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-gray-900 text-sm">
                              {b.name}
                            </h3>
                            <p className="text-xs text-gray-500">{b.course}</p>
                            {b.department && (
                              <p className="text-[10px] text-teal-600 font-semibold mt-0.5">
                                🏛️ {b.department}
                              </p>
                            )}
                          </div>
                          <Badge status={b.status} />
                        </div>
                        <div className="mt-3 space-y-1 text-xs text-gray-600">
                          <p>👥 {b.students || 0} Students</p>
                          <p>⏱ {b.schedule || "No schedule"}</p>
                          <p>👤 {b.teacher || "Not Assigned"}</p>
                        </div>
                        <div className="mt-4 flex gap-2 pt-3 border-t border-gray-100">
                          <button
                            onClick={() => setBatchModal({ data: b })}
                            className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold py-2 rounded-lg"
                          >
                            Edit Batch
                          </button>
                          <button
                            onClick={() => deleteBatch(b)}
                            className="px-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {/* ===== APPOINTMENTS ===== */}
          {tab === "appointments" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Total" value={appointments.length} />
                <Stat
                  label="Pending"
                  value={
                    appointments.filter((a) => a.status === "Pending").length
                  }
                  tone="text-amber-700"
                />
                <Stat
                  label="Scheduled"
                  value={
                    appointments.filter((a) => a.status === "Scheduled").length
                  }
                  tone="text-blue-700"
                />
                <Stat
                  label="Unread"
                  value={appointments.filter((a) => !a.isRead).length}
                  tone="text-red-700"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex-1 max-w-xs">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Filter by Status
                  </label>
                  <select
                    value={appointmentStatus}
                    onChange={(e) => setAppointmentStatus(e.target.value)}
                    className={inputCls}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <button onClick={() => loadAll(month)} className={btnOutline}>
                  🔄 Refresh
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">Contact</th>
                      <th className="px-4 py-3 font-semibold">Service</th>
                      <th className="px-4 py-3 font-semibold">Subject</th>
                      <th className="px-4 py-3 font-semibold">Received</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredAppointments.length === 0 ? (
                      <tr>
                        <td
                          colSpan="7"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No appointments yet.
                        </td>
                      </tr>
                    ) : (
                      filteredAppointments.map((a) => (
                        <tr
                          key={a._id}
                          className={
                            a.isRead
                              ? "hover:bg-gray-50"
                              : "bg-amber-50/40 hover:bg-amber-50"
                          }
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {!a.isRead && (
                                <span className="inline-block w-2 h-2 rounded-full bg-red-500" />
                              )}
                              <span className="font-semibold text-gray-900">
                                {a.fullName || a.firstName}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            <p>{a.phone}</p>
                            <p className="text-xs text-gray-500">{a.email}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {a.service || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {a.subject || "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">
                            {fmtDate(a.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={a.status}
                              onChange={(e) =>
                                updateAppointmentStatus(a, e.target.value)
                              }
                              className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Contacted">Contacted</option>
                              <option value="Scheduled">Scheduled</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => {
                                markAppointmentRead(a);
                                setAppointmentModal({ data: a });
                              }}
                              className="text-[#004d5a] font-semibold hover:underline mr-3"
                            >
                              View
                            </button>
                            <button
                              onClick={() => deleteAppointment(a)}
                              className="text-red-600 font-semibold hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ===== ATTENDANCE ===== */}
          {tab === "attendance" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat
                  label="Present"
                  value={
                    attendanceRecords.filter(
                      (r) =>
                        r.status === "Present" && r.date === attendanceDate,
                    ).length
                  }
                  tone="text-green-700"
                />
                <Stat
                  label="Absent"
                  value={
                    attendanceRecords.filter(
                      (r) => r.status === "Absent" && r.date === attendanceDate,
                    ).length
                  }
                  tone="text-red-700"
                />
                <Stat
                  label="Late"
                  value={
                    attendanceRecords.filter(
                      (r) => r.status === "Late" && r.date === attendanceDate,
                    ).length
                  }
                  tone="text-amber-700"
                />
                <Stat
                  label="On Leave"
                  value={
                    attendanceRecords.filter(
                      (r) => r.status === "Leave" && r.date === attendanceDate,
                    ).length
                  }
                  tone="text-blue-700"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={async (e) => {
                      const newDate = e.target.value;
                      setAttendanceDate(newDate);
                      try {
                        const { items } = await api(
                          `/attendance/records?date=${newDate}`,
                        );
                        setAttendanceRecords(items || []);
                      } catch (err) {
                        handleErr(err);
                      }
                    }}
                    className={inputCls}
                  />
                </div>
                <button onClick={bulkMarkPresent} className={btnOutline}>
                  ✅ Mark All Present
                </button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3">Staff</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Designation</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Mark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {activeStaff.length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No active staff.
                        </td>
                      </tr>
                    ) : (
                      activeStaff.map((s) => {
                        const rec = attendanceRecords.find(
                          (r) =>
                            r.staffId === s._id && r.date === attendanceDate,
                        );
                        return (
                          <tr key={s._id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <Avatar
                                  name={s.name}
                                  photo={s.photo}
                                  size="w-9 h-9"
                                />
                                <span className="font-semibold text-gray-900">
                                  {s.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">
                                {staffTypeLabel(s)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {s.designation}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {s.department}
                            </td>
                            <td className="px-4 py-3">
                              {rec ? (
                                <Badge
                                  status={
                                    rec.status === "Present"
                                      ? "Active"
                                      : rec.status === "Absent"
                                        ? "Inactive"
                                        : rec.status
                                  }
                                />
                              ) : (
                                <span className="text-xs text-gray-400">
                                  Not marked
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              {["Present", "Absent", "Late", "Leave"].map(
                                (st) => (
                                  <button
                                    key={st}
                                    onClick={() => markAttendance(s, st)}
                                    className={`text-xs px-2 py-1 rounded mr-1 font-semibold ${rec?.status === st ? "bg-[#004d5a] text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-700"}`}
                                  >
                                    {st}
                                  </button>
                                ),
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ===== LEAVES ===== */}
          {tab === "leaves" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Total" value={leaves.length} />
                <Stat
                  label="Pending"
                  value={leaves.filter((l) => l.status === "Pending").length}
                  tone="text-amber-700"
                />
                <Stat
                  label="Approved"
                  value={leaves.filter((l) => l.status === "Approved").length}
                  tone="text-green-700"
                />
                <Stat
                  label="Rejected"
                  value={leaves.filter((l) => l.status === "Rejected").length}
                  tone="text-red-700"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex-1 max-w-xs">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Filter by Status
                  </label>
                  <select
                    value={leaveStatus}
                    onChange={(e) => setLeaveStatus(e.target.value)}
                    className={inputCls}
                  >
                    <option value="All">All</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <button
                  onClick={() => setLeaveModal({ data: null })}
                  className={btnPrimary}
                >
                  + New Leave Request
                </button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3">Staff</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">From → To</th>
                      <th className="px-4 py-3 text-center">Days</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(leaveStatus === "All"
                      ? leaves
                      : leaves.filter((l) => l.status === leaveStatus)
                    ).length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No leave requests.
                        </td>
                      </tr>
                    ) : (
                      (leaveStatus === "All"
                        ? leaves
                        : leaves.filter((l) => l.status === leaveStatus)
                      ).map((l) => (
                        <tr key={l._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-semibold text-gray-900">
                            {l.staffName}
                          </td>
                          <td className="px-4 py-3">{l.leaveType}</td>
                          <td className="px-4 py-3 text-xs">
                            {fmtDate(l.fromDate)} → {fmtDate(l.toDate)}
                          </td>
                          <td className="px-4 py-3 text-center">{l.days}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs px-2 py-0.5 rounded font-semibold ${l.status === "Approved" ? "bg-green-100 text-green-800" : l.status === "Rejected" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}
                            >
                              {l.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {l.status === "Pending" && (
                              <>
                                <button
                                  onClick={() =>
                                    updateLeaveStatus(l, "Approved")
                                  }
                                  className="text-green-600 font-semibold hover:underline mr-3"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() =>
                                    updateLeaveStatus(l, "Rejected")
                                  }
                                  className="text-red-600 font-semibold hover:underline mr-3"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => deleteLeave(l)}
                              className="text-gray-500 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ===== PERFORMANCE ===== */}
          {tab === "performance" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-sm text-gray-600">
                  {performance.length} review(s)
                </p>
                <button
                  onClick={() => setPerformanceModal({ data: null })}
                  className={btnPrimary}
                >
                  + New Review
                </button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3">Staff</th>
                      <th className="px-4 py-3">Period</th>
                      <th className="px-4 py-3 text-right">Score</th>
                      <th className="px-4 py-3">Rating</th>
                      <th className="px-4 py-3">Reviewed</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {performance.length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No performance reviews yet.
                        </td>
                      </tr>
                    ) : (
                      performance.map((p) => (
                        <tr key={p._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-semibold text-gray-900">
                            {p.staffName}
                          </td>
                          <td className="px-4 py-3">{p.period}</td>
                          <td className="px-4 py-3 text-right font-bold text-[#004d5a]">
                            {p.overall}%
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs px-2 py-0.5 rounded font-semibold ${p.rating === "Excellent" ? "bg-green-100 text-green-800" : p.rating === "Very Good" ? "bg-blue-100 text-blue-800" : p.rating === "Good" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}
                            >
                              {p.rating}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">
                            {fmtDate(p.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => setPerformanceModal({ data: p })}
                              className="text-[#004d5a] font-semibold hover:underline mr-3"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deletePerformance(p)}
                              className="text-red-600 font-semibold hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ===== RECRUITMENT ===== */}
          {tab === "recruitment" && (
            <div className="space-y-4">
              <div className="flex gap-2 border-b">
                <button
                  onClick={() => setRecruitmentTab("jobs")}
                  className={`px-4 py-2 text-sm font-semibold border-b-2 ${recruitmentTab === "jobs" ? "border-[#004d5a] text-[#004d5a]" : "border-transparent text-gray-500"}`}
                >
                  Job Posts ({jobs.length})
                </button>
                <button
                  onClick={() => setRecruitmentTab("applicants")}
                  className={`px-4 py-2 text-sm font-semibold border-b-2 ${recruitmentTab === "applicants" ? "border-[#004d5a] text-[#004d5a]" : "border-transparent text-gray-500"}`}
                >
                  Applicants ({applicants.length})
                </button>
              </div>

              {recruitmentTab === "jobs" && (
                <>
                  <div className="flex justify-end">
                    <button
                      onClick={() => setJobModal({ data: null })}
                      className={btnPrimary}
                    >
                      + Post Job
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {jobs.length === 0 ? (
                      <div className="col-span-full bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                        No jobs posted.
                      </div>
                    ) : (
                      jobs.map((j) => (
                        <div
                          key={j._id}
                          className="bg-white border border-gray-200 rounded-xl p-4"
                        >
                          <div className="flex justify-between items-start">
                            <h3 className="font-bold text-[#004d5a]">
                              {j.title}
                            </h3>
                            <span
                              className={`text-xs px-2 py-0.5 rounded font-semibold ${j.status === "Open" ? "bg-green-100 text-green-800" : j.status === "Closed" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}
                            >
                              {j.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            {j.department} • {j.type}
                          </p>
                          <p className="text-xs text-gray-500 mt-2">
                            📍 {j.location || "—"} | 💰 {j.salary || "—"}
                          </p>
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => setJobModal({ data: j })}
                              className="text-[#004d5a] text-xs font-semibold hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteJob(j)}
                              className="text-red-600 text-xs font-semibold hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {recruitmentTab === "applicants" && (
                <>
                  <div className="flex justify-end">
                    <button
                      onClick={() => setApplicantModal({ data: null })}
                      className={btnPrimary}
                    >
                      + Add Applicant
                    </button>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-600 text-left">
                        <tr>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Applied For</th>
                          <th className="px-4 py-3">Contact</th>
                          <th className="px-4 py-3">Stage</th>
                          <th className="px-4 py-3">Interview</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {applicants.length === 0 ? (
                          <tr>
                            <td
                              colSpan="6"
                              className="px-4 py-10 text-center text-gray-500"
                            >
                              No applicants yet.
                            </td>
                          </tr>
                        ) : (
                          applicants.map((a) => (
                            <tr key={a._id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-semibold text-gray-900">
                                {a.name}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {a.jobTitle}
                              </td>
                              <td className="px-4 py-3 text-xs">
                                <p>{a.email}</p>
                                <p className="text-gray-500">{a.phone}</p>
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                                  {a.stage}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-500">
                                {a.interviewDate
                                  ? fmtDate(a.interviewDate)
                                  : "—"}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  onClick={() => setApplicantModal({ data: a })}
                                  className="text-[#004d5a] font-semibold hover:underline mr-3"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => deleteApplicant(a)}
                                  className="text-red-600 font-semibold hover:underline"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
          {/* ===== TRAINING ===== */}
          {tab === "training" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-sm text-gray-600">
                  {trainings.length} training(s)
                </p>
                <button
                  onClick={() => setTrainingModal({ data: null })}
                  className={btnPrimary}
                >
                  + New Training
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {trainings.length === 0 ? (
                  <div className="col-span-full bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                    No trainings yet.
                  </div>
                ) : (
                  trainings.map((t) => (
                    <div
                      key={t._id}
                      className="bg-white border border-gray-200 rounded-xl p-4"
                    >
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-[#004d5a]">{t.title}</h3>
                        <span
                          className={`text-xs px-2 py-0.5 rounded font-semibold ${t.status === "Scheduled" ? "bg-blue-100 text-blue-800" : t.status === "Completed" ? "bg-green-100 text-green-800" : t.status === "Ongoing" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        👤 {t.trainer || "—"} | 📅{" "}
                        {t.date ? fmtDate(t.date) : "—"}
                      </p>
                      <p className="text-xs text-gray-500">
                        ⏱️ {t.duration || "—"} | 📍 {t.location || "—"}
                      </p>
                      <p className="text-xs text-[#006b7a] mt-2">
                        👥 {t.participants?.length || 0} participant(s)
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => setTrainingModal({ data: t })}
                          className="text-[#004d5a] text-xs font-semibold hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTraining(t)}
                          className="text-red-600 text-xs font-semibold hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {/* ===== DOCUMENTS ===== */}
          {tab === "documents" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-sm text-gray-600">
                  {documents.length} document(s)
                </p>
                <button
                  onClick={() => setDocumentModal({ data: null })}
                  className={btnPrimary}
                >
                  + Add Document
                </button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3">Staff</th>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Expiry</th>
                      <th className="px-4 py-3">File</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {documents.length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No documents yet.
                        </td>
                      </tr>
                    ) : (
                      documents.map((d) => (
                        <tr key={d._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-semibold text-gray-900">
                            {d.staffName}
                          </td>
                          <td className="px-4 py-3">{d.title}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">
                              {d.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">
                            {d.expiryDate ? fmtDate(d.expiryDate) : "—"}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {d.fileUrl ? (
                              <a
                                href={d.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#006b7a] hover:underline"
                              >
                                View
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => deleteDocument(d)}
                              className="text-red-600 font-semibold hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* ===== ANNOUNCEMENTS ===== */}
          {tab === "announcements" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-sm text-gray-600">
                  {announcements.length} announcement(s)
                </p>
                <button
                  onClick={() => setAnnouncementModal({ data: null })}
                  className={btnPrimary}
                >
                  + New Announcement
                </button>
              </div>
              <div className="space-y-2">
                {announcements.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                    No announcements yet.
                  </div>
                ) : (
                  [...announcements]
                    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
                    .map((a) => {
                      const priorityColor =
                        {
                          Low: "bg-gray-100 text-gray-700",
                          Normal: "bg-blue-100 text-blue-800",
                          High: "bg-amber-100 text-amber-800",
                          Urgent: "bg-red-100 text-red-800",
                        }[a.priority] || "bg-gray-100";
                      return (
                        <div
                          key={a._id}
                          className={`bg-white border rounded-xl p-4 ${a.pinned ? "border-[#004d5a] shadow-md" : "border-gray-200"}`}
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {a.pinned && (
                                  <span className="text-xs">📌</span>
                                )}
                                <h3 className="font-bold text-gray-900">
                                  {a.title}
                                </h3>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded font-semibold ${priorityColor}`}
                                >
                                  {a.priority}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
                                {a.message}
                              </p>
                              <p className="text-xs text-gray-400 mt-2">
                                {fmtDate(a.createdAt)} • by {a.author}
                              </p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <button
                                onClick={() =>
                                  setAnnouncementModal({ data: a })
                                }
                                className="text-[#004d5a] text-xs font-semibold hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteAnnouncement(a)}
                                className="text-red-600 text-xs font-semibold hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          )}
          {/* ===== NOTIFICATIONS ===== */}
          {tab === "notifications" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {notifications.length} notifications
              </p>
              {notifications.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                  No notifications yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {notifications.slice(0, 100).map((n) => (
                    <div
                      key={n._id}
                      className="bg-white border border-gray-200 rounded-xl p-4 flex gap-3"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#004d5a]/10 flex items-center justify-center text-[#004d5a] font-bold">
                        🔔
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900">{n.title}</p>
                        <p className="text-sm text-gray-600 mt-0.5">
                          {n.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {fmtDate(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* ===== FINANCE ===== */}
          {tab === "finance" && (
            <div className="space-y-4">
              {!finance ? (
                <div className="text-gray-500 text-sm">
                  Loading finance data...
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Stat
                      label="Student Income"
                      value={taka(finance.income?.total)}
                      tone="text-green-700"
                    />
                    <Stat
                      label="Payroll Expense"
                      value={taka(finance.expense?.total)}
                      tone="text-red-700"
                    />
                    <Stat
                      label="Net Profit"
                      value={taka(finance.profit)}
                      tone={
                        finance.profit >= 0 ? "text-green-700" : "text-red-700"
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Stat
                      label="Payroll Paid"
                      value={taka(finance.payrollPaid)}
                    />
                    <Stat
                      label="Student Due"
                      value={taka(finance.studentDue)}
                      tone="text-amber-700"
                    />
                  </div>
                  {attendance && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Stat
                        label="Today Present"
                        value={attendance.present}
                        tone="text-green-700"
                      />
                      <Stat
                        label="Today Absent"
                        value={attendance.absent}
                        tone="text-red-700"
                      />
                      <Stat label="Today Total" value={attendance.total} />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          {/* ===== STAFF ===== */}
          {tab === "staff" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Total Staff" value={staff.length} />
                <Stat
                  label="Active"
                  value={activeStaff.length}
                  tone="text-green-700"
                />
                <Stat
                  label="Full-time"
                  value={
                    staff.filter((s) => s.employmentType === "Full-time").length
                  }
                  tone="text-blue-700"
                />
                <Stat
                  label="Part-time"
                  value={
                    staff.filter((s) => s.employmentType === "Part-time").length
                  }
                  tone="text-amber-700"
                />
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Search
                  </label>
                  <input
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Name, Employee ID, phone, email, bank..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Department
                  </label>
                  <select
                    value={staffDeptFilter}
                    onChange={(e) => setStaffDeptFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="All">All Departments</option>
                    {staffDepartments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={staffEmpFilter}
                    onChange={(e) => setStaffEmpFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="All">All</option>
                    {EMPLOYMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Status
                  </label>
                  <select
                    value={staffStatusFilter}
                    onChange={(e) => setStaffStatusFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="All">All</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => loadAll(month)} className={btnOutline}>
                    🔄 Refresh
                  </button>
                  <button
                    onClick={() => setModal({ type: "staff-form", data: null })}
                    className={btnPrimary}
                  >
                    + Add Staff
                  </button>
                </div>
              </div>

              <p className="text-sm text-gray-600">
                Showing {filteredStaff.length} of {staff.length} staff
              </p>

              {staffMeta === null && (
                <div className="text-sm text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                  ⚠️ The server is running an old backend version, so this list
                  is not coming from MongoDB. Replace routes/manager.js on the
                  server and restart the backend.
                </div>
              )}
              {staffMeta && (
                <div
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    staffMeta.source === "mongodb" && !staffMeta.error
                      ? "text-gray-600 bg-gray-50 border-gray-200"
                      : "text-amber-800 bg-amber-50 border-amber-200"
                  }`}
                >
                  {staffMeta.source === "mongodb" ? (
                    <>
                      Data source: MongoDB → database{" "}
                      <b>{staffMeta.db || "?"}</b>, collection{" "}
                      <b>{staffMeta.collection}</b> ({staffMeta.count} records)
                    </>
                  ) : (
                    <>Data source: local JSON file (MongoDB not connected)</>
                  )}
                  {staffMeta.error && <> — error: {staffMeta.error}</>}
                  {(staffMeta.otherStaffCollections || []).some(
                    (c) => c.count > 0,
                  ) && (
                    <div className="mt-1 text-amber-800">
                      Other staff collections in this database:{" "}
                      {staffMeta.otherStaffCollections
                        .filter((c) => c.count > 0)
                        .map((c) => `${c.name} (${c.count})`)
                        .join(", ")}
                    </div>
                  )}
                </div>
              )}

              {filteredStaff.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                  {staff.length === 0
                    ? "No staff yet."
                    : "No staff match the selected filters."}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600 text-left whitespace-nowrap">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Employee ID</th>
                        <th className="px-4 py-3 font-semibold">Staff</th>
                        <th className="px-4 py-3 font-semibold">Designation</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Department</th>
                        <th className="px-4 py-3 font-semibold">
                          Phone Number
                        </th>
                        <th className="px-4 py-3 font-semibold">Email</th>
                        <th className="px-4 py-3 font-semibold">Join Date</th>
                        <th className="px-4 py-3 font-semibold">
                          Employment Type
                        </th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Remarks</th>
                        <th className="px-4 py-3 font-semibold">
                          Bank Account
                        </th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Salary
                        </th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredStaff.map((s) => (
                        <tr key={s._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-xs text-gray-700 whitespace-nowrap">
                            {s.employeeId || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar
                                name={s.name}
                                photo={s.photo}
                                size="w-9 h-9"
                              />
                              <p className="font-semibold text-gray-900 whitespace-nowrap">
                                {s.name}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {s.designation || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {staffTypeLabel(s)}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {s.department || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {s.phone || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {s.email || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {s.joinDate ? fmtDate(s.joinDate) : "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {s.employmentType || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Badge status={s.status} />
                          </td>
                          <td
                            className="px-4 py-3 text-gray-600 max-w-[200px] truncate"
                            title={s.remarks || ""}
                          >
                            {s.remarks || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {s.bank?.accountNumber ||
                            s.bank?.accountName ||
                            s.bank?.bankName ? (
                              <>
                                <p className="font-medium text-gray-800">
                                  {s.bank.accountNumber ||
                                    s.bank.accountName ||
                                    s.bank.bankName}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {[
                                    s.bank.accountNumber && s.bank.accountName,
                                    s.bank.accountNumber || s.bank.accountName
                                      ? s.bank.bankName
                                      : "",
                                    s.bank.branch,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </p>
                              </>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#004d5a] whitespace-nowrap">
                            {taka(salaryGross(s.salary))}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              onClick={() =>
                                setModal({ type: "staff-view", data: s })
                              }
                              className="text-gray-600 font-semibold hover:underline mr-3"
                            >
                              View
                            </button>
                            <button
                              onClick={() =>
                                setModal({ type: "staff-form", data: s })
                              }
                              className="text-[#004d5a] font-semibold hover:underline mr-3"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteStaff(s)}
                              className="text-red-600 font-semibold hover:underline"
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
          {/* ===== PAYROLL ===== */}
          {tab === "payroll" && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-3 items-end">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Month
                  </label>
                  <input
                    type="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <button
                  onClick={generatePayroll}
                  disabled={saving}
                  className={btnPrimary}
                >
                  {saving ? "Generating..." : "⚡ Generate Payroll"}
                </button>
                {monthPay.some((p) => p.status !== "paid") && (
                  <button
                    onClick={() =>
                      bulkPay(monthPay.filter((p) => p.status !== "paid"))
                    }
                    disabled={saving}
                    className={btnOutline}
                  >
                    💵 Pay All Due
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Stat label="Total" value={taka(monthTotal)} />
                <Stat
                  label="Paid"
                  value={taka(monthPaid)}
                  tone="text-green-700"
                />
                <Stat
                  label="Due"
                  value={taka(monthTotal - monthPaid)}
                  tone="text-amber-700"
                />
              </div>

              {activeStaff.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                  No active staff.
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600 text-left">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Staff</th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Gross
                        </th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Bonus
                        </th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Deductions
                        </th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Net
                        </th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {activeStaff.map((s) => {
                        const p = payroll[s._id];
                        const c = p ? payrollCalc(p) : null;
                        return (
                          <tr key={s._id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-gray-900">
                                {s.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {s.designation}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {p ? taka(c.gross) : "—"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {p ? taka(p.bonus) : "—"}
                            </td>
                            <td className="px-4 py-3 text-right text-red-600">
                              {p ? `-${taka(c.totalDeductions)}` : "—"}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-[#004d5a]">
                              {p ? taka(c.net) : "—"}
                            </td>
                            <td className="px-4 py-3">
                              {p ? (
                                <Badge status={p.status} />
                              ) : (
                                <span className="text-xs text-gray-400">
                                  Not generated
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {p ? (
                                <button
                                  onClick={() =>
                                    setModal({
                                      type: "slip",
                                      data: { slip: p, staffProfile: s },
                                    })
                                  }
                                  className="text-[#004d5a] font-semibold hover:underline"
                                >
                                  {p.status === "paid" ? "View" : "Edit / Pay"}
                                </button>
                              ) : (
                                <button
                                  onClick={generatePayroll}
                                  className="text-[#004d5a] font-semibold hover:underline"
                                >
                                  Generate
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {/* ===== HISTORY ===== */}
          {tab === "history" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {history.length} paid record(s)
              </p>
              {history.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                  No paid records yet.
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600 text-left">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Staff</th>
                        <th className="px-4 py-3 font-semibold">Month</th>
                        <th className="px-4 py-3 font-semibold">Paid On</th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Amount
                        </th>
                        <th className="px-4 py-3 font-semibold">Method</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {history.map((p) => {
                        const s = staff.find((x) => x._id === p.staffId);
                        return (
                          <tr key={p._id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-gray-900">
                                {s?.name || "Deleted"}
                              </p>
                              <p className="text-xs text-gray-500">
                                {s?.designation}
                              </p>
                            </td>
                            <td className="px-4 py-3">{monthLabel(p.month)}</td>
                            <td className="px-4 py-3">{fmtDate(p.paidAt)}</td>
                            <td className="px-4 py-3 text-right font-bold text-green-700">
                              {taka(payrollCalc(p).net)}
                            </td>
                            <td className="px-4 py-3">
                              {p.paymentMethod || "Cash"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {/* ===== REPORTS ===== */}
          {tab === "reports" && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600 text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Month</th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Records
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Total
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">Paid</th>
                    <th className="px-4 py-3 font-semibold text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reports.map((r) => (
                    <tr key={r.month}>
                      <td className="px-4 py-3 font-medium">
                        {monthLabel(r.month)}
                      </td>
                      <td className="px-4 py-3 text-right">{r.count}</td>
                      <td className="px-4 py-3 text-right">{taka(r.total)}</td>
                      <td className="px-4 py-3 text-right text-green-700 font-semibold">
                        {taka(r.paid)}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-700">
                        {taka(r.due)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab === "settings" && (
            <SettingsPanel
              settings={settings}
              onSave={saveSettings}
              saving={saving}
            />
          )}
          {tab === "chairman" && (
            <ProfileSection
              role="chairman"
              title="Chairman"
              person={profiles.chairman}
              onSave={saveProfile}
              onDelete={deleteProfile}
              saving={saving}
            />
          )}
          {tab === "employee-updates" && <EmployeeUpdates />} {/* ← এটা নতুন */}
        </main>
      </div>

      {/* ===== MODALS ===== */}
      <Modal
        open={modal?.type === "staff-view"}
        onClose={() => setModal(null)}
        title="Staff Details"
      >
        {modal?.type === "staff-view" && (
          <StaffDetails
            s={modal.data}
            onEdit={() => setModal({ type: "staff-form", data: modal.data })}
            onDelete={() => {
              setModal(null);
              deleteStaff(modal.data);
            }}
            onClose={() => setModal(null)}
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === "staff-form"}
        onClose={() => setModal(null)}
        title={modal?.data ? "Edit Staff" : "Add Staff"}
      >
        <StaffForm
          initial={modal?.data}
          onSave={saveStaff}
          onCancel={() => setModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={modal?.type === "slip"}
        onClose={() => setModal(null)}
        title="Salary Slip"
      >
        {modal?.type === "slip" && (
          <SalarySlip
            slip={modal.data.slip}
            staffProfile={modal.data.staffProfile}
            settings={settings}
            onSave={saveSlip}
            onClose={() => setModal(null)}
            saving={saving}
          />
        )}
      </Modal>

      <Modal
        open={!!batchModal}
        onClose={() => setBatchModal(null)}
        title={batchModal?.data ? "Edit Batch" : "Create Batch"}
      >
        <BatchFormModal
          initial={batchModal?.data}
          onSave={saveBatch}
          onCancel={() => setBatchModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!studentModal}
        onClose={() => setStudentModal(null)}
        title={studentModal?.data?._id ? "Edit Student" : "Add New Student"}
      >
        <StudentFormModal
          initial={studentModal?.data}
          onSave={saveStudent}
          onCancel={() => setStudentModal(null)}
          saving={saving}
          batches={batches}
        />
      </Modal>

      <Modal
        open={!!teacherModal}
        onClose={() => setTeacherModal(null)}
        title={teacherModal?.data?._id ? "Edit Teacher" : "Add New Teacher"}
      >
        <TeacherFormModal
          initial={teacherModal?.data}
          onSave={saveTeacher}
          onCancel={() => setTeacherModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!appointmentModal}
        onClose={() => setAppointmentModal(null)}
        title="Appointment Details"
      >
        {appointmentModal?.data && (
          <div className="space-y-4">
            <div className="bg-[#004d5a] text-white rounded-xl p-4">
              <h3 className="text-lg font-bold">
                {appointmentModal.data.fullName}
              </h3>
              <p className="text-sm opacity-90">
                {appointmentModal.data.service || "General Consultation"}
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ["Phone", appointmentModal.data.phone],
                ["Email", appointmentModal.data.email],
                ["Service", appointmentModal.data.service || "—"],
                ["Subject", appointmentModal.data.subject || "—"],
                ["Status", appointmentModal.data.status],
                ["Received", fmtDate(appointmentModal.data.createdAt)],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-gray-100 pb-2">
                  <dt className="text-xs text-gray-500">{k}</dt>
                  <dd className="font-medium text-gray-900 break-words">{v}</dd>
                </div>
              ))}
            </dl>

            {appointmentModal.data.message && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Message</p>
                <p className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-gray-700 whitespace-pre-wrap">
                  {appointmentModal.data.message}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <a
                href={`tel:${appointmentModal.data.phone}`}
                className={btnOutline}
              >
                📞 Call
              </a>
              <a
                href={`mailto:${appointmentModal.data.email}`}
                className={btnOutline}
              >
                ✉ Email
              </a>
              <a
                href={`https://wa.me/${appointmentModal.data.phone.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className={btnOutline}
              >
                💬 WhatsApp
              </a>
              <button
                onClick={() => setAppointmentModal(null)}
                className={btnPrimary}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!leaveModal}
        onClose={() => setLeaveModal(null)}
        title={leaveModal?.data ? "Edit Leave" : "New Leave Request"}
      >
        <LeaveFormModal
          initial={leaveModal?.data}
          staff={staff}
          onSave={saveLeave}
          onCancel={() => setLeaveModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!performanceModal}
        onClose={() => setPerformanceModal(null)}
        title={
          performanceModal?.data
            ? "Edit Performance Review"
            : "New Performance Review"
        }
      >
        <PerformanceFormModal
          initial={performanceModal?.data}
          staff={staff}
          onSave={savePerformance}
          onCancel={() => setPerformanceModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!jobModal}
        onClose={() => setJobModal(null)}
        title={jobModal?.data ? "Edit Job" : "Post New Job"}
      >
        <JobFormModal
          initial={jobModal?.data}
          onSave={saveJob}
          onCancel={() => setJobModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!applicantModal}
        onClose={() => setApplicantModal(null)}
        title={applicantModal?.data ? "Edit Applicant" : "Add Applicant"}
      >
        <ApplicantFormModal
          initial={applicantModal?.data}
          jobs={jobs}
          onSave={saveApplicant}
          onCancel={() => setApplicantModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!trainingModal}
        onClose={() => setTrainingModal(null)}
        title={trainingModal?.data ? "Edit Training" : "New Training"}
      >
        <TrainingFormModal
          initial={trainingModal?.data}
          staff={staff}
          onSave={saveTraining}
          onCancel={() => setTrainingModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!documentModal}
        onClose={() => setDocumentModal(null)}
        title="Add Document"
      >
        <DocumentFormModal
          staff={staff}
          onSave={saveDocument}
          onCancel={() => setDocumentModal(null)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={!!announcementModal}
        onClose={() => setAnnouncementModal(null)}
        title={
          announcementModal?.data ? "Edit Announcement" : "New Announcement"
        }
      >
        <AnnouncementFormModal
          initial={announcementModal?.data}
          onSave={saveAnnouncement}
          onCancel={() => setAnnouncementModal(null)}
          saving={saving}
        />
      </Modal>
    </div>
  );
};

export default ChairmanDashboard;

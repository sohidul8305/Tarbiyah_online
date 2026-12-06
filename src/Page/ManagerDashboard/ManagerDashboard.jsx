import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

const API = (import.meta.env.VITE_API_URL || "http://localhost:5010").replace(
  /\/+$/,
  "",
);
const TOKEN_KEY = "manager_token";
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
    { method: "POST", body: formData },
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
  if (!s) return "-";
  if (s.type === "other") return s.customType || "Other";
  return s.type.charAt(0).toUpperCase() + s.type.slice(1);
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
  { key: "overview", label: "Overview" },
  { key: "students", label: "Students" },
  { key: "teachers", label: "Teachers" },
  { key: "batches", label: "Batches & Courses" },
  { key: "appointments", label: "Appointments" }, // ✅ space removed
  { key: "finance", label: "Finance" },
  { key: "staff", label: "Staff Directory" },
  { key: "payroll", label: "Payroll" },
  { key: "history", label: "Payment History" },
  { key: "reports", label: "Reports" },
  { key: "settings", label: "Settings" },
  { key: "manager", label: "Manager Profile" },
  { key: "chairman", label: "Chairman Profile" },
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
  type: "teacher",
  customType: "",
  name: "",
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
  bank: { accountName: "", accountNumber: "", bankName: "", branch: "" },
  photo: "",
};

const StaffForm = ({ initial, onSave, onCancel, saving }) => {
  const [form, setForm] = useState(() => ({
    ...EMPTY_STAFF,
    ...(initial || {}),
    salary: { ...EMPTY_STAFF.salary, ...(initial?.salary || {}) },
    bank: { ...EMPTY_STAFF.bank, ...(initial?.bank || {}) },
    joinDate: initial?.joinDate ? String(initial.joinDate).slice(0, 10) : "",
    dob: initial?.dob ? String(initial.dob).slice(0, 10) : "",
  }));
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setSal = (k, v) =>
    setForm((f) => ({ ...f, salary: { ...f.salary, [k]: Number(v) || 0 } }));
  const setBank = (k, v) =>
    setForm((f) => ({ ...f, bank: { ...f.bank, [k]: v } }));

  const submit = (e) => {
    e.preventDefault();
    setErr("");
    if (!form.name.trim()) return setErr("Full name is required.");
    if (form.type === "other" && !form.customType.trim())
      return setErr("Please specify the custom staff type.");
    if (!form.designation.trim()) return setErr("Designation is required.");
    if (form.salary.basic <= 0)
      return setErr("Basic salary must be greater than 0.");
    onSave({
      ...form,
      name: form.name.trim(),
      customType: form.type === "other" ? form.customType.trim() : "",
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
            <select
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
              className={inputCls}
            >
              <option value="teacher">Teacher</option>
              <option value="employee">Employee</option>
              <option value="other">Other (specify)</option>
            </select>
            {form.type === "other" && (
              <input
                value={form.customType}
                onChange={(e) => set("customType", e.target.value)}
                placeholder="e.g. Volunteer, Intern"
                className={inputCls + " mt-2"}
              />
            )}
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
              {(DESIGNATIONS[form.type] || []).map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Department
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
          ].map(([k, l]) => (
            <div key={k}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {l}
              </label>
              <input
                value={form.bank[k]}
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
  notes: "",
};

const StudentFormModal = ({ initial, onSave, onCancel, saving }) => {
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
              Course *
            </label>
            <input
              value={form.course}
              onChange={(e) => set("course", e.target.value)}
              placeholder="e.g. Diploma in Islamic Studies"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Batch ID
            </label>
            <input
              value={form.batchId}
              onChange={(e) => set("batchId", e.target.value)}
              placeholder="optional"
              className={inputCls}
            />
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
// MAIN DASHBOARD
// ============================================================
const ManagerDashboard = () => {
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
  const [studentDept, setStudentDept] = useState("All");
  const [teacherDept, setTeacherDept] = useState("All");
  const [studentModal, setStudentModal] = useState(null);
  const [teacherModal, setTeacherModal] = useState(null);

  // ✅ Appointments states
  const [appointments, setAppointments] = useState([]);
  const [appointmentStatus, setAppointmentStatus] = useState("All");
  const [appointmentModal, setAppointmentModal] = useState(null);

  const flash = (m) => {
    setNotice(m);
    setTimeout(() => setNotice(""), 3000);
  };

  const handleErr = useCallback(
    (err) => {
      if (err.code === 401) {
        clearToken();
        navigate("/manager-login", { replace: true });
      } else setError(err.message);
    },
    [navigate],
  );

  const logout = useCallback(() => {
    clearToken();
    navigate("/manager-login", { replace: true });
  }, [navigate]);

  const loadAll = useCallback(
    async (m = month) => {
      setLoading(true);
      setError("");
      try {
        const [p, s, pay, hist, rep, st, stu, tea, bat, notif, fin, att, apt] =
          await Promise.all([
            api("/profile"),
            api("/staff"),
            api(`/payroll?month=${m}`),
            api("/history"),
            api(`/reports?year=${m.slice(0, 4)}`),
            api("/settings").catch(() => null),
            api("/students").catch(() => ({ items: [] })),
            api("/teachers").catch(() => ({ items: [] })),
            api("/batches").catch(() => ({ items: [] })),
            api("/notifications").catch(() => ({ items: [] })),
            api(`/finance/summary?month=${m}`).catch(() => null),
            api("/attendance/summary").catch(() => null),
            api("/appointments").catch(() => ({ items: [] })),
          ]);
        setProfiles(p);
        setStaff(s.items || []);
        setPayroll(pay.payroll || {});
        setHistory(hist.items || []);
        setReports(rep.months || []);
        if (st) setSettings(st);
        setStudents(stu.items || []);
        setTeachers(tea.items || []);
        setBatches(bat.items || []);
        setNotifications(notif.items || []);
        setFinance(fin);
        setAttendance(att);
        setAppointments(apt.items || []);
      } catch (err) {
        handleErr(err);
      } finally {
        setLoading(false);
      }
    },
    [month, handleErr],
  );

  useEffect(() => {
    if (!getToken()) {
      navigate("/manager-login", { replace: true });
      return;
    }
    loadAll(month);
  }, [navigate, month, loadAll]);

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

  // ===== STUDENT CRUD =====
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

  // ===== TEACHER CRUD =====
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

  // ===== APPOINTMENT =====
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

  const filteredAppointments =
    appointmentStatus === "All"
      ? appointments
      : appointments.filter((a) => a.status === appointmentStatus);

  const filteredStudents =
    studentDept === "All"
      ? students
      : students.filter(
          (s) =>
            String(s.department || "").toLowerCase() ===
            studentDept.toLowerCase(),
        );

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
          <p className="text-xs text-teal-200 mt-2">Manager Portal</p>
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                <div className="flex-1 max-w-xs">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Filter by Department
                  </label>
                  <select
                    value={studentDept}
                    onChange={(e) => setStudentDept(e.target.value)}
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
                  onClick={() => setStudentModal({ data: null })}
                  className={btnPrimary}
                >
                  + Add Student
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Course</th>
                      <th className="px-4 py-3 font-semibold">Department</th>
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
                          colSpan="8"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No students in this department.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => (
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
                      ))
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
              <p className="text-sm text-gray-600">{batches.length} batches</p>
              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600 text-left">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Batch</th>
                      <th className="px-4 py-3 font-semibold">Course</th>
                      <th className="px-4 py-3 font-semibold">Department</th>
                      <th className="px-4 py-3 font-semibold">Schedule</th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Students
                      </th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {batches.length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-10 text-center text-gray-500"
                        >
                          No batches yet.
                        </td>
                      </tr>
                    ) : (
                      batches.map((b) => (
                        <tr key={b._id || b.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-semibold text-gray-900">
                            {b.name}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {b.course}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {b.department}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">
                            {b.schedule || "—"}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#004d5a]">
                            {b.students || 0}
                          </td>
                          <td className="px-4 py-3">
                            <Badge status={b.status || "Active"} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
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
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  {staff.length} total staff
                </p>
                <button
                  onClick={() => setModal({ type: "staff-form", data: null })}
                  className={btnPrimary}
                >
                  + Add Staff
                </button>
              </div>
              {staff.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                  No staff yet.
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600 text-left">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Staff</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Department</th>
                        <th className="px-4 py-3 font-semibold text-right">
                          Gross
                        </th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {staff.map((s) => (
                        <tr key={s._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar
                                name={s.name}
                                photo={s.photo}
                                size="w-9 h-9"
                              />
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {s.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {s.designation}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {staffTypeLabel(s)}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {s.department}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#004d5a]">
                            {taka(salaryGross(s.salary))}
                          </td>
                          <td className="px-4 py-3">
                            <Badge status={s.status} />
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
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
          {tab === "manager" && (
            <ProfileSection
              role="manager"
              title="Manager"
              person={profiles.manager}
              onSave={saveProfile}
              onDelete={deleteProfile}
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
        </main>
      </div>

      {/* ===== MODALS ===== */}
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
        open={!!studentModal}
        onClose={() => setStudentModal(null)}
        title={studentModal?.data?._id ? "Edit Student" : "Add New Student"}
      >
        <StudentFormModal
          initial={studentModal?.data}
          onSave={saveStudent}
          onCancel={() => setStudentModal(null)}
          saving={saving}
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
    </div>
  );
};

export default ManagerDashboard;

// src/Page/Admin/Student_batch.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../Provider/AuthProvider";
import Swal from "sweetalert2";
import {
  FaUser,
  FaUsers,
  FaChalkboardTeacher,
  FaMoneyBillWave,
  FaSignOutAlt,
  FaClock,
  FaChartLine,
  FaDatabase,
  FaEdit,
  FaTrash,
  FaSearch,
  FaPlusCircle,
  FaArrowRight,
  FaVideo,
  FaLink,
  FaUsersCog as FaUsersCogIcon,
  FaCheckCircle,
  FaUserPlus,
  FaCalendarCheck,
  FaFilePdf,
  FaClipboardList,
  FaCalendarAlt,
  FaMoneyCheckAlt,
  FaUpload,
  FaCheck,
  FaTimes,
  FaGraduationCap,
  FaPhone,
  FaUserGraduate,
  FaInfoCircle,
  FaArrowLeft,
  FaHome,
  FaIdCard,
  FaWallet,
  FaVenusMars,
  FaAward,
  FaBuilding,
  FaLock,
} from "react-icons/fa";
import { MdDashboard, MdOutlineQuiz } from "react-icons/md";
import { FiMenu, FiX } from "react-icons/fi";

const API_URL = "https://api.tarbiyahonline.com";

// ✅ Department → Courses mapping
const COURSE_OPTIONS_BY_DEPT = {
  Elders: [
    "Qayidah Nuraniyah",
    "Najera",
    "Basic Tajweed",
    "Surah Baqarah Hifz",
  ],
  "Quran Studies": [
    "Qaida Nurani (Regular)",
    "Qaida Nurani (Overseas)",
    "Najera Quran (Regular)",
    "Hifzul Quran (Regular)",
    "Hifzul Revision (Regular)",
    "Najera + Hifz (Overseas)",
    "One-to-One (Regular)",
    "One-to-One (Overseas)",
  ],
  Alimiya: ["Alimiyah for Kids", "Alimiyah Program"],
  Diploma: ["Diploma in Islamic Studies", "Certificate"],
};

// ✅ Fallback (department না মিললে এইটা দেখাবে)
const DEFAULT_COURSE_OPTIONS = [
  "Qaida Nuraniyah",
  "Quran Nazera",
  "Bakarah Hifz",
  "Basic Tajweed (Level-1)",
];

// ✅ Helper — admin এর department অনুযায়ী courses
const getCourseOptions = (dept) => {
  if (!dept) return DEFAULT_COURSE_OPTIONS;

  const d = String(dept).toLowerCase().trim();

  // ✅ Exact match
  let key = Object.keys(COURSE_OPTIONS_BY_DEPT).find(
    (k) => k.toLowerCase().trim() === d,
  );

  // ✅ Partial match (e.g., "Alimiya Department" → "Alimiya")
  if (!key) {
    key = Object.keys(COURSE_OPTIONS_BY_DEPT).find(
      (k) =>
        d.includes(k.toLowerCase().trim()) ||
        k.toLowerCase().trim().includes(d),
    );
  }

  return key ? COURSE_OPTIONS_BY_DEPT[key] : DEFAULT_COURSE_OPTIONS;
};

const DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const readFileAsDataURL = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

/* ✅ Student ID generator */
const generateStudentId = (prefix = "TAR") => {
  const year = new Date().getFullYear().toString().slice(-2);
  const random = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}${year}${random}`;
};

/* ✅ Unique random password generator */
const generatePassword = () => {
  const prefixes = ["TAR", "STU", "MDR", "QUR", "NOOR"];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(100000 + Math.random() * 900000);
  const chars = "ABCDEFGHJKMNPQRS";
  const c1 = chars[Math.floor(Math.random() * chars.length)];
  const c2 = chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}${num}${c1}${c2}@`;
};

const uid = (prefix = "id") =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const todayStr = () => new Date().toISOString().slice(0, 10);

/* ============================================================
   ✅ MAIN — BATCH LIST PAGE
============================================================ */
const Student_batch = () => {
  const { user, logOut } = useAuth();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [activeSubMenu, setActiveSubMenu] = useState(null);

  // ✅ Current admin এর department
  const [adminDepartment, setAdminDepartment] = useState("");

  const [adminInfo, setAdminInfo] = useState({
    name: "",
    email: "",
    phone: "",
    designation: "",
    department: "",
    joinDate: "",
  });

  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterCourse, setFilterCourse] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    course: "",
    students: "",
    schedule: "",
    teacher: "",
    description: "",
    status: "Active",
  });

  const [lmsBatchId, setLmsBatchId] = useState(null);

  // ============================================================
  // ✅ Load admin info + department
  // ============================================================
  useEffect(() => {
    const savedAdmin = localStorage.getItem("adminInfo");
    const savedDept = localStorage.getItem("adminDepartment");

    if (savedAdmin) {
      try {
        const parsed = JSON.parse(savedAdmin);
        setAdminInfo(parsed);
        setAdminDepartment(parsed.department || savedDept || "");
      } catch (err) {
        console.error("adminInfo parse error:", err);
      }
    } else {
      const fallbackDept = savedDept || "Administration";
      setAdminInfo({
        name: user?.displayName || "Admin",
        email: user?.email || "admin@tarabiyah.com",
        phone: "01700000000",
        designation: "Administrator",
        department: fallbackDept,
        joinDate: "January 2024",
      });
      setAdminDepartment(fallbackDept);
    }
  }, [user]);

  // ============================================================
  // ✅ Fetch batches — department filtered
  // ============================================================
  const fetchBatches = async () => {
    try {
      setLoading(true);

      const url =
        adminDepartment && adminDepartment !== "All"
          ? `${API_URL}/api/batches/all?department=${encodeURIComponent(adminDepartment)}`
          : `${API_URL}/api/batches/all`;

      const res = await fetch(url);
      const data = await res.json();

      setBatches(data.success ? data.batches || [] : []);

      console.log(
        `✅ [${adminDepartment}] Loaded ${(data.batches || []).length} batches`,
      );
    } catch (error) {
      console.error(error);
      Swal.fire({
        icon: "error",
        title: "Failed to load batches",
        text: "Backend connection error!",
        timer: 2200,
        showConfirmButton: false,
      });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Re-fetch when department changes
  useEffect(() => {
    if (adminDepartment) {
      fetchBatches();
    }
    // eslint-disable-next-line
  }, [adminDepartment]);

  const handleLogout = async () => {
    try {
      await logOut();
      localStorage.removeItem("isAdminLoggedIn");
      localStorage.removeItem("adminInfo");
      localStorage.removeItem("adminEmail");
      localStorage.removeItem("adminDepartment");
      await Swal.fire({
        icon: "success",
        title: "Logged Out",
        timer: 1200,
        showConfirmButton: false,
      });
      navigate("/admin-login");
    } catch (err) {
      Swal.fire({ icon: "error", title: "Logout Failed" });
    }
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const toggleSubMenu = (menu) =>
    setActiveSubMenu(activeSubMenu === menu ? null : menu);

  const menuItems = [
    {
      id: "profile",
      path: "/admin-profile",
      icon: <FaUser className="text-xl" />,
      label: "Profile",
    },
    {
      id: "dashboard",
      path: "/admin-dashboard",
      icon: <MdDashboard className="text-xl" />,
      label: "Dashboard",
      subItems: [
        {
          id: "department",
          path: "/admin-dashboard/department",
          label: "Department",
        },
        {
          id: "new-admission",
          path: "/admin-dashboard/new-admission",
          label: "New Admission",
        },
        {
          id: "notification",
          path: "/admin-dashboard/notification",
          label: "Notification",
        },
      ],
    },
    {
      id: "student-management",
      path: "/admin-students",
      icon: <FaUsers className="text-xl" />,
      label: "Student Management",
      subItems: [
        {
          id: "batch-manual",
          path: "/admin-students/batch",
          label: "Batch Create and  Maintain",
        },
        {
          id: "student-profile",
          path: "/admin-students/profile",
          label: "Student Profile",
        },
      ],
    },
    {
      id: "teacher-management",
      path: "/admin-teachers",
      icon: <FaChalkboardTeacher className="text-xl" />,
      label: "Teacher Management",
      subItems: [
        {
          id: "teacher-assign",
          path: "/admin-teachers/assign",
          label: "Teacher Assign",
        },
        {
          id: "class-schedule",
          path: "/admin-teachers/schedule",
          label: "Class Schedule",
        },
        {
          id: "teacher-attendance",
          path: "/admin-teachers/attendance",
          label: "Teacher Attendance",
        },
      ],
    },
    {
      id: "finance",
      path: "/admin-finance",
      icon: <FaMoneyBillWave className="text-xl" />,
      label: "Finance",
      subItems: [
        {
          id: "admin-on-fee",
          path: "/admin-finance/admin-fee",
          label: "Admin on Fee",
        },
        {
          id: "monthly-fee",
          path: "/admin-finance/monthly-fee",
          label: "Monthly Fee",
        },
        { id: "invoice", path: "/admin-finance/invoice", label: "Invoice" },
        { id: "report", path: "/admin-finance/report", label: "Report" },
      ],
    },
    {
      id: "report-analytics",
      path: "/admin-reports",
      icon: <FaChartLine className="text-xl" />,
      label: "Report & Analytics",
      subItems: [
        {
          id: "admission-report",
          path: "/admin-reports/admission",
          label: "Admission Report",
        },
        {
          id: "attendance-report",
          path: "/admin-reports/attendance",
          label: "Attendance Report",
        },
        { id: "income", path: "/admin-reports/income", label: "Income" },
      ],
    },
    {
      id: "crm-management",
      path: "/admin-crm",
      icon: <FaDatabase className="text-xl" />,
      label: "CRM Management",
      subItems: [
        {
          id: "data-entry",
          path: "/admin-crm/data-entry",
          label: "Data Entry",
        },
      ],
    },
  ];

  // ============================================================
  // ✅ STRICT Department Filter — এটা ছাড়া backend ভুল data দিলে merge হবে
  // ============================================================

  // ✅ Department → course keywords (for old batches without department field)
  const DEPT_COURSE_KEYWORDS = {
    Elders: [
      "qaida",
      "nazera",
      "najera",
      "bakarah",
      "tajweed",
      "quran for elders",
      "basic tazweed",
    ],
    "Quran Studies": [
      "quran studies",
      "hifzul quran",
      "tarbiyah quran",
      "qaida nurani",
      "najera quran",
      "hifzul revision",
      "najera + hifz",
      "one-to-one",
    ],
    Alimiya: ["alimiya", "dawra", "tafsir", "fiqh", "hadith"],
    Diploma: ["diploma"],
  };

  // ✅ Check: batch টা আমার department এর কিনা
  const batchBelongsToMyDept = (batch) => {
    if (!adminDepartment || adminDepartment === "All") return true;

    const target = String(adminDepartment).toLowerCase().trim();
    const batchDept = String(batch.department || "")
      .toLowerCase()
      .trim();

    // ✅ ফ্লেক্সিবল ম্যাচিং (যেমন: "elders" এবং "elders department" দুটোই ম্যাচ করবে)
    if (
      batchDept &&
      (batchDept === target ||
        batchDept.includes(target) ||
        target.includes(batchDept))
    ) {
      return true;
    }

    // ✅ department আছে কিন্তু মেলেনি → অন্য department-এর batch
    // (যেমন Quran Studies-এর "Qaida Nurani" batch যেন Elders admin-এ না দেখায়)
    if (batchDept) return false;

    // যদি department ফিল্ড না থাকে, তবে course name দেখে ম্যাচ করবে
    const keywords = DEPT_COURSE_KEYWORDS[adminDepartment] || [];
    const courseStr = String(batch.course || "").toLowerCase();
    const nameStr = String(batch.name || "").toLowerCase();
    const combined = courseStr + " " + nameStr;

    return keywords.some((kw) => combined.includes(kw));
  };

  // ✅ Filtered batches — প্রথমে department filter, তারপর UI filters
  const filteredBatches = batches
    // 🔥 STEP 1: STRICT department filter (safety net)
    .filter((batch) => batchBelongsToMyDept(batch))
    // 🔥 STEP 2: UI filters (search, status, course)
    .filter((batch) => {
      const matchesSearch =
        (batch.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (batch.course || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (batch.teacher || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        filterStatus === "All" || batch.status === filterStatus;
      const matchesCourse =
        filterCourse === "All" || batch.course === filterCourse;
      return matchesSearch && matchesStatus && matchesCourse;
    });

  const uniqueCourses = [
    "All",
    ...new Set(batches.map((b) => b.course).filter(Boolean)),
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-700";
      case "Upcoming":
        return "bg-yellow-100 text-yellow-700";
      case "Completed":
        return "bg-blue-100 text-blue-700";
      case "Cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // ============================================================
  // ✅ Add Batch — with department
  // ============================================================
  const handleAddBatch = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.course) {
      Swal.fire({
        icon: "warning",
        title: "Batch Name & Course required!",
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/batches/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          course: formData.course,
          // ✅ department save হবে
          department: adminDepartment || "",
          students: Number(formData.students) || 0,
          schedule: formData.schedule || "",
          teacher: formData.teacher || "",
          description: formData.description || "",
          status: formData.status || "Active",
        }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchBatches();
        setShowAddModal(false);
        resetForm();
        Swal.fire({
          icon: "success",
          title: "Batch Created!",
          text: `Saved in ${adminDepartment} Department`,
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    }
  };

  // ✅ Edit Batch — department preserved
  const handleEditBatch = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(
        `${API_URL}/api/batches/update/${selectedBatch._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...formData,
            // ✅ department always preserved
            department: adminDepartment || selectedBatch.department || "",
          }),
        },
      );
      const data = await res.json();
      if (data.success) {
        await fetchBatches();
        await fetchBatch(true); // ⬅️ Add this line
        resetForm();
        Swal.fire({
          icon: "success",
          title: "Batch Updated!",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    }
  };

  const handleDeleteBatch = (id) => {
    Swal.fire({
      title: "Delete Batch?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        try {
          await fetch(`${API_URL}/api/batch-students/delete-by-batch/${id}`, {
            method: "DELETE",
          });

          const res = await fetch(`${API_URL}/api/batches/delete/${id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            await fetchBatches();
            Swal.fire("Deleted!", "Batch deleted.", "success");
          } else Swal.fire("Failed!", data.message, "error");
        } catch (err) {
          Swal.fire("Error!", err.message, "error");
        }
      }
    });
  };

  const openEditModal = (batch) => {
    setSelectedBatch(batch);
    setFormData({
      name: batch.name || "",
      course: batch.course || "",
      students: batch.students || "",
      schedule: batch.schedule || "",
      teacher: batch.teacher || "",
      description: batch.description || "",
      status: batch.status || "Active",
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      course: "",
      students: "",
      schedule: "",
      teacher: "",
      description: "",
      status: "Active",
    });
    setSelectedBatch(null);
  };

  /* ============ LMS VIEW ============ */
  if (lmsBatchId) {
    return (
      <ClassLMSView
        batchId={lmsBatchId}
        adminDepartment={adminDepartment}
        onBack={() => {
          setLmsBatchId(null);
          fetchBatches();
        }}
        adminInfo={adminInfo}
      />
    );
  }

  /* ============ BATCH LIST ============ */
  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b border-gray-200 p-3 flex justify-between items-center w-full absolute top-0 left-0 z-40">
          <h1 className="text-sm font-bold text-gray-800">Batch Maintain</h1>
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            {isSidebarOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>

        {/* Sidebar */}
        <aside
          className={`
            fixed md:relative z-50 w-72 md:w-64 bg-white border-r border-gray-200
            shadow-lg md:shadow-sm transition-all duration-300 ease-in-out h-full
            overflow-hidden flex-shrink-0
            ${isSidebarOpen ? "left-0" : "-left-72 md:left-0"}
          `}
        >
          <div className="p-4 bg-gradient-to-r from-[#004d4d] to-[#006666] text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold">
                  {adminInfo.name?.charAt(0) || "A"}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{adminInfo.name}</p>
                <p className="text-xs opacity-80 truncate">
                  {adminInfo.designation}
                </p>
                {adminDepartment && (
                  <p className="text-[10px] opacity-90 truncate mt-0.5 bg-white/20 px-1.5 py-0.5 rounded-full inline-block">
                    🏛️ {adminDepartment}
                  </p>
                )}
              </div>
            </div>
          </div>
          <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100vh-160px)]">
            {menuItems.map((item) => (
              <div key={item.id}>
                {item.subItems ? (
                  <>
                    <button
                      onClick={() => {
                        setActiveMenu(item.id);
                        toggleSubMenu(item.id);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg transition-all text-sm ${
                        activeMenu === item.id
                          ? "bg-teal-50 text-[#004d4d] font-bold shadow-sm"
                          : "text-gray-700 hover:bg-gray-50 hover:text-[#004d4d]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-gray-600">{item.icon}</span>
                        <span>{item.label}</span>
                      </div>
                      <span
                        className={`transition-transform ${activeSubMenu === item.id ? "rotate-180" : ""}`}
                      >
                        <FaArrowRight size={12} />
                      </span>
                    </button>
                    {activeSubMenu === item.id && (
                      <div className="ml-6 space-y-1 mt-1">
                        {item.subItems.map((sub) => (
                          <Link
                            key={sub.id}
                            to={sub.path}
                            onClick={() => setIsSidebarOpen(false)}
                            className="block w-full text-left px-3 py-1.5 rounded-lg text-xs text-gray-600 hover:bg-gray-50 hover:text-[#004d4d]"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    to={item.path}
                    onClick={() => {
                      setActiveMenu(item.id);
                      setIsSidebarOpen(false);
                    }}
                  >
                    <button
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm ${
                        activeMenu === item.id
                          ? "bg-teal-50 text-[#004d4d] font-bold shadow-sm"
                          : "text-gray-700 hover:bg-gray-50 hover:text-[#004d4d]"
                      }`}
                    >
                      <span className="text-gray-600">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  </Link>
                )}
              </div>
            ))}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 mt-4 border-t border-gray-200 pt-4"
            >
              <FaSignOutAlt className="text-xl" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </nav>
          <div className="p-4 text-xs text-gray-400 border-t border-gray-100">
            <p>Tarbiyah Online Madrasha</p>
          </div>
        </aside>

        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main */}
        <main className="flex-1 p-4 md:p-6 w-full overflow-y-auto pt-16 md:pt-6">
          {/* Top Bar */}
          <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-200 mb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <h1 className="text-base font-bold text-gray-800 flex items-center gap-2">
                <FaUsersCogIcon className="text-indigo-600" /> Batch Maintain
                {adminDepartment && (
                  <span className="bg-teal-100 text-teal-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {adminDepartment}
                  </span>
                )}
              </h1>
              <p className="text-xs text-gray-500">
                Create and manage batches for {adminDepartment} department
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 text-white text-[10px] px-3 py-1.5 rounded-lg font-bold"
            >
              Logout
            </button>
          </div>

          {/* ✅ Department banner */}
          {adminDepartment && (
            <div className="bg-gradient-to-r from-[#004d4d] to-[#006666] text-white p-3 rounded-xl shadow-sm mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] opacity-80">You are logged in as</p>
                <p className="text-sm font-bold">
                  {adminDepartment} Department Admin
                </p>
              </div>
              <span className="text-2xl">🏛️</span>
            </div>
          )}

          {/* Stats — filteredBatches ব্যবহার করুন */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-2 text-center">
              <p className="text-lg font-bold text-indigo-600">
                {filteredBatches.length} {/* ✅ */}
              </p>
              <p className="text-[10px] text-gray-500">Total Batches</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-2 text-center">
              <p className="text-lg font-bold text-green-600">
                {filteredBatches.filter((b) => b.status === "Active").length}{" "}
                {/* ✅ */}
              </p>
              <p className="text-[10px] text-gray-500">Active</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-2 text-center">
              <p className="text-lg font-bold text-yellow-600">
                {filteredBatches.filter((b) => b.status === "Upcoming").length}{" "}
                {/* ✅ */}
              </p>
              <p className="text-[10px] text-gray-500">Upcoming</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-2 text-center">
              <p className="text-lg font-bold text-blue-600">
                {filteredBatches.reduce(
                  (sum, b) => sum + (Number(b.students) || 0),
                  0,
                )}{" "}
                {/* ✅ */}
              </p>
              <p className="text-[10px] text-gray-500">Total Students</p>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-2 mb-3">
            <div className="flex flex-col md:flex-row gap-2">
              <div className="flex-1 relative">
                <FaSearch className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                <input
                  type="text"
                  placeholder="Search batches..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-7 pr-2 py-1 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-1.5 py-1 text-xs border border-gray-300 rounded-lg"
                >
                  <option value="All">Status</option>
                  <option value="Active">Active</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <select
                  value={filterCourse}
                  onChange={(e) => setFilterCourse(e.target.value)}
                  className="px-1.5 py-1 text-xs border border-gray-300 rounded-lg"
                >
                  {uniqueCourses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    resetForm();
                    setShowAddModal(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-1 rounded-lg font-semibold text-[10px] flex items-center gap-0.5"
                >
                  <FaPlusCircle size={12} /> Create Batch
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 text-center">
              <p className="text-xs text-gray-500">Loading batches...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredBatches.map((batch) => {
                const stuCount = Number(batch.students) || 0;
                return (
                  <div
                    key={batch._id}
                    className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all overflow-hidden"
                  >
                    <div
                      className={`h-1 ${
                        batch.status === "Active"
                          ? "bg-green-500"
                          : batch.status === "Upcoming"
                            ? "bg-yellow-500"
                            : batch.status === "Completed"
                              ? "bg-blue-500"
                              : "bg-red-500"
                      }`}
                    />
                    <div className="p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-800 text-xs mb-0.5">
                            {batch.name}
                          </h3>
                          <p className="text-[10px] text-gray-500">
                            {batch.course}
                          </p>
                          {batch.department && (
                            <p className="text-[9px] text-teal-600 font-semibold mt-0.5">
                              🏛️ {batch.department}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[8px] px-1.5 py-0.5 rounded-full ${getStatusColor(batch.status)}`}
                        >
                          {batch.status}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-0.5 text-[10px]">
                        <p className="text-gray-600 flex items-center gap-1">
                          <FaUsers className="text-gray-400" size={10} />{" "}
                          {stuCount} Students
                        </p>
                        <p className="text-gray-600 flex items-center gap-1">
                          <FaClock className="text-gray-400" size={10} />{" "}
                          {batch.schedule || "N/A"}
                        </p>
                        {(batch.classesList || []).length > 0 && (
                          <p className="text-purple-600 flex items-center gap-1">
                            <FaCalendarAlt size={10} />{" "}
                            {batch.classesList.length} Class(es)
                          </p>
                        )}
                        {(batch.materialsList || []).length > 0 && (
                          <p className="text-orange-600 flex items-center gap-1">
                            <FaGraduationCap size={10} />{" "}
                            {batch.materialsList.length} Exam/Quiz/PDF
                          </p>
                        )}
                        {(batch.videos || []).length > 0 && (
                          <p className="text-blue-600 flex items-center gap-1">
                            <FaVideo size={10} /> {batch.videos.length} Video(s)
                          </p>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[10px] text-gray-500 border-t border-gray-100 pt-1.5">
                        <span className="flex items-center gap-0.5">
                          <FaChalkboardTeacher size={10} />{" "}
                          {batch.teacher || "Not Assigned"}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1 pt-1.5 border-t border-gray-100">
                        <button
                          onClick={() => setLmsBatchId(batch._id)}
                          className="text-white bg-indigo-600 hover:bg-indigo-700 text-[10px] font-semibold flex-1 text-center py-1.5 rounded-lg flex items-center justify-center gap-1"
                        >
                          <FaGraduationCap size={11} /> Open LMS
                        </button>
                        <button
                          onClick={() => openEditModal(batch)}
                          className="text-green-600 hover:text-green-800 p-1 rounded hover:bg-green-50"
                        >
                          <FaEdit size={12} />
                        </button>
                        <button
                          onClick={() => handleDeleteBatch(batch._id)}
                          className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50"
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && filteredBatches.length === 0 && (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 text-center mt-3">
              <FaUsersCogIcon className="text-5xl text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 mb-0.5">
                No Batches Found
              </h3>
              <p className="text-xs text-gray-500">
                {batches.length === 0
                  ? `${adminDepartment} department এ এখনো কোনো batch নেই। নতুন batch তৈরি করুন।`
                  : "Filter adjust করুন অথবা নতুন batch তৈরি করুন।"}
              </p>
            </div>
          )}
        </main>
      </div>

      {showAddModal && (
        <BatchFormModal
          title="Create New Batch"
          icon={<FaPlusCircle className="text-indigo-600" />}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleAddBatch}
          onClose={() => setShowAddModal(false)}
          submitText="Create Batch"
          adminDepartment={adminDepartment}
        />
      )}
      {showEditModal && (
        <BatchFormModal
          title="Edit Batch"
          icon={<FaEdit className="text-green-600" />}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleEditBatch}
          onClose={() => setShowEditModal(false)}
          submitText="Update Batch"
          adminDepartment={adminDepartment}
        />
      )}
    </div>
  );
};

/* ============================================================
   ✅ BATCH FORM MODAL — department aware
============================================================ */
const BatchFormModal = ({
  title,
  icon,
  formData,
  setFormData,
  onSubmit,
  onClose,
  submitText,
  adminDepartment,
}) => {
  const [teachers, setTeachers] = React.useState(() => {
    if (Array.isArray(formData.teachers)) return formData.teachers;
    if (formData.teacher) {
      return String(formData.teacher)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    }
    return [];
  });
  const [teacherInput, setTeacherInput] = React.useState("");

  // ✅ Course options based on department
  const courseOptions = getCourseOptions(adminDepartment);

  const addTeacher = (value) => {
    const val = (value || "").trim();
    if (val && !teachers.includes(val)) {
      const updated = [...teachers, val];
      setTeachers(updated);
      setFormData({ ...formData, teacher: updated.join(", ") });
      setTeacherInput("");
    }
  };

  const removeTeacher = (idx) => {
    const updated = teachers.filter((_, i) => i !== idx);
    setTeachers(updated);
    setFormData({ ...formData, teacher: updated.join(", ") });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormData((prev) => ({
      ...prev,
      teacher: teachers.join(", "),
    }));
    setTimeout(() => onSubmit(e), 0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {icon} {title}
            {adminDepartment && (
              <span className="bg-teal-100 text-teal-700 text-xs font-bold px-2 py-0.5 rounded-full">
                {adminDepartment}
              </span>
            )}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <FiX size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Batch Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Batch Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="e.g., Batch 2026-A"
              />
            </div>

            {/* Course — department-based options */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Course *{" "}
                <span className="text-[10px] text-gray-400 font-normal">
                  ({adminDepartment})
                </span>
              </label>
              <select
                required
                value={formData.course}
                onChange={(e) =>
                  setFormData({ ...formData, course: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="">Select Course</option>
                {courseOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Students */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Students
              </label>
              <input
                type="number"
                value={formData.students}
                onChange={(e) =>
                  setFormData({ ...formData, students: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="0"
              />
            </div>

            {/* Schedule */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Schedule
              </label>
              <input
                type="text"
                value={formData.schedule}
                onChange={(e) =>
                  setFormData({ ...formData, schedule: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="e.g., Mon, Wed 09:00 AM"
              />
            </div>

            {/* Multiple Teachers */}
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                Teachers (একাধিক যোগ করা যাবে)
              </label>

              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={teacherInput}
                  placeholder="Teacher name লিখুন → Enter চাপুন বা + Add ক্লিক করুন"
                  onChange={(e) => setTeacherInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTeacher(teacherInput);
                    }
                  }}
                  className="flex-1 border border-gray-300 rounded-lg px-2.5 py-2 text-xs focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => addTeacher(teacherInput)}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <FaPlusCircle size={11} /> Add
                </button>
              </div>

              {teachers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 p-2 bg-purple-50 rounded-lg border border-purple-200">
                  {teachers.map((t, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 bg-white text-purple-800 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-purple-300"
                    >
                      <FaChalkboardTeacher
                        size={10}
                        className="text-purple-600"
                      />
                      {t}
                      <button
                        type="button"
                        onClick={() => removeTeacher(idx)}
                        className="text-purple-500 hover:text-red-600 font-bold text-base leading-none ml-0.5"
                        title="Remove"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {teachers.length === 0 && (
                <p className="text-[10px] text-gray-400 italic">
                  এখনো কোনো teacher যোগ করা হয়নি — উপরে লিখে Add করুন
                </p>
              )}
            </div>

            {/* Status */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="Active">Active</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows="2"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Optional description"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="submit"
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg font-semibold"
            >
              {submitText}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded-lg font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================
   ✅ CLASS LMS VIEW — same as before
   (adminDepartment prop added for API calls)
============================================================ */
const ClassLMSView = ({ batchId, onBack, adminInfo, adminDepartment }) => {
  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState("overview");
  const [lmsSidebarOpen, setLmsSidebarOpen] = useState(false);

  /* ✅ Students from new MongoDB collection */
  const [dbStudents, setDbStudents] = useState([]);
  const [loadingDbStudents, setLoadingDbStudents] = useState(false);

  const [dbClasses, setDbClasses] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);

  const [dbMaterials, setDbMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  /* ---------- Student ---------- */
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState(null);

  // ✅ Class date filter + search state (নতুন)
  const [classDateFilter, setClassDateFilter] = useState("All");
  const [classSearch, setClassSearch] = useState("");
  // ✅ Student search state
  const [studentSearch, setStudentSearch] = useState("");

  // ✅ Custom date range (নতুন)
  const [classFromDate, setClassFromDate] = useState("");
  const [classToDate, setClassToDate] = useState("");
  const [dbVideos, setDbVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [studentForm, setStudentForm] = useState({
    name: "",
    studentId: "",
    password: "",
    phone: "",
    country: "BD",
    course: "",
    paymentStatus: "Unpaid",
    scholarshipAmount: "",
    scholarshipNote: "",
    courseFee: "",
    monthlyFee: "",
    paidAmount: "",
    admissionDate: todayStr(),
    paymentMethod: "Cash",
    transactionId: "",
    notes: "",
    batchSchedule: "",
  });

  /* ---------- Class ---------- */
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [classForm, setClassForm] = useState({
    name: "",
    classNo: "",
    classDate: "",
    day: "Saturday",
    time: "",
    gender: "Male",
    teachers: [],
    meetingLink: "",
  });

  /* ---------- Attendance ---------- */
  const [attendanceClassId, setAttendanceClassId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(todayStr());
  const [attendanceDraft, setAttendanceDraft] = useState({});

  /* ---------- Payment ---------- */
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStudentId, setPaymentStudentId] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    month: new Date().toISOString().slice(0, 7),
    amount: "",
    method: "Cash",
    note: "",
  });

  /* ---------- Grades ---------- */
  const [dbGrades, setDbGrades] = useState([]);
  const [loadingGrades, setLoadingGrades] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [editingGradeId, setEditingGradeId] = useState(null);
  const [gradeForm, setGradeForm] = useState({
    studentId: "",
    studentName: "",
    studentRoll: "",
    grad: "",
    classTest: "",
    midTerm: "",
    finalExam: "",
    teacher: "",
    remarks: "",
  });

  /* ---------- Materials ---------- */
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [materialForm, setMaterialForm] = useState({
    type: "exam",
    title: "",
    url: "",
    date: todayStr(),
    classId: "",
    marks: "",
    totalMarks: "",
  });
  const [savingMaterial, setSavingMaterial] = useState(false);

  /* ---------- Video ---------- */
  const [newVideo, setNewVideo] = useState({ title: "", url: "" });
  const [savingVideo, setSavingVideo] = useState(false);

  /* ---------- Fetch batch ---------- */
  const fetchBatch = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const url =
        adminDepartment && adminDepartment !== "All"
          ? `${API_URL}/api/batches/all?department=${encodeURIComponent(adminDepartment)}`
          : `${API_URL}/api/batches/all`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        const found = (data.batches || []).find((b) => b._id === batchId);
        setBatch(found || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  /* ✅ Fetch students */
  const fetchDbStudents = async () => {
    try {
      setLoadingDbStudents(true);
      const res = await fetch(
        `${API_URL}/api/batch-students/all?batchId=${encodeURIComponent(batchId)}`,
      );
      const data = await res.json();
      console.log(`🔍 Fetching students for BatchID: ${batchId}`, data);
      setDbStudents(data.success ? data.students || [] : []);
    } catch (e) {
      console.error("❌ fetchDbStudents error:", e);
      setDbStudents([]);
    } finally {
      setLoadingDbStudents(false);
    }
  };

  /* ✅ Fetch classes */
  const fetchDbClasses = async () => {
    try {
      setLoadingClasses(true);
      const res = await fetch(
        `${API_URL}/api/batch-classes/all?batchId=${encodeURIComponent(batchId)}`,
      );
      const data = await res.json();
      setDbClasses(data.success ? data.classes || [] : []);
    } catch (e) {
      console.error("❌ fetchDbClasses error:", e);
      setDbClasses([]);
    } finally {
      setLoadingClasses(false);
    }
  };

  /* ✅ Fetch materials */
  const fetchDbMaterials = async () => {
    try {
      setLoadingMaterials(true);
      const res = await fetch(
        `${API_URL}/api/batch-materials/all?batchId=${encodeURIComponent(batchId)}`,
      );
      const data = await res.json();
      setDbMaterials(data.success ? data.materials || [] : []);
    } catch (e) {
      console.error("❌ fetchDbMaterials error:", e);
      setDbMaterials([]);
    } finally {
      setLoadingMaterials(false);
    }
  };

  /* ✅ Fetch videos */
  const fetchDbVideos = async () => {
    try {
      setLoadingVideos(true);
      const res = await fetch(
        `${API_URL}/api/batch-videos/all?batchId=${encodeURIComponent(batchId)}`,
      );
      const data = await res.json();
      setDbVideos(data.success ? data.videos || [] : []);
    } catch (e) {
      console.error("❌ fetchDbVideos error:", e);
      setDbVideos([]);
    } finally {
      setLoadingVideos(false);
    }
  };

  /* ✅ Fetch grades */
  const fetchDbGrades = async () => {
    try {
      setLoadingGrades(true);
      const res = await fetch(`${API_URL}/api/grades/batch/${batchId}`);
      const data = await res.json();
      if (data.success) setDbGrades(data.grades || []);
      else setDbGrades([]);
    } catch (e) {
      console.error("❌ fetchDbGrades error:", e);
      setDbGrades([]);
    } finally {
      setLoadingGrades(false);
    }
  };

  useEffect(() => {
    fetchBatch();
    fetchDbStudents();
    fetchDbClasses();
    fetchDbMaterials();
    fetchDbVideos();
    fetchDbGrades();
    // eslint-disable-next-line
  }, [batchId]);

  const saveBatchFields = async (payload, msg = "Saved!") => {
    try {
      const res = await fetch(`${API_URL}/api/batches/update/${batchId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        await fetchBatch();
        if (msg)
          Swal.fire({
            icon: "success",
            title: msg,
            timer: 1100,
            showConfirmButton: false,
          });
        return true;
      }
      Swal.fire({
        icon: "error",
        title: "Failed!",
        text: data.message || "Error",
      });
      return false;
    } catch (e) {
      Swal.fire({ icon: "error", title: "Server Error", text: e.message });
      return false;
    }
  };

  /* ---------- Derived ---------- */
  const students = dbStudents;
  const classesList = dbClasses;
  const materialsList = dbMaterials;
  const videos = dbVideos;

  // ✅ Class date filter helper (নতুন)
  // ✅ Class date filter helper — quick chips + custom range
  const classMatchesDateFilter = (cls) => {
    const dayNames = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 🔹 Custom Date Range (From → To)
    if (classDateFilter === "Custom") {
      if (!classFromDate && !classToDate) return true;

      // classDate থাকলে সেটা, না থাকলে day থেকে আজকের date ধরি
      let clsDate = null;
      if (cls.classDate) {
        const cd = new Date(cls.classDate);
        if (!isNaN(cd.getTime())) clsDate = cd;
      }
      if (!clsDate && cls.day) {
        // day match আজকের? না হলে skip
        if (cls.day.toLowerCase() !== dayNames[now.getDay()].toLowerCase()) {
          return false;
        }
        clsDate = todayMid;
      }
      if (!clsDate) return false;

      const clsDay = new Date(
        clsDate.getFullYear(),
        clsDate.getMonth(),
        clsDate.getDate(),
      );

      if (classFromDate) {
        const from = new Date(classFromDate);
        from.setHours(0, 0, 0, 0);
        if (clsDay < from) return false;
      }
      if (classToDate) {
        const to = new Date(classToDate);
        to.setHours(23, 59, 59, 999);
        if (clsDay > to) return false;
      }
      return true;
    }

    // 🔹 All — সব
    if (classDateFilter === "All") return true;

    // 🔹 Date থাকলে সেটা দিয়ে
    if (cls.classDate) {
      const cd = new Date(cls.classDate);
      if (!isNaN(cd.getTime())) {
        const cdDay = new Date(cd.getFullYear(), cd.getMonth(), cd.getDate());

        if (classDateFilter === "Today") {
          return cdDay.getTime() === todayMid.getTime();
        }
        if (classDateFilter === "Week") {
          const sow = new Date(todayMid);
          sow.setDate(todayMid.getDate() - ((todayMid.getDay() + 1) % 7));
          const eow = new Date(sow);
          eow.setDate(sow.getDate() + 6);
          eow.setHours(23, 59, 59, 999);
          return cdDay >= sow && cdDay <= eow;
        }
        if (classDateFilter === "Month") {
          return (
            cd.getMonth() === now.getMonth() &&
            cd.getFullYear() === now.getFullYear()
          );
        }
        if (classDateFilter === "Year") {
          return cd.getFullYear() === now.getFullYear();
        }
      }
    }

    // 🔹 Date নেই — Today fallback by day name
    if (classDateFilter === "Today" && cls.day) {
      return cls.day.toLowerCase() === dayNames[now.getDay()].toLowerCase();
    }

    return false;
  };
  // ✅ Combined filter — date + search
  const filteredClasses = classesList.filter((c) => {
    if (!classMatchesDateFilter(c)) return false;

    const term = classSearch.toLowerCase().trim();
    if (!term) return true;

    const teachersArr = Array.isArray(c.teachers)
      ? c.teachers
      : c.teacher
        ? [c.teacher]
        : [];

    return (
      String(c.name || "")
        .toLowerCase()
        .includes(term) ||
      String(c.day || "")
        .toLowerCase()
        .includes(term) ||
      String(c.classNo || "")
        .toLowerCase()
        .includes(term) ||
      teachersArr.some((t) => String(t).toLowerCase().includes(term))
    );
  });
  // ✅ Student search filter (ID / Name / Phone)
  const filteredStudents = students.filter((stu) => {
    // ✅ Class date filter helper (নতুন)
    const classMatchesDateFilter = (cls) => {
      if (classDateFilter === "All") return true;

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dayNames = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ];

      // 🔹 classDate থাকলে সেটা দিয়ে filter
      if (cls.classDate) {
        const clsDate = new Date(cls.classDate);
        if (!isNaN(clsDate.getTime())) {
          const clsDay = new Date(
            clsDate.getFullYear(),
            clsDate.getMonth(),
            clsDate.getDate(),
          );

          if (classDateFilter === "Today") {
            return clsDay.getTime() === today.getTime();
          }
          if (classDateFilter === "Week") {
            // সপ্তাহ শুরু = শনিবার (বাংলাদেশ)
            const startOfWeek = new Date(today);
            const daysBack = (today.getDay() + 1) % 7;
            startOfWeek.setDate(today.getDate() - daysBack);
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 6);
            endOfWeek.setHours(23, 59, 59, 999);
            return clsDay >= startOfWeek && clsDay <= endOfWeek;
          }
          if (classDateFilter === "Month") {
            return (
              clsDate.getMonth() === now.getMonth() &&
              clsDate.getFullYear() === now.getFullYear()
            );
          }
          if (classDateFilter === "Year") {
            return clsDate.getFullYear() === now.getFullYear();
          }
        }
      }

      // 🔹 classDate না থাকলে — `day` দিয়ে Today fallback
      if (classDateFilter === "Today" && cls.day) {
        return cls.day.toLowerCase() === dayNames[now.getDay()].toLowerCase();
      }

      return false;
    };

    // ✅ Combined filter — date + search
    const filteredClasses = classesList.filter((c) => {
      if (!classMatchesDateFilter(c)) return false;

      const term = classSearch.toLowerCase().trim();
      if (!term) return true;

      const teachersArr = Array.isArray(c.teachers)
        ? c.teachers
        : c.teacher
          ? [c.teacher]
          : [];

      return (
        String(c.name || "")
          .toLowerCase()
          .includes(term) ||
        String(c.day || "")
          .toLowerCase()
          .includes(term) ||
        String(c.classNo || "")
          .toLowerCase()
          .includes(term) ||
        teachersArr.some((t) => String(t).toLowerCase().includes(term))
      );
    });

    const term = studentSearch.toLowerCase().trim();
    if (!term) return true;
    return (
      String(stu.name || "")
        .toLowerCase()
        .includes(term) ||
      String(stu.studentId || "")
        .toLowerCase()
        .includes(term) ||
      String(stu.phone || "")
        .toLowerCase()
        .includes(term)
    );
  });
  const calcPaid = (s) => {
    const fromMonths = (s.paidMonths || []).reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0,
    );
    if (fromMonths > 0) return fromMonths;
    return Number(s.paidAmount) || 0;
  };

  const calcDue = (s) => {
    if (
      s.dueAmount !== undefined &&
      s.dueAmount !== null &&
      s.dueAmount !== ""
    ) {
      const d = Number(s.dueAmount);
      if (!Number.isNaN(d)) return Math.max(d, 0);
    }
    const fee = Number(s.courseFee || s.monthlyFee || 0);
    const scholarship = Number(s.scholarshipAmount || 0);
    const paid = calcPaid(s);
    return Math.max(fee - scholarship - paid, 0);
  };

  const totalCollected = students.reduce((sum, s) => sum + calcPaid(s), 0);
  const totalDue = students.reduce((sum, s) => sum + calcDue(s), 0);

  /* ---------- ✅ Class Time (admission form-এ যে time বেছে নিয়েছে) ---------- */
  const normTxt = (x) =>
    String(x || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  // ১ course: "6:00 AM - 8:00 AM"
  // ২ course: "Qaida Nurani (Regular): 6:00 AM - 8:00 AM | Hifzul Quran (Regular): 9:00 PM - 11:00 PM"
  // → এই batch-এর course-এর time-টাই নেওয়া হবে
  const getStudentSlot = (stu) => {
    const raw = String(stu?.batchSchedule || "").trim();
    if (!raw) return "";
    const isMulti = raw.includes(": ") && !/^\d/.test(raw);
    if (!isMulti) return raw;
    const parts = raw.split(" | ");
    for (const part of parts) {
      const idx = part.indexOf(": ");
      if (idx === -1) continue;
      if (normTxt(part.slice(0, idx)) === normTxt(batch?.course)) {
        return part.slice(idx + 2).trim();
      }
    }
    return raw;
  };

  // batch schedule: "Regular Batch • Tue – Fri | slot1 / slot2 / ..."
  const batchSlots = (() => {
    const sch = String(batch?.schedule || "");
    const i = sch.indexOf(" | ");
    if (i === -1) return [];
    return sch
      .slice(i + 3)
      .split(" / ")
      .map((t) => t.trim())
      .filter(Boolean);
  })();

  const slotSummary = (() => {
    const counts = {};
    let noSlot = 0;
    students.forEach((stu) => {
      const slot = getStudentSlot(stu);
      if (slot) counts[slot] = (counts[slot] || 0) + 1;
      else noSlot++;
    });
    const list = batchSlots.map((slot) => ({ slot, count: counts[slot] || 0 }));
    Object.keys(counts).forEach((slot) => {
      if (!batchSlots.includes(slot)) list.push({ slot, count: counts[slot] });
    });
    if (noSlot > 0 && list.length > 0)
      list.push({ slot: "Time দেওয়া নেই", count: noSlot, empty: true });
    return list;
  })();

  /* ---------- Attendance draft ---------- */
  useEffect(() => {
    if (section !== "attendance" || !batch || !attendanceClassId) return;
    const cls = classesList.find((c) => c._id === attendanceClassId);
    if (!cls) return;
    const existing = (cls.attendance || []).find(
      (a) => a.date === attendanceDate,
    );
    const draft = {};
    students.forEach((s) => {
      draft[s._id] = existing?.records?.[s._id] || "present";
    });
    setAttendanceDraft(draft);
    // eslint-disable-next-line
  }, [section, attendanceDate, attendanceClassId, batch, dbStudents]);

  /* ============================================================
     STUDENT handlers
  ============================================================ */
  const openAddStudent = () => {
    setEditingStudentId(null);
    setStudentForm({
      name: "",
      studentId: generateStudentId(),
      password: generatePassword(),
      phone: "",
      country: "BD",
      course: batch?.course || "",
      paymentStatus: "Unpaid",
      scholarshipAmount: "",
      scholarshipNote: "",
      courseFee: "",
      monthlyFee: "",
      paidAmount: "",
      admissionDate: todayStr(),
      paymentMethod: "Cash",
      transactionId: "",
      notes: "",
      batchSchedule: "",
    });
    setShowStudentModal(true);
  };

  const openEditStudent = (s) => {
    setEditingStudentId(s._id);
    setStudentForm({
      name: s.name || "",
      studentId: s.studentId || "",
      password: s.password || "",
      phone: s.phone || "",
      country: s.country || "BD",
      course: s.course || batch?.course || "",
      paymentStatus: s.paymentStatus || "Unpaid",
      scholarshipAmount: s.scholarshipAmount || "",
      scholarshipNote: s.scholarshipNote || "",
      courseFee: s.courseFee || "",
      monthlyFee: s.monthlyFee || "",
      paidAmount: s.paidAmount || "",
      admissionDate: s.admissionDate
        ? String(s.admissionDate).slice(0, 10)
        : todayStr(),
      paymentMethod: s.paymentMethod || "Cash",
      transactionId: s.transactionId || "",
      notes: s.notes || "",
      batchSchedule: getStudentSlot(s),
    });
    setShowStudentModal(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();

    if (!studentForm.name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Student Name required!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }
    if (!studentForm.studentId.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Student ID required!",
        text: "🎲 Auto button দিয়ে generate করুন।",
        timer: 1800,
        showConfirmButton: false,
      });
      return;
    }
    if (
      !studentForm.password.trim() ||
      studentForm.password.trim().length < 6
    ) {
      Swal.fire({
        icon: "warning",
        title: "Password আবশ্যক!",
        text: "কমপক্ষে ৬ অক্ষরের password দিন বা 🎲 Auto চাপুন।",
        timer: 2000,
        showConfirmButton: false,
      });
      return;
    }

    try {
      const payload = {
        name: studentForm.name.trim(),
        studentId: studentForm.studentId.trim(),
        password: studentForm.password.trim(),
        phone: studentForm.phone,
        country: studentForm.country,
        course: studentForm.course || batch?.course || "",
        department: adminDepartment || "", // ✅ Department added
        paymentStatus: studentForm.paymentStatus,
        scholarshipAmount: studentForm.scholarshipAmount,
        scholarshipNote: studentForm.scholarshipNote,
        courseFee: studentForm.courseFee,
        monthlyFee: studentForm.monthlyFee || studentForm.courseFee,
        paidAmount: studentForm.paidAmount,
        admissionDate: studentForm.admissionDate,
        paymentMethod: studentForm.paymentMethod,
        transactionId: studentForm.transactionId,
        notes: studentForm.notes,
        batchSchedule: (studentForm.batchSchedule || "").trim(),
      };

      let res, data;

      if (editingStudentId) {
        res = await fetch(
          `${API_URL}/api/batch-students/update/${editingStudentId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        data = await res.json();

        if (data.success) {
          await fetchDbStudents();
          setShowStudentModal(false);

          await Swal.fire({
            icon: "success",
            title: "✅ Student Updated!",
            html: `
            <div style="text-align: left; font-size: 13px;">
              <p><strong>Name:</strong> ${payload.name}</p>
              <p><strong>Batch:</strong> ${batch?.name || ""}</p>
              <hr style="margin: 10px 0;">
              <div style="background:#f0fdf4; padding:12px; border-radius:8px; border:2px solid #86efac;">
                <p style="font-weight:bold; color:#004d4d; margin-bottom:6px;">🔑 Login Credentials</p>
                <p><strong>Student ID:</strong>
                  <span style="color:#004d4d; font-family:monospace; font-size:16px;">${payload.studentId}</span>
                </p>
                <p><strong>Password:</strong>
                  <span style="color:#004d4d; font-family:monospace;">${payload.password}</span>
                </p>
              </div>
            </div>
          `,
            confirmButtonColor: "#004d4d",
            confirmButtonText: "OK",
          });
        } else {
          Swal.fire({ icon: "error", title: "Failed!", text: data.message });
        }
      } else {
        // ✅ CREATE new student
        res = await fetch(`${API_URL}/api/batch-students/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ batchId: batchId, ...payload }),
        });
        data = await res.json();

        if (data.success) {
          // ✅ Class Time নিশ্চিত করা — backend create-এ না রাখলে update দিয়ে সেভ
          const newId = data.student?._id;
          if (payload.batchSchedule && newId && !data.student?.batchSchedule) {
            try {
              await fetch(`${API_URL}/api/batch-students/update/${newId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ batchSchedule: payload.batchSchedule }),
              });
            } catch (timeErr) {
              console.warn("⚠️ Class Time save failed:", timeErr);
            }
          }

          // ✅ Step 1: Refetch students list (source of truth)
          await fetchDbStudents();

          // ✅ Step 2: Refresh batch info silently (count already synced by backend)
          await fetchBatch(true);

          // ✅ Step 3: Close modal
          setShowStudentModal(false);

          await Swal.fire({
            icon: "success",
            title: "✅ Student Added!",
            html: `
            <div style="text-align: left; font-size: 13px;">
              <p><strong>Name:</strong> ${payload.name}</p>
              <p><strong>Batch:</strong> ${batch?.name || ""}</p>
              <p><strong>Class Time:</strong> ${payload.batchSchedule || "দেওয়া হয়নি"}</p>
              <p><strong>Due:</strong> ৳${data.student?.dueAmount ?? 0}</p>
              <p><strong>Batch Total:</strong> ${data.batchStudentCount ?? "?"} students</p>
              <hr style="margin: 10px 0;">
              <div style="background:#f0fdf4; padding:12px; border-radius:8px; border:2px solid #86efac;">
                <p style="font-weight:bold; color:#004d4d; margin-bottom:6px;">🔑 Student Login Credentials</p>
                <p><strong>Student ID:</strong>
                  <span style="color:#004d4d; font-family:monospace; font-size:16px; letter-spacing:1px;">${payload.studentId}</span>
                </p>
                <p><strong>Password:</strong>
                  <span style="color:#004d4d; font-family:monospace;">${payload.password}</span>
                </p>
              </div>
            </div>
          `,
            confirmButtonColor: "#004d4d",
            confirmButtonText: "OK",
          });
        } else {
          Swal.fire({
            icon: "error",
            title: "Failed!",
            text: data.message || "Student could not be added.",
          });
        }
      }
    } catch (err) {
      console.error("❌ Save error:", err);
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    }
  };

  const handleDeleteStudent = (id) => {
    Swal.fire({
      title: "Delete Student?",
      text: "This will remove the student from database permanently!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        try {
          const res = await fetch(
            `${API_URL}/api/batch-students/delete/${id}`,
            { method: "DELETE" },
          );
          const data = await res.json();

          if (data.success) {
            // ✅ Refetch students + silently refresh batch
            await fetchDbStudents();
            await fetchBatch(true);

            Swal.fire({
              icon: "success",
              title: "Deleted!",
              timer: 1200,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({
              icon: "error",
              title: "Failed!",
              text: data.message,
            });
          }
        } catch (err) {
          Swal.fire({ icon: "error", title: "Error", text: err.message });
        }
      }
    });
  };

  /* ============================================================
     CLASS handlers
  ============================================================ */
  const openAddClass = () => {
    setEditingClassId(null);
    setClassForm({
      name: "",
      classNo: "",
      classDate: "",
      day: "Saturday",
      time: "",
      gender: "Male",
      teachers: [],
      meetingLink: "",
    });
    setShowClassModal(true);
  };
  const openEditClass = (c) => {
    setEditingClassId(c._id);
    setClassForm({
      name: c.name || "",
      classNo: c.classNo || "",
      classDate: c.classDate || "",
      day: c.day || "Saturday",
      time: c.time || "",
      gender: c.gender || "Male",
      teachers:
        Array.isArray(c.teachers) && c.teachers.length > 0
          ? c.teachers
          : c.teacher
            ? [c.teacher]
            : [],
      meetingLink: c.meetingLink || "",
    });
    setShowClassModal(true);
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    if (!classForm.name.trim() || !classForm.time.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Class Name & Time required!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }

    try {
      let res, data;

      if (editingClassId) {
        res = await fetch(
          `${API_URL}/api/batch-classes/update/${editingClassId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(classForm),
          },
        );
        data = await res.json();
        if (data.success) {
          await fetchDbClasses();
          setShowClassModal(false);
          Swal.fire({
            icon: "success",
            title: "Class Updated!",
            timer: 1200,
            showConfirmButton: false,
          });
        } else {
          Swal.fire({ icon: "error", title: "Failed!", text: data.message });
        }
      } else {
        res = await fetch(`${API_URL}/api/batch-classes/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            batchId: batchId,
            ...classForm,
          }),
        });
        data = await res.json();
        if (data.success) {
          await fetchDbClasses();
          setShowClassModal(false);
          Swal.fire({
            icon: "success",
            title: "Class Added!",
            timer: 1200,
            showConfirmButton: false,
          });
        } else {
          Swal.fire({ icon: "error", title: "Failed!", text: data.message });
        }
      }
    } catch (err) {
      console.error("❌ Save class error:", err);
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    }
  };
  const handleDeleteClass = (id) => {
    Swal.fire({
      title: "Delete Class?",
      text: "Attendance & all records under this class will be removed!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        try {
          const res = await fetch(`${API_URL}/api/batch-classes/delete/${id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            await fetchDbClasses();
            if (attendanceClassId === id) setAttendanceClassId("");
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              timer: 1100,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({ icon: "error", title: "Failed!", text: data.message });
          }
        } catch (err) {
          Swal.fire({ icon: "error", title: "Error", text: err.message });
        }
      }
    });
  };

  /* ============================================================
     ATTENDANCE handlers
  ============================================================ */
  const handleSaveAttendance = async () => {
    if (!attendanceClassId) {
      Swal.fire({
        icon: "warning",
        title: "Select a class first!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }
    if (students.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No students in batch!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }

    try {
      const res = await fetch(
        `${API_URL}/api/batch-classes/attendance/${attendanceClassId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: attendanceDate,
            records: attendanceDraft,
          }),
        },
      );
      const data = await res.json();
      if (data.success) {
        await fetchDbClasses();
        Swal.fire({
          icon: "success",
          title: "Attendance Saved!",
          timer: 1200,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    }
  };

  /* ============================================================
     PAYMENT handlers
  ============================================================ */
  const openPaymentModal = (s) => {
    setPaymentStudentId(s._id);
    setPaymentForm({
      month: new Date().toISOString().slice(0, 7),
      amount: s.monthlyFee || "",
      method: "Cash",
      note: "",
    });
    setShowPaymentModal(true);
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      Swal.fire({
        icon: "warning",
        title: "Enter amount!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }

    const stu = students.find((s) => s._id === paymentStudentId);
    if (!stu) return;

    const updatedPaid = [
      ...(stu.paidMonths || []),
      {
        _id: uid("pay"),
        month: paymentForm.month,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        note: paymentForm.note.trim(),
        paidAt: new Date().toISOString(),
      },
    ];

    try {
      const res = await fetch(
        `${API_URL}/api/batch-students/update/${paymentStudentId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paidMonths: updatedPaid }),
        },
      );
      const data = await res.json();
      if (data.success) {
        await fetchDbStudents();
        setShowPaymentModal(false);
        Swal.fire({
          icon: "success",
          title: "Payment Recorded!",
          timer: 1200,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Error", text: err.message });
    }
  };

  const handleDeletePayment = (studentId, paymentId) => {
    Swal.fire({
      title: "Delete Payment?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        const stu = students.find((s) => s._id === studentId);
        if (!stu) return;
        const updatedPaid = (stu.paidMonths || []).filter(
          (p) => p._id !== paymentId,
        );
        try {
          const res = await fetch(
            `${API_URL}/api/batch-students/update/${studentId}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ paidMonths: updatedPaid }),
            },
          );
          const data = await res.json();
          if (data.success) {
            await fetchDbStudents();
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              timer: 1100,
              showConfirmButton: false,
            });
          }
        } catch (err) {
          Swal.fire({ icon: "error", title: "Error", text: err.message });
        }
      }
    });
  };

  /* ============================================================
     MATERIAL handlers
  ============================================================ */
  const handleMaterialFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      Swal.fire({
        icon: "warning",
        title: "File too large!",
        text: "Max 2MB. বড় ফাইল হলে URL ব্যবহার করুন।",
      });
      return;
    }
    try {
      const dataUrl = await readFileAsDataURL(file);
      setMaterialForm((p) => ({
        ...p,
        url: dataUrl,
        title: p.title || file.name,
      }));
    } catch (err) {
      Swal.fire("Error!", err.message, "error");
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!materialForm.title.trim() || !materialForm.url.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Title & URL/File required!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }

    setSavingMaterial(true);

    try {
      const res = await fetch(`${API_URL}/api/batch-materials/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batchId,
          type: materialForm.type,
          title: materialForm.title.trim(),
          url: materialForm.url.trim(),
          date: materialForm.date || todayStr(),
          classId: materialForm.classId || null,
          marks: materialForm.marks === "" ? null : Number(materialForm.marks),
          totalMarks:
            materialForm.totalMarks === ""
              ? null
              : Number(materialForm.totalMarks),
        }),
      });

      const data = await res.json();

      if (data.success) {
        await fetchDbMaterials();
        setMaterialForm({
          type: "exam",
          title: "",
          url: "",
          date: todayStr(),
          classId: "",
          marks: "",
          totalMarks: "",
        });
        setShowMaterialModal(false);
        Swal.fire({
          icon: "success",
          title: "Uploaded!",
          timer: 1200,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      console.error("❌ Save material error:", err);
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleDeleteMaterial = (id) => {
    Swal.fire({
      title: "Delete?",
      text: "This material will be permanently removed!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        try {
          const res = await fetch(
            `${API_URL}/api/batch-materials/delete/${id}`,
            { method: "DELETE" },
          );
          const data = await res.json();
          if (data.success) {
            await fetchDbMaterials();
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              timer: 1100,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({ icon: "error", title: "Failed!", text: data.message });
          }
        } catch (err) {
          Swal.fire({ icon: "error", title: "Error", text: err.message });
        }
      }
    });
  };

  /* ============================================================
     GRADE handlers
  ============================================================ */
  const openAddGrade = () => {
    setEditingGradeId(null);
    setGradeForm({
      studentId: "",
      studentName: "",
      studentRoll: "",
      grad: "",
      classTest: "",
      midTerm: "",
      finalExam: "",
      teacher: batch?.teacher || "",
      remarks: "",
    });
    setShowGradeModal(true);
  };

  const openEditGrade = (g) => {
    setEditingGradeId(g._id);
    setGradeForm({
      studentId: g.studentId || "",
      studentName: g.studentName || "",
      studentRoll: g.studentRoll || "",
      grad: g.grad || "",
      classTest: g.classTest || "",
      midTerm: g.midTerm || "",
      finalExam: g.finalExam || "",
      teacher: g.teacher || "",
      remarks: g.remarks || "",
    });
    setShowGradeModal(true);
  };

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!gradeForm.studentId) {
      Swal.fire({
        icon: "warning",
        title: "Student select করুন!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/grades/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...gradeForm,
          batchId: batchId,
          courseId: batchId,
          courseTitle: batch?.course || "",
        }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchDbGrades();
        setShowGradeModal(false);
        Swal.fire({
          icon: "success",
          title: data.updated ? "Grade Updated!" : "Grade Published!",
          timer: 1200,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    }
  };

  const handleDeleteGrade = (id) => {
    Swal.fire({
      title: "Delete Grade?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        try {
          const res = await fetch(`${API_URL}/api/grades/delete/${id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            await fetchDbGrades();
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              timer: 1100,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({ icon: "error", title: "Failed!", text: data.message });
          }
        } catch (err) {
          Swal.fire({ icon: "error", title: "Error", text: err.message });
        }
      }
    });
  };

  /* ============================================================
     VIDEO handlers
  ============================================================ */
  const handleAddVideo = async () => {
    if (!newVideo.title.trim() || !newVideo.url.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Title & URL required!",
        timer: 1400,
        showConfirmButton: false,
      });
      return;
    }

    setSavingVideo(true);

    try {
      const res = await fetch(`${API_URL}/api/batch-videos/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batchId,
          title: newVideo.title.trim(),
          url: newVideo.url.trim(),
        }),
      });

      const data = await res.json();

      if (data.success) {
        await fetchDbVideos();
        setNewVideo({ title: "", url: "" });
        Swal.fire({
          icon: "success",
          title: "Video Added!",
          timer: 1200,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      console.error("❌ Save video error:", err);
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    } finally {
      setSavingVideo(false);
    }
  };

  const handleDeleteVideo = (id) => {
    Swal.fire({
      title: "Delete Video?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete!",
    }).then(async (r) => {
      if (r.isConfirmed) {
        try {
          const res = await fetch(`${API_URL}/api/batch-videos/delete/${id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          if (data.success) {
            await fetchDbVideos();
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              timer: 1100,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({ icon: "error", title: "Failed!", text: data.message });
          }
        } catch (err) {
          Swal.fire({ icon: "error", title: "Error", text: err.message });
        }
      }
    });
  };

  /* ============================================================
     SIDEBAR sections
  ============================================================ */
  const sections = [
    { id: "overview", label: "Overview", icon: <FaHome size={16} /> },
    {
      id: "students",
      label: "Students",
      icon: <FaUserGraduate size={16} />,
      badge: students.length,
    },
    {
      id: "classes",
      label: "Classes",
      icon: <FaChalkboardTeacher size={16} />,
      badge: classesList.length,
    },
    {
      id: "attendance",
      label: "Attendance",
      icon: <FaCalendarCheck size={16} />,
    },
    { id: "payments", label: "Payments", icon: <FaMoneyCheckAlt size={16} /> },
    {
      id: "materials",
      label: "Exams & Quizzes",
      icon: <FaGraduationCap size={16} />,
      badge: materialsList.length,
    },
    {
      id: "grades",
      label: "Grades & Exams",
      icon: <FaAward size={16} />,
      badge: dbGrades.length,
    },
    {
      id: "videos",
      label: "Class Videos",
      icon: <FaVideo size={16} />,
      badge: videos.length,
    },
  ];

  /* ============================================================
     RENDER
  ============================================================ */
  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading class...</p>
      </div>
    );
  }
  if (!batch) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-gray-50">
        <FaInfoCircle className="text-4xl text-gray-300 mb-3" />
        <p className="text-sm text-gray-600 mb-3">Batch not found</p>
        <button
          onClick={onBack}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-semibold text-xs"
        >
          Back to Batches
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gray-50 overflow-hidden">
      {/* LMS Sidebar */}
      <aside
        className={`
          fixed md:relative z-50 w-64 bg-[#0f172a] text-white h-full flex flex-col
          transition-all duration-300
          ${lmsSidebarOpen ? "left-0" : "-left-64 md:left-0"}
        `}
      >
        <div className="p-4 border-b border-white/10">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs text-gray-300 hover:text-white mb-3"
          >
            <FaArrowLeft size={11} /> Back to Batches
          </button>
          <div className="bg-white/5 rounded-xl p-3">
            <p className="text-[10px] text-teal-300 font-semibold uppercase tracking-wider">
              LMS • Batch
            </p>
            <p className="font-bold text-sm mt-0.5 truncate">{batch.name}</p>
            <p className="text-[10px] text-gray-400 truncate">{batch.course}</p>
            {adminDepartment && (
              <p className="text-[9px] text-teal-400 font-semibold mt-1">
                🏛️ {adminDepartment}
              </p>
            )}
            <div className="mt-2 flex items-center gap-2 text-[10px] flex-wrap">
              <span
                className={`px-1.5 py-0.5 rounded-full ${
                  batch.status === "Active"
                    ? "bg-green-500/20 text-green-300"
                    : batch.status === "Upcoming"
                      ? "bg-yellow-500/20 text-yellow-300"
                      : "bg-gray-500/20 text-gray-300"
                }`}
              >
                {batch.status}
              </span>
              <span className="text-gray-400 flex items-center gap-1">
                <FaUsers size={9} /> {students.length}
              </span>
              <span className="text-gray-400 flex items-center gap-1">
                <FaChalkboardTeacher size={9} /> {classesList.length}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSection(s.id);
                setLmsSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-all ${
                section === s.id
                  ? "bg-teal-600/30 text-white font-semibold border-l-4 border-teal-400"
                  : "text-gray-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {s.icon}
                <span>{s.label}</span>
              </div>
              {s.badge !== undefined && s.badge > 0 && (
                <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded-full">
                  {s.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-xs font-bold">
            {adminInfo?.name?.charAt(0) || "A"}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold truncate">
              {adminInfo?.name}
            </p>
            <p className="text-[9px] text-gray-400 truncate">
              {adminInfo?.designation}
            </p>
          </div>
        </div>
      </aside>

      {lmsSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setLmsSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLmsSidebarOpen(true)}
              className="md:hidden p-1.5 rounded-lg hover:bg-gray-100"
            >
              <FiMenu size={20} />
            </button>
            <div>
              <p className="text-[10px] text-gray-500 flex items-center gap-1">
                <FaGraduationCap className="text-indigo-600" /> Learning
                Management System
              </p>
              <h1 className="text-base font-bold text-gray-800">
                {sections.find((s) => s.id === section)?.label}
              </h1>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <div className="text-right">
              <p className="text-[9px] text-gray-500">Collected / Due</p>
              <p className="text-xs font-bold">
                <span className="text-green-600">৳{totalCollected}</span>
                <span className="text-gray-400"> / </span>
                <span className="text-red-600">৳{totalDue}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {/* OVERVIEW */}
          {section === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard
                  icon={<FaUserGraduate />}
                  label="Students"
                  value={students.length}
                  color="indigo"
                />
                <StatCard
                  icon={<FaChalkboardTeacher />}
                  label="Classes"
                  value={classesList.length}
                  color="purple"
                />
                <StatCard
                  icon={<FaWallet />}
                  label="Collected"
                  value={`৳${totalCollected}`}
                  color="green"
                />
                <StatCard
                  icon={<FaMoneyCheckAlt />}
                  label="Total Due"
                  value={`৳${totalDue}`}
                  color="red"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <p className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <FaInfoCircle className="text-indigo-600" /> Batch
                    Information
                  </p>
                  <div className="space-y-2 text-xs">
                    <InfoRow label="Course" value={batch.course} />
                    <InfoRow label="Status" value={batch.status} />
                    <InfoRow
                      label="Teacher"
                      value={batch.teacher || "Not Assigned"}
                    />
                    <InfoRow label="Schedule" value={batch.schedule || "N/A"} />
                    {slotSummary.length > 0 && (
                      <div className="border-b border-gray-100 pb-2">
                        <p className="text-gray-500 mb-1.5">
                          Time অনুযায়ী Students
                        </p>
                        <div className="space-y-1">
                          {slotSummary.map(({ slot, count, empty }) => (
                            <div
                              key={slot}
                              className={`flex justify-between items-center gap-2 rounded-md px-2 py-1 border ${
                                empty
                                  ? "bg-gray-50 border-gray-200"
                                  : "bg-teal-50 border-teal-100"
                              }`}
                            >
                              <span
                                className={`flex items-center gap-1 font-semibold ${
                                  empty ? "text-gray-500" : "text-teal-800"
                                }`}
                              >
                                <FaClock size={9} /> {slot}
                              </span>
                              <span className="text-[10px] font-bold bg-white text-teal-700 px-2 py-0.5 rounded-full border border-teal-100 whitespace-nowrap">
                                {count} জন
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <InfoRow label="Classes" value={classesList.length} />
                    <InfoRow
                      label="Exams/Quizzes/PDF"
                      value={materialsList.length}
                    />
                    <InfoRow label="Videos" value={videos.length} />
                  </div>
                </div>
                {/* ✅ নতুন যোগ করা হলো: Enrolled Students Overview */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 mt-4">
                  <p className="text-sm font-bold text-gray-800 mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <FaUserGraduate className="text-indigo-600" /> Enrolled
                      Students Overview
                    </span>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                      Total: {students.length}
                    </span>
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-50 text-gray-600 border-b border-gray-200">
                          <th className="px-2 py-2 text-left font-bold">
                            Name
                          </th>
                          <th className="px-2 py-2 text-left font-bold">
                            Student ID
                          </th>
                          <th className="px-2 py-2 text-left font-bold">
                            Class Time
                          </th>
                          <th className="px-2 py-2 text-left font-bold">
                            Father's Name
                          </th>
                          <th className="px-2 py-2 text-left font-bold">
                            Phone
                          </th>
                          <th className="px-2 py-2 text-left font-bold">
                            Payment
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {students.length === 0 ? (
                          <tr>
                            <td
                              colSpan="6"
                              className="text-center py-4 text-gray-500 italic"
                            >
                              No students enrolled in this batch yet.
                            </td>
                          </tr>
                        ) : (
                          students.map((stu) => (
                            <tr
                              key={stu._id}
                              className="hover:bg-gray-50 transition-colors"
                            >
                              <td className="px-2 py-2 font-semibold text-gray-800">
                                {stu.name}
                              </td>
                              <td className="px-2 py-2 text-gray-600 font-mono">
                                {stu.studentId || "N/A"}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap">
                                {getStudentSlot(stu) ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-teal-50 text-teal-700 border border-teal-100 px-2 py-0.5 rounded-full">
                                    <FaClock size={8} /> {getStudentSlot(stu)}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>
                              <td className="px-2 py-2 text-gray-600">
                                {stu.fatherName || stu.guardianName || "N/A"}
                              </td>
                              <td className="px-2 py-2 text-gray-600">
                                {stu.phone || "N/A"}
                              </td>
                              <td className="px-2 py-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                                    stu.paymentStatus === "Paid"
                                      ? "bg-green-100 text-green-700"
                                      : stu.paymentStatus === "Partial"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {stu.paymentStatus || "Unpaid"}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <p className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <FaClipboardList className="text-indigo-600" /> Description
                  </p>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {batch.description || "No description provided"}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-sm font-bold text-gray-800 mb-3">
                  Quick Actions
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <QuickAction
                    icon={<FaUserPlus />}
                    label="Add Student"
                    onClick={openAddStudent}
                    color="indigo"
                  />
                  <QuickAction
                    icon={<FaChalkboardTeacher />}
                    label="Add Class"
                    onClick={openAddClass}
                    color="purple"
                  />
                  <QuickAction
                    icon={<FaCalendarCheck />}
                    label="Take Attendance"
                    onClick={() => setSection("attendance")}
                    color="blue"
                  />
                  <QuickAction
                    icon={<FaMoneyCheckAlt />}
                    label="Record Payment"
                    onClick={() => {
                      if (students.length === 0) {
                        Swal.fire({
                          icon: "info",
                          title: "Add student first",
                          timer: 1400,
                          showConfirmButton: false,
                        });
                        return;
                      }
                      openPaymentModal(students[0]);
                    }}
                    color="green"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STUDENTS */}
          {section === "students" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    Enrolled Students
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Total {students.length} students in this batch
                    {studentSearch.trim() && (
                      <span className="text-indigo-600 font-semibold">
                        {" "}
                        • Found {filteredStudents.length}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={openAddStudent}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5"
                >
                  <FaUserPlus size={12} /> Add Student
                </button>
              </div>

              {/* ✅ Search Box */}
              <div className="bg-white border border-gray-200 rounded-xl p-3">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                  <input
                    type="text"
                    placeholder="Search by Student ID, Name or Phone..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  {studentSearch && (
                    <button
                      type="button"
                      onClick={() => setStudentSearch("")}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-red-500 p-1"
                      title="Clear"
                    >
                      <FiX size={14} />
                    </button>
                  )}
                </div>
              </div>

              {loadingDbStudents ? (
                <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3"></div>
                  <p className="text-xs text-gray-500">Loading students...</p>
                </div>
              ) : students.length === 0 ? (
                <EmptyState
                  icon={<FaUserGraduate />}
                  title="No students yet"
                  subtitle="Click 'Add Student' to enroll the first student"
                />
              ) : filteredStudents.length === 0 ? (
                <EmptyState
                  icon={<FaSearch />}
                  title="No matching students"
                  subtitle={`"${studentSearch}" — এর সাথে কোনো student মেলেনি`}
                />
              ) : (
                <div className="bg-white border border-gray-300 rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-auto max-h-[70vh]">
                    <table className="w-full text-xs border-collapse min-w-[1500px]">
                      <thead className="sticky top-0 z-20">
                        <tr className="bg-gradient-to-r from-[#004d4d] to-[#006666] text-white">
                          {[
                            "#",
                            "Student",
                            "Student ID",
                            "Password",
                            "Phone",
                            "Country",
                            "Course",
                            "Class Time",
                            "Admission",
                            "Course Fee",
                            "Monthly Fee",
                            "Scholarship",
                            "Paid",
                            "Due",
                            "Status",
                            "Method",
                            "Txn ID",
                            "Notes",
                            "Action",
                          ].map((h, i) => (
                            <th
                              key={h}
                              className={`px-3 py-2.5 text-left font-bold whitespace-nowrap border border-white/10 ${
                                i === 1 ? "sticky left-0 z-30 bg-[#005555]" : ""
                              }`}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {filteredStudents.map((stu, idx) => {
                          const due = calcDue(stu);
                          const paid = calcPaid(stu);
                          const slot = getStudentSlot(stu);
                          const rowBg =
                            idx % 2 === 0 ? "bg-white" : "bg-gray-50";
                          const cell =
                            "px-3 py-2 border border-gray-200 whitespace-nowrap text-gray-700";

                          return (
                            <tr
                              key={stu._id}
                              className={`${rowBg} hover:bg-teal-50 transition-colors`}
                            >
                              {/* # */}
                              <td
                                className={`${cell} text-center font-bold text-gray-500`}
                              >
                                {idx + 1}
                              </td>

                              {/* Student (sticky) */}
                              <td
                                className={`${cell} sticky left-0 z-10 bg-inherit shadow-[2px_0_4px_-2px_rgba(0,0,0,0.15)]`}
                              >
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-[11px] flex-shrink-0">
                                    {stu.name?.charAt(0)?.toUpperCase() || "S"}
                                  </div>
                                  <span className="font-bold text-gray-800">
                                    {stu.name}
                                  </span>
                                </div>
                              </td>

                              {/* Student ID */}
                              <td
                                className={`${cell} font-mono text-indigo-700 font-semibold`}
                              >
                                {stu.studentId || "—"}
                              </td>

                              {/* Password */}
                              <td className={cell}>
                                <PasswordCell value={stu.password} />
                              </td>

                              {/* Phone */}
                              <td className={cell}>{stu.phone || "—"}</td>

                              {/* Country */}
                              <td className={cell}>{stu.country || "—"}</td>

                              {/* Course */}
                              <td
                                className={`${cell} text-indigo-600 font-semibold`}
                              >
                                {stu.course || "—"}
                              </td>

                              {/* Class Time */}
                              <td className={cell}>
                                {slot ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full">
                                    <FaClock size={9} /> {slot}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-full">
                                    Time নেই
                                  </span>
                                )}
                              </td>

                              {/* Admission */}
                              <td className={cell}>
                                {stu.admissionDate
                                  ? String(stu.admissionDate).slice(0, 10)
                                  : "—"}
                              </td>

                              {/* Fees */}
                              <td
                                className={`${cell} text-right font-semibold`}
                              >
                                ৳{Number(stu.courseFee) || 0}
                              </td>
                              <td
                                className={`${cell} text-right font-semibold`}
                              >
                                ৳{Number(stu.monthlyFee) || 0}
                              </td>

                              {/* Scholarship */}
                              <td className={`${cell} text-right`}>
                                {Number(stu.scholarshipAmount) > 0 ? (
                                  <span
                                    title={stu.scholarshipNote || ""}
                                    className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200"
                                  >
                                    🎓 ৳{stu.scholarshipAmount}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>

                              {/* Paid */}
                              <td
                                className={`${cell} text-right font-bold text-green-700`}
                              >
                                ৳{paid}
                              </td>

                              {/* Due */}
                              <td
                                className={`${cell} text-right font-bold ${
                                  due > 0 ? "text-red-600" : "text-green-600"
                                }`}
                              >
                                ৳{due}
                              </td>

                              {/* Status */}
                              <td className={cell}>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    stu.paymentStatus === "Paid"
                                      ? "bg-green-100 text-green-700"
                                      : stu.paymentStatus === "Partial"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {stu.paymentStatus || "Unpaid"}
                                </span>
                              </td>

                              {/* Method */}
                              <td className={cell}>
                                {stu.paymentMethod || "—"}
                              </td>

                              {/* Txn ID */}
                              <td className={`${cell} font-mono`}>
                                {stu.transactionId || "—"}
                              </td>

                              {/* Notes */}
                              <td
                                className={`${cell} max-w-[180px] truncate`}
                                title={stu.notes || ""}
                              >
                                {stu.notes || "—"}
                              </td>

                              {/* Action */}
                              <td className={cell}>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => openPaymentModal(stu)}
                                    title="Record Payment"
                                    className="p-1.5 rounded-md text-green-700 bg-green-50 hover:bg-green-100"
                                  >
                                    <FaMoneyCheckAlt size={12} />
                                  </button>
                                  <button
                                    onClick={() => openEditStudent(stu)}
                                    title="Edit"
                                    className="p-1.5 rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                                  >
                                    <FaEdit size={12} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteStudent(stu._id)}
                                    title="Delete"
                                    className="p-1.5 rounded-md text-red-700 bg-red-50 hover:bg-red-100"
                                  >
                                    <FaTrash size={12} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>

                      {/* Total row */}
                      <tfoot className="sticky bottom-0 z-20">
                        <tr className="bg-gray-100 font-bold text-gray-800">
                          <td
                            colSpan={9}
                            className="px-3 py-2.5 border border-gray-300 text-right"
                          >
                            Total ({filteredStudents.length} students)
                          </td>
                          <td className="px-3 py-2.5 border border-gray-300 text-right">
                            ৳
                            {filteredStudents.reduce(
                              (s, x) => s + (Number(x.courseFee) || 0),
                              0,
                            )}
                          </td>
                          <td className="px-3 py-2.5 border border-gray-300 text-right">
                            ৳
                            {filteredStudents.reduce(
                              (s, x) => s + (Number(x.monthlyFee) || 0),
                              0,
                            )}
                          </td>
                          <td className="px-3 py-2.5 border border-gray-300 text-right text-purple-700">
                            ৳
                            {filteredStudents.reduce(
                              (s, x) => s + (Number(x.scholarshipAmount) || 0),
                              0,
                            )}
                          </td>
                          <td className="px-3 py-2.5 border border-gray-300 text-right text-green-700">
                            ৳
                            {filteredStudents.reduce(
                              (s, x) => s + calcPaid(x),
                              0,
                            )}
                          </td>
                          <td className="px-3 py-2.5 border border-gray-300 text-right text-red-600">
                            ৳
                            {filteredStudents.reduce(
                              (s, x) => s + calcDue(x),
                              0,
                            )}
                          </td>
                          <td colSpan={5} className="border border-gray-300" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CLASSES */}
          {section === "classes" && (
            <div className="space-y-4">
              {/* Top bar */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    Classes / Schedule
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Total {classesList.length} classes
                    {(classDateFilter !== "All" || classSearch.trim()) && (
                      <span className="text-indigo-600 font-semibold">
                        {" "}
                        • Showing {filteredClasses.length}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={openAddClass}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5"
                >
                  <FaPlusCircle size={12} /> Add Class
                </button>
              </div>

              {/* ✅ Date Filter Chips */}
              <div className="bg-white border border-gray-200 rounded-xl p-3">
                <p className="text-[11px] font-bold text-gray-600 mb-2 flex items-center gap-1.5">
                  <FaCalendarCheck className="text-indigo-600" size={11} />{" "}
                  Filter by Date
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "All", label: "All" },
                    { id: "Today", label: "Today" },
                    { id: "Week", label: "This Week" },
                    { id: "Month", label: "This Month" },
                    { id: "Year", label: "This Year" },
                  ].map((f) => {
                    // count calculate
                    const prevFilter = classDateFilter;
                    // এখানে সরাসরি count বের করতে helper use করছি না, একটা mini calc
                    const now = new Date();
                    const todayMid = new Date(
                      now.getFullYear(),
                      now.getMonth(),
                      now.getDate(),
                    );
                    const dayNames = [
                      "Sunday",
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                    ];
                    const count = classesList.filter((c) => {
                      if (f.id === "All") return true;
                      if (c.classDate) {
                        const cd = new Date(c.classDate);
                        if (isNaN(cd.getTime())) return false;
                        const cdDay = new Date(
                          cd.getFullYear(),
                          cd.getMonth(),
                          cd.getDate(),
                        );
                        if (f.id === "Today")
                          return cdDay.getTime() === todayMid.getTime();
                        if (f.id === "Week") {
                          const sow = new Date(todayMid);
                          sow.setDate(
                            todayMid.getDate() - ((todayMid.getDay() + 1) % 7),
                          );
                          const eow = new Date(sow);
                          eow.setDate(sow.getDate() + 6);
                          eow.setHours(23, 59, 59, 999);
                          return cdDay >= sow && cdDay <= eow;
                        }
                        if (f.id === "Month")
                          return (
                            cd.getMonth() === now.getMonth() &&
                            cd.getFullYear() === now.getFullYear()
                          );
                        if (f.id === "Year")
                          return cd.getFullYear() === now.getFullYear();
                      }
                      if (f.id === "Today" && c.day) {
                        return (
                          c.day.toLowerCase() ===
                          dayNames[now.getDay()].toLowerCase()
                        );
                      }
                      return false;
                    }).length;

                    const active = classDateFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setClassDateFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
                          active
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                            : "bg-white text-gray-700 border-gray-300 hover:border-indigo-400 hover:text-indigo-700"
                        }`}
                      >
                        {f.label}
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                            active ? "bg-white/25" : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* ✅ Search input */}
                <div className="relative mt-3">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs" />
                  <input
                    type="text"
                    placeholder="Search by class name, day, teacher or class no..."
                    value={classSearch}
                    onChange={(e) => setClassSearch(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  {classSearch && (
                    <button
                      type="button"
                      onClick={() => setClassSearch("")}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-red-500 p-1"
                      title="Clear"
                    >
                      <FiX size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Class list */}
              {classesList.length === 0 ? (
                <EmptyState
                  icon={<FaChalkboardTeacher />}
                  title="No classes yet"
                  subtitle="Add a class with Day, Time, Gender & Teachers"
                />
              ) : filteredClasses.length === 0 ? (
                <EmptyState
                  icon={<FaSearch />}
                  title="No matching classes"
                  subtitle={
                    classSearch.trim()
                      ? `"${classSearch}" — এর সাথে কোনো class মেলেনি`
                      : "এই date filter এ কোনো class নেই"
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredClasses.map((c) => {
                    const attendanceCount = (c.attendance || []).length;
                    const teachersList =
                      Array.isArray(c.teachers) && c.teachers.length > 0
                        ? c.teachers
                        : c.teacher
                          ? [c.teacher]
                          : [];
                    return (
                      <div
                        key={c._id}
                        className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-all"
                      >
                        <div
                          className={`h-1 ${
                            c.gender === "Female"
                              ? "bg-pink-500"
                              : "bg-blue-500"
                          }`}
                        />
                        <div className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">
                                Class
                              </p>
                              <p className="font-bold text-sm text-gray-800 truncate">
                                {c.name}
                              </p>
                            </div>
                            <span
                              className={`text-[9px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                                c.gender === "Female"
                                  ? "bg-pink-100 text-pink-700"
                                  : "bg-blue-100 text-blue-700"
                              }`}
                            >
                              {c.gender}
                            </span>
                          </div>

                          <div className="mt-2 space-y-1.5 text-[11px] text-gray-600">
                            {c.classNo && (
                              <p className="flex items-center gap-1.5">
                                <FaInfoCircle
                                  size={10}
                                  className="text-gray-400"
                                />
                                Class No:{" "}
                                <span className="font-bold text-gray-800">
                                  {c.classNo}
                                </span>
                              </p>
                            )}
                            {c.classDate && (
                              <p className="flex items-center gap-1.5">
                                <FaCalendarAlt
                                  size={10}
                                  className="text-gray-400"
                                />
                                Date:{" "}
                                <span className="font-bold text-gray-800">
                                  {c.classDate}
                                </span>
                              </p>
                            )}
                            <p className="flex items-center gap-1.5">
                              <FaCalendarAlt
                                size={10}
                                className="text-gray-400"
                              />
                              {c.day}
                            </p>
                            <p className="flex items-center gap-1.5">
                              <FaClock size={10} className="text-gray-400" />
                              {c.time}
                            </p>

                            {teachersList.length > 0 && (
                              <div className="flex items-start gap-1.5">
                                <FaChalkboardTeacher
                                  size={10}
                                  className="text-gray-400 mt-0.5 flex-shrink-0"
                                />
                                <div className="flex flex-wrap gap-1">
                                  {teachersList.map((t, i) => (
                                    <span
                                      key={i}
                                      className="text-[9px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded-full font-semibold border border-purple-200"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {c.meetingLink && (
                              <a
                                href={c.meetingLink}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-semibold"
                              >
                                <FaLink size={10} /> Join Meeting
                              </a>
                            )}
                          </div>

                          <div className="mt-3 flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <FaCalendarCheck size={9} /> {attendanceCount}{" "}
                              Attendance
                            </span>
                            <span className="text-[10px] bg-purple-50 text-purple-700 font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <FaChalkboardTeacher size={9} />{" "}
                              {teachersList.length} Teacher
                              {teachersList.length !== 1 ? "s" : ""}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-3 gap-1 pt-3 border-t border-gray-100">
                            <MiniBtn
                              icon={<FaCalendarCheck size={11} />}
                              label="Attend"
                              color="blue"
                              onClick={() => {
                                setAttendanceClassId(c._id);
                                setAttendanceDate(todayStr());
                                setSection("attendance");
                              }}
                            />
                            <MiniBtn
                              icon={<FaEdit size={11} />}
                              label="Edit"
                              color="indigo"
                              onClick={() => openEditClass(c)}
                            />
                            <MiniBtn
                              icon={<FaTrash size={11} />}
                              label="Del"
                              color="red"
                              onClick={() => handleDeleteClass(c._id)}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ATTENDANCE */}
          {section === "attendance" && (
            <div className="space-y-4">
              <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <FaChalkboardTeacher className="text-indigo-600" />
                  <label className="text-xs font-semibold text-gray-700">
                    Class:
                  </label>
                  <select
                    value={attendanceClassId}
                    onChange={(e) => setAttendanceClassId(e.target.value)}
                    className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <option value="">— Select Class —</option>
                    {classesList.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} • {c.day} {c.time} ({c.gender})
                      </option>
                    ))}
                  </select>
                  <FaCalendarCheck className="text-indigo-600 ml-2" />
                  <label className="text-xs font-semibold text-gray-700">
                    Date:
                  </label>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="flex items-center gap-1 text-green-700">
                    <FaCheck /> Present
                  </span>
                  <span className="flex items-center gap-1 text-red-700">
                    <FaTimes /> Absent
                  </span>
                  <span className="flex items-center gap-1 text-yellow-700">
                    <FaClock /> Late
                  </span>
                </div>
              </div>

              {classesList.length === 0 ? (
                <EmptyState
                  icon={<FaChalkboardTeacher />}
                  title="No classes yet"
                  subtitle="Add a class first in the Classes section"
                />
              ) : !attendanceClassId ? (
                <EmptyState
                  icon={<FaCalendarCheck />}
                  title="Select a class"
                  subtitle="Choose a class above to take attendance"
                />
              ) : students.length === 0 ? (
                <EmptyState
                  icon={<FaUserGraduate />}
                  title="No students in this batch"
                  subtitle="Add students first in the Students section"
                />
              ) : (
                <>
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <div className="grid grid-cols-12 bg-gray-100 px-4 py-2.5 text-[11px] font-bold text-gray-600">
                      <div className="col-span-5">Student</div>
                      <div className="col-span-7 text-right">
                        Attendance Mark
                      </div>
                    </div>
                    <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
                      {students.map((stu) => {
                        const val = attendanceDraft[stu._id] || "present";
                        return (
                          <div
                            key={stu._id}
                            className="grid grid-cols-12 items-center px-4 py-3 hover:bg-gray-50"
                          >
                            <div className="col-span-5 flex items-center gap-2 min-w-0">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                {stu.name?.charAt(0)?.toUpperCase() || "S"}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-gray-800 truncate">
                                  {stu.name}
                                </p>
                                <p className="text-[10px] text-gray-500 truncate">
                                  {stu.studentId}
                                  {getStudentSlot(stu) && (
                                    <span className="text-teal-700 font-semibold">
                                      {" "}
                                      • {getStudentSlot(stu)}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="col-span-7 flex justify-end gap-1.5">
                              {[
                                {
                                  id: "present",
                                  label: "Present",
                                  icon: <FaCheck size={11} />,
                                },
                                {
                                  id: "absent",
                                  label: "Absent",
                                  icon: <FaTimes size={11} />,
                                },
                                {
                                  id: "late",
                                  label: "Late",
                                  icon: <FaClock size={11} />,
                                },
                              ].map((opt) => (
                                <button
                                  key={opt.id}
                                  onClick={() =>
                                    setAttendanceDraft({
                                      ...attendanceDraft,
                                      [stu._id]: opt.id,
                                    })
                                  }
                                  className={`px-2.5 py-1.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all ${
                                    val === opt.id
                                      ? opt.id === "present"
                                        ? "bg-green-600 text-white"
                                        : opt.id === "absent"
                                          ? "bg-red-600 text-white"
                                          : "bg-yellow-500 text-white"
                                      : opt.id === "present"
                                        ? "bg-green-50 text-green-700 hover:bg-green-100"
                                        : opt.id === "absent"
                                          ? "bg-red-50 text-red-700 hover:bg-red-100"
                                          : "bg-yellow-50 text-yellow-700 hover:bg-yellow-100"
                                  }`}
                                >
                                  {opt.icon} {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    onClick={handleSaveAttendance}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
                  >
                    <FaCheckCircle /> Save Attendance for {attendanceDate}
                  </button>
                </>
              )}
            </div>
          )}

          {/* PAYMENTS */}
          {section === "payments" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <SummaryCard
                  label="Total Collected"
                  value={`৳${totalCollected}`}
                  color="green"
                />
                <SummaryCard
                  label="Total Due"
                  value={`৳${totalDue}`}
                  color="red"
                />
                <SummaryCard
                  label="Students with Due"
                  value={students.filter((s) => calcDue(s) > 0).length}
                  color="orange"
                />
              </div>

              {students.length === 0 ? (
                <EmptyState
                  icon={<FaMoneyCheckAlt />}
                  title="No students yet"
                  subtitle="Add students to record payments"
                />
              ) : (
                <div className="space-y-3">
                  {students.map((stu) => {
                    const due = calcDue(stu);
                    const paid = calcPaid(stu);
                    return (
                      <div
                        key={stu._id}
                        className="bg-white border border-gray-200 rounded-xl overflow-hidden"
                      >
                        <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                              {stu.name?.charAt(0)?.toUpperCase() || "S"}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-gray-800 truncate">
                                {stu.name}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                ID: {stu.studentId} • {stu.paymentStatus}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-[10px] text-gray-500">
                                Paid / Due
                              </p>
                              <p className="text-sm font-bold">
                                <span className="text-green-600">৳{paid}</span>
                                <span className="text-gray-400"> / </span>
                                <span className="text-red-600">৳{due}</span>
                              </p>
                            </div>
                            <button
                              onClick={() => openPaymentModal(stu)}
                              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1"
                            >
                              <FaPlusCircle size={11} /> Pay
                            </button>
                          </div>
                        </div>

                        {(stu.paidMonths || []).length > 0 ? (
                          <div className="bg-gray-50 px-4 py-3">
                            <p className="text-[11px] font-bold text-gray-600 mb-2">
                              Payment History
                            </p>
                            <div className="space-y-1.5">
                              {[...(stu.paidMonths || [])]
                                .sort(
                                  (a, b) =>
                                    new Date(b.paidAt) - new Date(a.paidAt),
                                )
                                .map((p) => (
                                  <div
                                    key={p._id}
                                    className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-gray-800">
                                        {p.month} — ৳{p.amount}{" "}
                                        <span className="text-gray-400 font-normal">
                                          ({p.method})
                                        </span>
                                      </p>
                                      <p className="text-[10px] text-gray-400">
                                        {new Date(
                                          p.paidAt,
                                        ).toLocaleDateString()}
                                        {p.note ? ` • ${p.note}` : ""}
                                      </p>
                                    </div>
                                    <button
                                      onClick={() =>
                                        handleDeletePayment(stu._id, p._id)
                                      }
                                      className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                                    >
                                      <FaTrash size={11} />
                                    </button>
                                  </div>
                                ))}
                            </div>
                          </div>
                        ) : (
                          <div className="bg-gray-50 px-4 py-2.5">
                            <p className="text-[10px] text-gray-400 italic text-center">
                              No payment history
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MATERIALS */}
          {section === "materials" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    Exams, Quizzes & PDFs
                  </p>
                </div>
                <button
                  onClick={() => setShowMaterialModal(true)}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5"
                >
                  <FaUpload size={11} /> Upload Material
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
                  <FaFilePdf className="text-red-600 mx-auto mb-1" />
                  <p className="text-lg font-bold text-red-700">
                    {materialsList.filter((m) => m.type === "pdf").length}
                  </p>
                  <p className="text-[10px] text-red-600 font-semibold">
                    PDF Notes
                  </p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
                  <MdOutlineQuiz className="text-blue-600 mx-auto mb-1" />
                  <p className="text-lg font-bold text-blue-700">
                    {materialsList.filter((m) => m.type === "quiz").length}
                  </p>
                  <p className="text-[10px] text-blue-600 font-semibold">
                    Quizzes
                  </p>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-center">
                  <FaGraduationCap className="text-purple-600 mx-auto mb-1" />
                  <p className="text-lg font-bold text-purple-700">
                    {materialsList.filter((m) => m.type === "exam").length}
                  </p>
                  <p className="text-[10px] text-purple-600 font-semibold">
                    Exams
                  </p>
                </div>
              </div>

              {materialsList.length === 0 ? (
                <EmptyState
                  icon={<FaGraduationCap />}
                  title="No materials yet"
                  subtitle="Click 'Upload Material' to add exams, quizzes or PDFs"
                />
              ) : (
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <div className="divide-y divide-gray-100">
                    {[...materialsList]
                      .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt))
                      .map((m) => {
                        const cls = classesList.find(
                          (c) => c._id === m.classId,
                        );
                        return (
                          <div
                            key={m._id}
                            className="px-4 py-3 hover:bg-gray-50 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                  m.type === "pdf"
                                    ? "bg-red-100 text-red-600"
                                    : m.type === "quiz"
                                      ? "bg-blue-100 text-blue-600"
                                      : "bg-purple-100 text-purple-600"
                                }`}
                              >
                                {m.type === "pdf" ? (
                                  <FaFilePdf size={15} />
                                ) : m.type === "quiz" ? (
                                  <MdOutlineQuiz size={16} />
                                ) : (
                                  <FaGraduationCap size={15} />
                                )}
                              </span>
                              <div className="min-w-0">
                                <a
                                  href={m.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-sm font-semibold text-gray-800 hover:text-blue-700 truncate block"
                                >
                                  {m.title}
                                </a>
                                <p className="text-[10px] text-gray-500 flex items-center gap-2 flex-wrap">
                                  <span className="uppercase font-bold">
                                    {m.type}
                                  </span>
                                  <span>• {m.date}</span>
                                  {cls && (
                                    <span className="text-purple-600 font-semibold">
                                      • {cls.name}
                                    </span>
                                  )}
                                  {m.marks !== null &&
                                    m.totalMarks !== null && (
                                      <span className="text-green-700 font-bold">
                                        • {m.marks}/{m.totalMarks}
                                      </span>
                                    )}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteMaterial(m._id)}
                              className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 flex-shrink-0"
                            >
                              <FaTrash size={12} />
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* GRADES */}
          {section === "grades" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    Grades & Exam Marks
                  </p>
                </div>
                <span className="text-[10px] bg-teal-50 text-teal-700 px-3 py-1 rounded-full font-bold">
                  {students.length} Students • {dbGrades.length} Published
                </span>
              </div>

              {students.length === 0 ? (
                <EmptyState
                  icon={<FaUserGraduate />}
                  title="No students in this batch"
                  subtitle="Add students first in the Students section"
                />
              ) : (
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-3 py-2.5 text-left font-bold">
                            Student
                          </th>
                          <th className="px-2 py-2.5 text-center font-bold">
                            Grade
                          </th>
                          <th className="px-2 py-2.5 text-center font-bold">
                            Class Test
                          </th>
                          <th className="px-2 py-2.5 text-center font-bold">
                            Mid Term
                          </th>
                          <th className="px-2 py-2.5 text-center font-bold">
                            Final Exam
                          </th>
                          <th className="px-2 py-2.5 text-center font-bold">
                            Save
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {students.map((stu) => (
                          <GradeRow
                            key={stu._id}
                            student={stu}
                            existingGrade={dbGrades.find(
                              (g) =>
                                String(g.studentId) === String(stu.studentId),
                            )}
                            batchId={batchId}
                            courseTitle={batch?.course || ""}
                            onSaved={fetchDbGrades}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIDEOS */}
          {section === "videos" && (
            <div className="space-y-4">
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3">
                  <FaVideo className="text-red-500" /> Add Class Video
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Title (e.g., Class 1, Introduction...)"
                    value={newVideo.title}
                    onChange={(e) =>
                      setNewVideo({ ...newVideo, title: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                  <input
                    type="url"
                    placeholder="https://youtube.com/... or https://drive.google.com/..."
                    value={newVideo.url}
                    onChange={(e) =>
                      setNewVideo({ ...newVideo, url: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                  <div className="md:col-span-2">
                    <button
                      onClick={handleAddVideo}
                      disabled={savingVideo}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2"
                    >
                      {savingVideo ? (
                        "Saving..."
                      ) : (
                        <>
                          <FaCheckCircle size={11} /> Save Video
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                  <p className="text-xs font-bold text-gray-700">
                    Class Video Library ({videos.length})
                  </p>
                </div>
                {videos.length === 0 ? (
                  <p className="text-[10px] text-gray-400 italic text-center py-4">
                    No videos added yet
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {videos.map((v, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-4 py-2.5 hover:bg-gray-50"
                      >
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-2 truncate"
                        >
                          <FaVideo
                            size={12}
                            className="text-red-500 flex-shrink-0"
                          />
                          {v.title || `Video ${i + 1}`}
                        </a>
                        <button
                          onClick={() => handleDeleteVideo(v._id)}
                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 flex-shrink-0"
                        >
                          <FaTrash size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Add/Edit Student Modal (same as before) */}
      {showStudentModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaUserPlus className="text-indigo-600" />
                {editingStudentId ? "Edit Student" : "Add New Student"}
              </h3>
              <button
                onClick={() => setShowStudentModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX size={22} />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="p-5 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentForm.name}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, name: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Student ID *
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={studentForm.studentId}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          studentId: e.target.value,
                        })
                      }
                      className="flex-1 border border-gray-300 rounded-lg px-2.5 py-2 text-xs font-mono"
                      placeholder="e.g., TAR2648213"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setStudentForm({
                          ...studentForm,
                          studentId: generateStudentId(),
                        })
                      }
                      className="bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold px-2.5 rounded-lg whitespace-nowrap"
                    >
                      🎲 Auto
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Password *
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={studentForm.password}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          password: e.target.value,
                        })
                      }
                      className="flex-1 border border-gray-300 rounded-lg px-2.5 py-2 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setStudentForm({
                          ...studentForm,
                          password: generatePassword(),
                        })
                      }
                      className="bg-purple-500 hover:bg-purple-600 text-white text-[10px] font-bold px-2.5 rounded-lg whitespace-nowrap"
                    >
                      🎲 Auto
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={studentForm.phone}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, phone: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={studentForm.country}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        country: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Course
                  </label>
                  <select
                    value={studentForm.course}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, course: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  >
                    <option value="">Select Course</option>
                    {getCourseOptions(adminDepartment).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Course Fee (৳)
                  </label>
                  <input
                    type="number"
                    value={studentForm.courseFee}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        courseFee: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                {/* ✅ Class Time — admin নিজে লিখতে পারবে */}
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Class Time
                  </label>
                  <input
                    type="text"
                    list="classTimeOptions"
                    value={studentForm.batchSchedule}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        batchSchedule: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                    placeholder="যেমন: 6:00 AM - 8:00 AM"
                  />
                  <datalist id="classTimeOptions">
                    {batchSlots.map((slot) => (
                      <option key={slot} value={slot} />
                    ))}
                  </datalist>
                  {batchSlots.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {batchSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() =>
                            setStudentForm({
                              ...studentForm,
                              batchSchedule: slot,
                            })
                          }
                          className={`text-[10px] font-semibold px-2 py-1 rounded-full border transition-colors ${
                            studentForm.batchSchedule === slot
                              ? "bg-teal-600 text-white border-teal-600"
                              : "bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100"
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Monthly Fee (৳)
                  </label>
                  <input
                    type="number"
                    value={studentForm.monthlyFee}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        monthlyFee: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Scholarship (৳)
                  </label>
                  <input
                    type="number"
                    value={studentForm.scholarshipAmount}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        scholarshipAmount: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Scholarship Note
                  </label>
                  <textarea
                    rows="2"
                    value={studentForm.scholarshipNote}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        scholarshipNote: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Admission Date
                  </label>
                  <input
                    type="date"
                    value={studentForm.admissionDate}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        admissionDate: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Initial Paid (৳)
                  </label>
                  <input
                    type="number"
                    value={studentForm.paidAmount}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        paidAmount: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={studentForm.paymentMethod}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        paymentMethod: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  >
                    <option value="Cash">Cash</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                    <option value="Bank">Bank Transfer</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Transaction ID
                  </label>
                  <input
                    type="text"
                    value={studentForm.transactionId}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        transactionId: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>

                <div className="md:col-span-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-[11px] font-bold text-blue-800 mb-1.5">
                    📊 Auto Calculation
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white rounded-md py-1.5">
                      <p className="text-[9px] text-gray-500">Fee</p>
                      <p className="text-xs font-bold text-gray-700">
                        ৳{Number(studentForm.courseFee) || 0}
                      </p>
                    </div>
                    <div className="bg-white rounded-md py-1.5">
                      <p className="text-[9px] text-gray-500">Paid</p>
                      <p className="text-xs font-bold text-green-600">
                        ৳{Number(studentForm.paidAmount) || 0}
                      </p>
                    </div>
                    <div className="bg-white rounded-md py-1.5">
                      <p className="text-[9px] text-gray-500">Due</p>
                      <p className="text-xs font-bold text-red-600">
                        ৳
                        {Math.max(
                          (Number(studentForm.courseFee) || 0) -
                            (Number(studentForm.scholarshipAmount) || 0) -
                            (Number(studentForm.paidAmount) || 0),
                          0,
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={studentForm.paymentStatus}
                    onChange={(e) =>
                      setStudentForm({
                        ...studentForm,
                        paymentStatus: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-gray-200">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2"
                >
                  <FaCheckCircle size={12} />{" "}
                  {editingStudentId ? "Update" : "Save"} Student
                </button>
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-lg font-semibold text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Class Modal */}
      {showClassModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaChalkboardTeacher className="text-purple-600" />
                {editingClassId ? "Edit Class" : "Add New Class"}
              </h3>
              <button
                onClick={() => setShowClassModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX size={22} />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="p-5 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Class Name / Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={classForm.name}
                    onChange={(e) =>
                      setClassForm({ ...classForm, name: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Class No
                  </label>
                  <input
                    type="text"
                    value={classForm.classNo}
                    onChange={(e) =>
                      setClassForm({ ...classForm, classNo: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Class Date
                  </label>
                  <input
                    type="date"
                    value={classForm.classDate}
                    onChange={(e) =>
                      setClassForm({ ...classForm, classDate: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Day *
                  </label>
                  <select
                    value={classForm.day}
                    onChange={(e) =>
                      setClassForm({ ...classForm, day: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={classForm.time}
                    onChange={(e) =>
                      setClassForm({ ...classForm, time: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <FaVenusMars className="text-pink-500" /> Gender *
                  </label>
                  <select
                    value={classForm.gender}
                    onChange={(e) =>
                      setClassForm({ ...classForm, gender: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1 flex items-center gap-1">
                    <FaChalkboardTeacher className="text-purple-600" /> Teachers
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      id="classTeacherInput"
                      placeholder="Teacher name লিখুন → Enter চাপুন"
                      className="flex-1 border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = e.target.value.trim();
                          const existing = Array.isArray(classForm.teachers)
                            ? classForm.teachers
                            : [];
                          if (val && !existing.includes(val)) {
                            setClassForm({
                              ...classForm,
                              teachers: [...existing, val],
                              teacher: [...existing, val].join(", "),
                            });
                            e.target.value = "";
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const input =
                          document.getElementById("classTeacherInput");
                        const val = input?.value.trim();
                        const existing = Array.isArray(classForm.teachers)
                          ? classForm.teachers
                          : [];
                        if (val && !existing.includes(val)) {
                          setClassForm({
                            ...classForm,
                            teachers: [...existing, val],
                            teacher: [...existing, val].join(", "),
                          });
                          input.value = "";
                          input.focus();
                        }
                      }}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                    >
                      <FaPlusCircle size={11} /> Add
                    </button>
                  </div>

                  {Array.isArray(classForm.teachers) &&
                    classForm.teachers.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 p-2 bg-purple-50 rounded-lg border border-purple-200">
                        {classForm.teachers.map((t, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 bg-white text-purple-800 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-purple-300"
                          >
                            {t}
                            <button
                              type="button"
                              onClick={() => {
                                const updated = classForm.teachers.filter(
                                  (_, i) => i !== idx,
                                );
                                setClassForm({
                                  ...classForm,
                                  teachers: updated,
                                  teacher: updated.join(", "),
                                });
                              }}
                              className="text-purple-500 hover:text-red-600 font-bold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Meeting Link
                  </label>
                  <input
                    type="url"
                    value={classForm.meetingLink}
                    onChange={(e) =>
                      setClassForm({
                        ...classForm,
                        meetingLink: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-3 border-t border-gray-200">
                <button
                  type="submit"
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2"
                >
                  <FaCheckCircle size={12} />{" "}
                  {editingClassId ? "Update" : "Save"} Class
                </button>
                <button
                  type="button"
                  onClick={() => setShowClassModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-lg font-semibold text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Paymen Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                <FaMoneyCheckAlt className="text-green-600" /> Record Payment
              </h3>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX size={20} />
              </button>
            </div>
            <form onSubmit={handleSavePayment} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Month *
                </label>
                <input
                  type="month"
                  required
                  value={paymentForm.month}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, month: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Amount (৳) *
                </label>
                <input
                  type="number"
                  required
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, amount: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Method
                </label>
                <select
                  value={paymentForm.method}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, method: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Bank">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Note
                </label>
                <input
                  type="text"
                  value={paymentForm.note}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, note: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>
              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-semibold text-xs"
                >
                  Save Payment
                </button>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-lg font-semibold text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Material Modal */}
      {showMaterialModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaGraduationCap className="text-orange-600" /> Upload
              </h3>
              <button
                onClick={() => setShowMaterialModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX size={22} />
              </button>
            </div>
            <form onSubmit={handleAddMaterial} className="p-5 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    id: "exam",
                    label: "Exam",
                    icon: <FaGraduationCap />,
                  },
                  { id: "quiz", label: "Quiz", icon: <MdOutlineQuiz /> },
                  { id: "pdf", label: "PDF", icon: <FaFilePdf /> },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setMaterialForm({ ...materialForm, type: t.id, url: "" })
                    }
                    className={`p-3 rounded-lg border-2 flex flex-col items-center gap-1 ${
                      materialForm.type === t.id
                        ? "border-orange-500 bg-orange-50 text-orange-700 font-bold"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    <span className="text-lg">{t.icon}</span>
                    <span className="text-[11px] font-semibold">{t.label}</span>
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={materialForm.title}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, title: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={materialForm.date}
                    onChange={(e) =>
                      setMaterialForm({ ...materialForm, date: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Assign to Class
                  </label>
                  <select
                    value={materialForm.classId}
                    onChange={(e) =>
                      setMaterialForm({
                        ...materialForm,
                        classId: e.target.value,
                      })
                    }
                    className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                  >
                    <option value="">Whole Batch</option>
                    {classesList.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  URL / File *
                </label>
                <input
                  type="text"
                  required
                  value={materialForm.url}
                  onChange={(e) =>
                    setMaterialForm({ ...materialForm, url: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                />
                {materialForm.type === "pdf" && (
                  <label className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-[11px] font-semibold cursor-pointer mt-2">
                    <FaUpload size={11} /> Choose File (max 2MB)
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={handleMaterialFile}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="flex gap-2 pt-3 border-t">
                <button
                  type="submit"
                  disabled={savingMaterial}
                  className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white py-2.5 rounded-lg font-semibold text-xs"
                >
                  {savingMaterial ? "Saving..." : "Upload"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMaterialModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-lg font-semibold text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================
   ✅ Small reusable UI
============================================================ */
const StatCard = ({ icon, label, value, color }) => {
  const colorMap = {
    indigo: "from-indigo-500 to-indigo-600",
    green: "from-green-500 to-green-600",
    red: "from-red-500 to-red-600",
    purple: "from-purple-500 to-purple-600",
  };
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 flex items-center gap-3">
      <div
        className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorMap[color]} text-white flex items-center justify-center text-sm`}
      >
        {icon}
      </div>
      <div>
        <p className="text-[10px] text-gray-500">{label}</p>
        <p className="text-lg font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
};

const SummaryCard = ({ label, value, color }) => {
  const colorMap = {
    green: "bg-green-50 border-green-200 text-green-700",
    red: "bg-red-50 border-red-200 text-red-700",
    orange: "bg-orange-50 border-orange-200 text-orange-700",
  };
  return (
    <div className={`border rounded-xl p-4 text-center ${colorMap[color]}`}>
      <p className="text-[11px] font-semibold opacity-80">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
};

const InfoRow = ({ label, value }) => (
  <p className="flex justify-between items-center border-b border-gray-100 pb-1.5">
    <span className="text-gray-500">{label}</span>
    <span className="font-semibold text-gray-800">{value}</span>
  </p>
);

const QuickAction = ({ icon, label, onClick, color }) => {
  const colorMap = {
    indigo:
      "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200",
    green: "bg-green-50 hover:bg-green-100 text-green-700 border-green-200",
    blue: "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200",
    purple:
      "bg-purple-50 hover:bg-purple-100 text-purple-700 border-purple-200",
  };
  return (
    <button
      onClick={onClick}
      className={`border rounded-xl p-3 flex flex-col items-center gap-1.5 transition-all ${colorMap[color]}`}
    >
      <span className="text-lg">{icon}</span>
      <span className="text-[11px] font-semibold">{label}</span>
    </button>
  );
};

const MiniBtn = ({ icon, label, color, onClick }) => {
  const colorMap = {
    green: "text-green-700 bg-green-50 hover:bg-green-100",
    blue: "text-blue-700 bg-blue-50 hover:bg-blue-100",
    indigo: "text-indigo-700 bg-indigo-50 hover:bg-indigo-100",
    red: "text-red-700 bg-red-50 hover:bg-red-100",
  };
  return (
    <button
      onClick={onClick}
      className={`text-[9px] font-semibold rounded py-1.5 flex flex-col items-center gap-0.5 ${colorMap[color]}`}
    >
      {icon} {label}
    </button>
  );
};

const GradeRow = ({
  student,
  existingGrade,
  batchId,
  courseTitle,
  onSaved,
}) => {
  const [grad, setGrad] = React.useState(existingGrade?.grad || "");
  const [classTest, setClassTest] = React.useState(
    existingGrade?.classTest || "",
  );
  const [midTerm, setMidTerm] = React.useState(existingGrade?.midTerm || "");
  const [finalExam, setFinalExam] = React.useState(
    existingGrade?.finalExam || "",
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setGrad(existingGrade?.grad || "");
    setClassTest(existingGrade?.classTest || "");
    setMidTerm(existingGrade?.midTerm || "");
    setFinalExam(existingGrade?.finalExam || "");
  }, [existingGrade]);

  const handleSave = async () => {
    if (!grad && !classTest && !midTerm && !finalExam) {
      Swal.fire({
        icon: "warning",
        title: "কিছু লিখুন!",
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/grades/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.studentId || student._id,
          studentName: student.name || "",
          studentRoll: student.studentId || "",
          batchId: batchId,
          courseId: batchId,
          courseTitle: courseTitle,
          grad: grad || "N/A",
          classTest: classTest || "N/A",
          midTerm: midTerm || "N/A",
          finalExam: finalExam || "Pending",
          teacher: student?.teacher || "",
        }),
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          icon: "success",
          title: "✅ Saved!",
          timer: 1200,
          showConfirmButton: false,
        });
        if (onSaved) await onSaved();
      } else {
        Swal.fire({ icon: "error", title: "Failed!", text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Server Error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const hasExisting = !!existingGrade;

  return (
    <tr className={`hover:bg-gray-50 ${hasExisting ? "bg-green-50/30" : ""}`}>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
              hasExisting
                ? "bg-green-100 text-green-700"
                : "bg-indigo-100 text-indigo-700"
            }`}
          >
            {student.name?.charAt(0)?.toUpperCase() || "S"}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 truncate text-xs">
              {student.name}
            </p>
            <p className="text-[10px] text-gray-500 truncate">
              {student.studentId}
            </p>
          </div>
        </div>
      </td>

      <td className="px-2 py-2">
        <input
          type="text"
          value={grad}
          onChange={(e) => setGrad(e.target.value)}
          placeholder="A+"
          className="w-16 border border-gray-300 rounded px-1.5 py-1 text-[11px] text-center font-semibold"
        />
      </td>

      <td className="px-2 py-2">
        <input
          type="text"
          value={classTest}
          onChange={(e) => setClassTest(e.target.value)}
          placeholder="18/20"
          className="w-20 border border-gray-300 rounded px-1.5 py-1 text-[11px] text-center"
        />
      </td>

      <td className="px-2 py-2">
        <input
          type="text"
          value={midTerm}
          onChange={(e) => setMidTerm(e.target.value)}
          placeholder="45/50"
          className="w-20 border border-gray-300 rounded px-1.5 py-1 text-[11px] text-center"
        />
      </td>

      <td className="px-2 py-2">
        <input
          type="text"
          value={finalExam}
          onChange={(e) => setFinalExam(e.target.value)}
          placeholder="85/100"
          className="w-20 border border-gray-300 rounded px-1.5 py-1 text-[11px] text-center"
        />
      </td>

      <td className="px-2 py-2 text-center">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`px-2.5 py-1 rounded text-[10px] font-bold text-white flex items-center gap-1 mx-auto ${
            saving
              ? "bg-gray-400"
              : hasExisting
                ? "bg-green-600 hover:bg-green-700"
                : "bg-teal-600 hover:bg-teal-700"
          }`}
        >
          {saving ? (
            "..."
          ) : (
            <>
              <FaCheckCircle size={9} />
              {hasExisting ? "Update" : "Save"}
            </>
          )}
        </button>
      </td>
    </tr>
  );
};
const PasswordCell = ({ value }) => {
  const [show, setShow] = React.useState(false);
  if (!value) return <span className="text-gray-400">—</span>;
  return (
    <button
      type="button"
      onClick={() => setShow(!show)}
      title={show ? "Hide" : "Show"}
      className="font-mono text-[11px] text-gray-700 hover:text-indigo-700"
    >
      {show ? value : "••••••••"}{" "}
      <span className="ml-1">{show ? "🙈" : "👁️"}</span>
    </button>
  );
};

const EmptyState = ({ icon, title, subtitle }) => (
  <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center">
    <div className="text-5xl text-gray-300 flex justify-center mb-3">
      {icon}
    </div>
    <p className="text-sm font-bold text-gray-700">{title}</p>
    <p className="text-[11px] text-gray-500 mt-1">{subtitle}</p>
  </div>
);

export default Student_batch;

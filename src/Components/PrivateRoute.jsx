// src/Components/PrivateRoute.jsx - Employee সহ সম্পূর্ণ
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../Provider/AuthProvider";

const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  // ✅ Student localStorage
  const isStudentLoggedIn =
    localStorage.getItem("isStudentLoggedIn") === "true";

  // ✅ Predefined Admin localStorage
  const isAdminLoggedIn = localStorage.getItem("isAdminLoggedIn") === "true";
  const adminEmail = localStorage.getItem("adminEmail");
  const adminInfo = localStorage.getItem("adminInfo");
  const isPredefinedAdmin = isAdminLoggedIn && adminEmail && adminInfo;

  // ✅ নতুন — Employee localStorage (Manager, Chairman, Accountant, HR...)
  const isEmployeeLoggedIn =
    localStorage.getItem("isEmployeeLoggedIn") === "true";
  const employeeEmail = localStorage.getItem("employeeEmail");
  const employeeInfo = localStorage.getItem("employeeInfo");
  const isEmployee = isEmployeeLoggedIn && employeeEmail && employeeInfo;

  console.log("🔍 PrivateRoute Check:", {
    isStudentLoggedIn,
    isPredefinedAdmin,
    isEmployee,
    employeeEmail,
    userEmail: user?.email,
    userRole: user?.role,
    requiredRole: role,
  });

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div className="animate-spin inline-block w-12 h-12 border-4 border-[#004d4d] border-t-transparent rounded-full"></div>
        <p className="text-gray-600 font-medium">Loading...</p>
      </div>
    );
  }

  // ✅ ১. Student
  if (role === "student" && isStudentLoggedIn) {
    return children;
  }

  // ✅ ২. Predefined Admin
  if (role === "admin" && isPredefinedAdmin) {
    return children;
  }

  // ✅ ৩. নতুন — Employee (Manager/Chairman/Accountant/HR...)
  if (role === "employee" && isEmployee) {
    console.log("✅ Employee logged in:", employeeEmail);
    return children;
  }

  // ✅ ৪. কোনো user নেই → login-এ redirect
  if (!user && !isEmployee) {
    let loginRedirect = "/login";
    if (role === "student") loginRedirect = "/student-login";
    else if (role === "admin") loginRedirect = "/admin-login";
    else if (role === "employee") loginRedirect = "/employee-login";
    return <Navigate to={loginRedirect} replace />;
  }

  // ✅ ৫. Firebase user-এর role চেক (student/teacher/admin)
  if (role && role !== "employee") {
    const userRole = user?.role || "student";
    if (userRole !== role) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children;
};

export default PrivateRoute;

import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../Provider/AuthProvider";

const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  // কর্মী লগইন Firebase থেকে আলাদা (backend token দিয়ে)
  if (role === "employee") {
    return localStorage.getItem("employeeToken") ? (
      children
    ) : (
      <Navigate to="/employee-login" replace />
    );
  }

  const isStudentLoggedIn =
    localStorage.getItem("isStudentLoggedIn") === "true";

  // predefined admin (localStorage)
  const isPredefinedAdmin =
    localStorage.getItem("isAdminLoggedIn") === "true" &&
    localStorage.getItem("adminEmail") &&
    localStorage.getItem("adminInfo");

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-screen gap-4">
        <div className="animate-spin w-12 h-12 border-4 border-[#004d4d] border-t-transparent rounded-full"></div>
        <p className="text-gray-600 font-medium">Loading...</p>
      </div>
    );
  }

  if (role === "student" && isStudentLoggedIn) return children;
  if (role === "admin" && isPredefinedAdmin) return children;

  if (!user) {
    let loginRedirect = "/login";
    if (role === "student") loginRedirect = "/student-login";
    else if (role === "admin") loginRedirect = "/admin-login";
    return <Navigate to={loginRedirect} replace />;
  }

  if (role && (user.role || "student") !== role) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default PrivateRoute;

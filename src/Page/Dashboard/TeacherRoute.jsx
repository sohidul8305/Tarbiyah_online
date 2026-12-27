// src/Page/Teacher/TeacherRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";

const hasValidToken = () => {
  try {
    const token = localStorage.getItem("teacherToken");
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part)).exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

const TeacherRoute = ({ children }) =>
  hasValidToken() ? children : <Navigate to="/teacher-login" replace />;

export default TeacherRoute;

// src/Page/Teacher/teacherApi.js
const API_BASE =
  import.meta.env?.VITE_API_URL || "https://api.tarbiyahonline.com";

const getToken = () => {
  try {
    return localStorage.getItem("teacherToken") || "";
  } catch {
    return "";
  }
};

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
      ...(options.headers || {}),
    },
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok || !data.success) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const teacherApi = {
  // Dashboard
  dashboard: () => api("/api/teacher/dashboard"),

  // Courses / Classes
  courses: () => api("/api/teacher/courses"),
  classes: () => api("/api/teacher/classes"),
  addClass: (body) =>
    api("/api/teacher/classes", { method: "POST", body: JSON.stringify(body) }),
  deleteClass: (id) => api(`/api/teacher/classes/${id}`, { method: "DELETE" }),

  // Students
  students: () => api("/api/teacher/students"),

  // Homework
  homework: () => api("/api/teacher/homework"),
  addHomework: (body) =>
    api("/api/teacher/homework", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteHomework: (id) =>
    api(`/api/teacher/homework/${id}`, { method: "DELETE" }),

  // Videos
  videos: () => api("/api/teacher/videos"),
  addVideo: (body) =>
    api("/api/teacher/videos", { method: "POST", body: JSON.stringify(body) }),
  deleteVideo: (id) => api(`/api/teacher/videos/${id}`, { method: "DELETE" }),

  // Assignments
  assignments: () => api("/api/teacher/assignments"),
  addAssignment: (body) =>
    api("/api/teacher/assignments", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteAssignment: (id) =>
    api(`/api/teacher/assignments/${id}`, { method: "DELETE" }),

  // Quizzes
  quizzes: () => api("/api/teacher/quizzes"),
  addQuiz: (body) =>
    api("/api/teacher/quizzes", { method: "POST", body: JSON.stringify(body) }),

  // Short Questions
  shortQuestions: () => api("/api/teacher/short-questions"),
  addShortQuestion: (body) =>
    api("/api/teacher/short-questions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Leave
  leaves: () => api("/api/teacher/leaves"),
  applyLeave: (body) =>
    api("/api/teacher/leaves", { method: "POST", body: JSON.stringify(body) }),

  // Salary (নিজের)
  salary: () => api("/api/teacher/salary"),

  // Results
  results: () => api("/api/teacher/results"),
  addResult: (body) =>
    api("/api/teacher/results", { method: "POST", body: JSON.stringify(body) }),
};

export default api;

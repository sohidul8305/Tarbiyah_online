import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "https://api.tarbiyahonline.com";

const Employee_dashboard = () => {
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [error, setError] = useState("");

  const logout = () => {
    localStorage.removeItem("employeeToken");
    navigate("/employee-login", { replace: true });
  };

  useEffect(() => {
    fetch(`${API}/api/employee/me`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("employeeToken")}`,
      },
    })
      .then(async (res) => {
        if (res.status === 401) return logout();
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        setEmployee(data.employee);
      })
      .catch(() => setError("সার্ভার থেকে তথ্য আনা যায়নি"));
  }, []);

  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!employee) return <p className="p-6">লোড হচ্ছে...</p>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#004d5a] text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">কর্মী ড্যাশবোর্ড</h1>
        <button onClick={logout} className="bg-white/20 px-4 py-1 rounded">
          লগআউট
        </button>
      </header>
      <main className="max-w-2xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow p-6 space-y-2">
          <h2 className="text-lg font-bold">{employee.name}</h2>
          <p>পদ: {employee.designation}</p>
          <p>ইমেইল: {employee.email}</p>
        </div>
      </main>
    </div>
  );
};

export default Employee_dashboard;

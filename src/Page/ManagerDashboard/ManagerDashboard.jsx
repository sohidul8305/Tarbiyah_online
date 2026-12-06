import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(null);

  useEffect(() => {
    const stored =
      localStorage.getItem("manager_auth") ||
      sessionStorage.getItem("manager_auth");

    if (!stored) {
      navigate("/manager-login", { replace: true });
      return;
    }
    try {
      setAuth(JSON.parse(stored));
    } catch {
      localStorage.removeItem("manager_auth");
      sessionStorage.removeItem("manager_auth");
      navigate("/manager-login", { replace: true });
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("manager_auth");
    sessionStorage.removeItem("manager_auth");
    navigate("/manager-login", { replace: true });
  };

  if (!auth) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#004d5a] text-white px-4 sm:px-6 py-3 flex items-center justify-between shadow">
        <div className="flex items-center gap-3">
          <Link to="/" className="bg-white rounded-md px-2 py-1">
            <img src={logo} alt="Tarbiyah logo" className="h-9 w-auto" />
          </Link>
          <h1 className="text-lg sm:text-xl font-bold">Manager Dashboard</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-sm text-teal-100">
            {auth.email}
          </span>
          <button
            onClick={handleLogout}
            className="bg-white text-[#004d5a] font-semibold text-sm px-4 py-2 rounded-lg hover:bg-teal-100 transition"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
          <h2 className="text-xl font-bold text-[#004d5a] mb-2">
            Welcome, Manager
          </h2>
          <p className="text-gray-600">
            You are signed in as{" "}
            <span className="font-semibold">{auth.email}</span>.
          </p>
          <p className="text-gray-500 text-sm mt-1">
            Dashboard content will appear here.
          </p>
        </div>
      </main>
    </div>
  );
};

export default ManagerDashboard;

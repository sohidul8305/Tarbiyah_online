import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

const API = (import.meta.env.VITE_API_URL || "http://localhost:5010").replace(
  /\/+$/,
  "",
);
export const TOKEN_KEY = "manager_token";

const ManagerLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const t =
      localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    if (t) navigate("/manager-dashboard", { replace: true });
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      let res;
      try {
        res = await fetch(`${API}/api/manager/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });
      } catch {
        throw new Error(`Cannot reach server (${API}). Is backend running?`);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) throw new Error("Invalid email or password.");
        if (res.status === 404)
          throw new Error(
            "Login API not found. Mount managerRoutes in backend/index.js.",
          );
        throw new Error(data.message || `Server error (${res.status})`);
      }
      if (!data.token) throw new Error("No token received.");

      const store = remember ? localStorage : sessionStorage;
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      store.setItem(TOKEN_KEY, data.token);
      navigate("/manager-dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="lg:hidden bg-[#004d5a] py-3 px-4 flex justify-between items-center">
        <Link to="/" className="bg-white rounded-md px-2 py-1">
          <img src={logo} alt="Tarbiyah" className="h-9 w-auto" />
        </Link>
        <Link to="/" className="text-white text-sm hover:text-teal-200">
          ← Home
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8">
            <div className="text-center mb-6">
              <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#004d5a]/10 flex items-center justify-center">
                <svg
                  className="w-7 h-7 text-[#004d5a]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-[#004d5a]">
                Manager Login
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Sign in to access your dashboard
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@tarbiyahonline.com"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 pr-16 text-sm focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-[#004d5a]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-[#004d5a]"
                />
                Remember me
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white font-bold py-3 rounded-lg shadow-md disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Log In"}
              </button>
            </form>

            <p className="mt-4 text-xs text-center text-gray-400">
              Demo: <b>manager@tarbiyahonline.com</b> / <b>manager123</b>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerLogin;

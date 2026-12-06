import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

// ============================================
// 🔐 HARDCODED MANAGER CREDENTIALS
// Email: Tarbiyahmanager@gmail.com
// Password: Tarbiyah12#$%^G
// ============================================
const MANAGER_EMAIL = "Tarbiyahmanager@gmail.com";
const MANAGER_PASSWORD = "Tarbiyah12#$%^G";

// ===== password strength =====
function getPasswordStrength(pwd) {
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[a-z]/.test(pwd)) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 2)
    return {
      label: "Weak",
      color: "bg-red-500",
      text: "text-red-600",
      width: "33%",
    };
  if (score <= 4)
    return {
      label: "Medium",
      color: "bg-yellow-500",
      text: "text-yellow-600",
      width: "66%",
    };
  return {
    label: "Strong",
    color: "bg-green-500",
    text: "text-green-600",
    width: "100%",
  };
}

const ManagerLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();

    // ===== validation =====
    if (!trimmedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      // ===== সরাসরি compare (case-insensitive email) =====
      const emailOk = trimmedEmail === MANAGER_EMAIL.toLowerCase();
      const passOk = password === MANAGER_PASSWORD;

      if (!emailOk || !passOk) {
        setError("Invalid email or password.");
        return;
      }

      // ===== session save =====
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(
        "manager_auth",
        JSON.stringify({ email: MANAGER_EMAIL, ts: Date.now() }),
      );

      // ===== ✅ Manager Dashboard এ redirect =====
      navigate("/manager-dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Mobile top bar */}
      <div className="lg:hidden bg-[#004d5a] py-3 px-4 flex justify-between items-center">
        <Link to="/" className="bg-white rounded-md px-2 py-1">
          <img src={logo} alt="Tarbiyah logo" className="h-9 w-auto" />
        </Link>
        <Link to="/" className="text-white text-sm hover:text-teal-200">
          ← Home
        </Link>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 lg:py-0">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8">
            <div className="text-center mb-6 sm:mb-8">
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
              <h2 className="text-2xl sm:text-3xl font-bold text-[#004d5a]">
                Manager Login
              </h2>
              <p className="text-gray-500 text-sm sm:text-base mt-1">
                Sign in to access your dashboard
              </p>
            </div>

            {error && (
              <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={120}
                  placeholder="manager@tarbiyah.com"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#006b7a] focus:border-transparent transition"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    maxLength={128}
                    placeholder="Enter your password"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 pr-16 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#006b7a] focus:border-transparent transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-[#004d5a] hover:text-[#006b7a]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                {password && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${strength.color} transition-all duration-300`}
                        style={{ width: strength.width }}
                      />
                    </div>
                    <p
                      className={`text-xs mt-1 font-semibold ${strength.text}`}
                    >
                      Password strength: {strength.label}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 accent-[#004d5a]"
                  />
                  Remember me
                </label>
                <Link
                  to="/support"
                  className="text-[#006b7a] font-semibold hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white font-bold py-3 rounded-lg shadow-md hover:shadow-lg hover:from-[#003842] hover:to-[#004d5a] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? "Signing in..." : "Log In"}
              </button>
            </form>
          </div>

          <p className="hidden lg:block text-center mt-6">
            <Link to="/" className="text-sm text-gray-500 hover:text-[#004d5a]">
              ← Back to Home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ManagerLogin;

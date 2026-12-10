import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../image/Logo-tarbiyah-Online-Academy.png";

// 🔐 আপাতত hardcoded chairman password (পরে backend এ যোগ করবেন)
const CHAIRMAN_PASSWORD = "TOMChairman26#$!";

const Chairman_login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // 🔑 Manager auth endpoint ব্যবহার করুন
      const res = await fetch(
        "https://api.tarbiyahonline.com/api/manager/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed");

      // 🔑 manager_token নামে store করুন (dashboard এটা-ই পড়বে)
      localStorage.setItem("manager_token", data.token);
      navigate("/chairman-dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    // ✅ শুধু এই একটা password সঠিক হলে login হবে
    if (password !== CHAIRMAN_PASSWORD) {
      setError("Invalid credentials");
      setLoading(false);
      return;
    }

    // Login সফল — chairman token + auth সেভ
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(
      "chairman_token",
      "chairman-hardcoded-" + Date.now(), // placeholder token
    );
    storage.setItem(
      "chairman_auth",
      JSON.stringify({ email: trimmedEmail, ts: Date.now() }),
    );

    // 👉 সরাসরি chairman dashboard-এ
    navigate("/chairman-dashboard", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="lg:hidden bg-[#004d5a] py-3 px-4 flex justify-between items-center">
        <Link to="/" className="bg-white rounded-md px-2 py-1">
          <img src={logo} alt="Tarbiyah logo" className="h-9 w-auto" />
        </Link>
        <Link to="/" className="text-white text-sm hover:text-teal-200">
          ← Home
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 lg:py-0">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8">
            <div className="text-center mb-6 sm:mb-8">
              <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-[#004d5a]/10 flex items-center justify-center">
                {/* Crown icon — Chairman */}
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
                    d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#004d5a]">
                Chairman Login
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
                  placeholder="chairman@tarbiyah.com"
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

export default Chairman_login;

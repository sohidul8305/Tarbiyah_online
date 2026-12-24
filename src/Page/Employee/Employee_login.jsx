import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import Footer from "../../Components/Navbar/Footer/Footer";
import { useLanguage } from "../../context/useLanguage";

const API = import.meta.env.VITE_API_URL || "https://api.tarbiyahonline.com";

const text = {
  title: { en: "Employee Login", bn: "কর্মী লগইন" },
  subtitle: {
    en: "Sign in to your dashboard",
    bn: "আপনার ড্যাশবোর্ডে প্রবেশ করুন",
  },
  welcome: { en: "Tarbiyah Employee Portal", bn: "তারবিয়াহ কর্মী পোর্টাল" },
  intro: {
    en: "One secure place for all members of our team.",
    bn: "আমাদের টিমের সকল সদস্যের জন্য একটি নিরাপদ ঠিকানা।",
  },
  email: { en: "Email", bn: "ইমেইল" },
  password: { en: "Password", bn: "পাসওয়ার্ড" },
  passwordHint: { en: "Enter your password", bn: "আপনার পাসওয়ার্ড লিখুন" },
  show: { en: "Show", bn: "দেখুন" },
  hide: { en: "Hide", bn: "লুকান" },
  login: { en: "Log In", bn: "লগইন" },
  wait: { en: "Please wait...", bn: "অপেক্ষা করুন..." },
  forgot: { en: "Forgot password?", bn: "পাসওয়ার্ড ভুলে গেছেন?" },
  wrong: {
    en: "Incorrect email or password",
    bn: "ইমেইল বা পাসওয়ার্ড ঠিক নেই",
  },
  failed: {
    en: "Could not log in. Please try again later.",
    bn: "লগইন করা যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
  },
};

const inputClass =
  "w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-[#006b7a] focus:ring-2 focus:ring-[#006b7a]/30";

const Employee_login = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [errorKey, setErrorKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (localStorage.getItem("employeeToken")) {
    return <Navigate to="/employee-dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorKey("");
    setBusy(true);
    const { email, password } = e.target.elements;
    try {
      const res = await fetch(`${API}/api/employee/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.value, password: password.value }),
      });
      if (!res.ok) {
        setErrorKey(res.status === 401 ? "wrong" : "failed");
        return;
      }
      const data = await res.json();
      localStorage.setItem("employeeToken", data.token);
      navigate("/employee-dashboard", { replace: true });
    } catch {
      setErrorKey("failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-teal-50 via-white to-teal-100">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-14">
        <div className="w-full max-w-md lg:max-w-4xl grid lg:grid-cols-2 overflow-hidden rounded-2xl bg-white shadow-2xl">
          {/* বাম পাশ শুধু বড় স্ক্রিনে */}
          <div className="hidden lg:flex flex-col justify-center gap-4 bg-gradient-to-br from-[#004d5a] to-[#006b7a] p-10 text-white">
            <h2 className="text-3xl font-bold leading-snug">
              {t(text.welcome)}
            </h2>
            <p className="text-teal-100">{t(text.intro)}</p>
            <div className="mt-2 h-1 w-16 rounded bg-yellow-500" />
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-5">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#004d5a]">
                {t(text.title)}
              </h1>
              <p className="mt-1 text-sm text-gray-500">{t(text.subtitle)}</p>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">
                {t(text.email)}
              </span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                required
                className={inputClass}
              />
            </label>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-semibold text-gray-700"
              >
                {t(text.password)}
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder={t(text.passwordHint)}
                  required
                  className={`${inputClass} pr-20`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-[#006b7a]"
                >
                  {t(showPassword ? text.hide : text.show)}
                </button>
              </div>
            </div>

            {errorKey && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700"
              >
                {t(text[errorKey])}
              </p>
            )}

            <div className="text-right">
              <Link
                to="/employee-forgot-password"
                className="text-sm font-semibold text-[#006b7a] hover:underline"
              >
                {t(text.forgot)}
              </Link>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#004d5a] py-3 font-bold text-white transition hover:bg-[#003842] disabled:opacity-60"
            >
              {t(busy ? text.wait : text.login)}
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Employee_login;

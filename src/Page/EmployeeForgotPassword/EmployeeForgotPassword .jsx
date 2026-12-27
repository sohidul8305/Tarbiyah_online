import React, { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import Footer from "../../Components/Navbar/Footer/Footer";
import { useLanguage } from "../../context/useLanguage";

const API = import.meta.env.VITE_API_URL || "https://api.tarbiyahonline.com";

const text = {
  title: { en: "Reset Password", bn: "পাসওয়ার্ড রিসেট" },
  emailStep: {
    en: "Enter your email to get a code",
    bn: "কোড পেতে আপনার ইমেইল দিন",
  },
  codeSent: {
    en: "If the account exists, a code has been emailed to you",
    bn: "অ্যাকাউন্ট থাকলে ইমেইলে কোড পাঠানো হয়েছে",
  },
  email: { en: "Email", bn: "ইমেইল" },
  code: { en: "6-digit code", bn: "৬ ডিজিটের কোড" },
  newPw: {
    en: "New password (at least 6 characters)",
    bn: "নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)",
  },
  confirm: { en: "Confirm new password", bn: "নতুন পাসওয়ার্ড আবার লিখুন" },
  send: { en: "Send Code", bn: "কোড পাঠান" },
  reset: { en: "Change Password", bn: "পাসওয়ার্ড পরিবর্তন করুন" },
  resend: {
    en: "Resend code (after 1 minute)",
    bn: "কোড আবার পাঠান (১ মিনিট পর)",
  },
  wait: { en: "Please wait...", bn: "অপেক্ষা করুন..." },
  done: {
    en: "Your password has been changed",
    bn: "পাসওয়ার্ড পরিবর্তন হয়েছে",
  },
  back: { en: "Back to Login", bn: "লগইনে ফিরে যান" },
  mismatch: { en: "Passwords do not match", bn: "পাসওয়ার্ড মিলছে না" },
  badCode: {
    en: "The code is wrong or has expired",
    bn: "কোড ভুল বা মেয়াদ শেষ",
  },
  mailFailed: {
    en: "The email could not be sent. Please contact the admin.",
    bn: "ইমেইল পাঠানো যাচ্ছে না। অ্যাডমিনের সাথে যোগাযোগ করুন।",
  },
  failed: {
    en: "Something went wrong. Please try again later.",
    bn: "সমস্যা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
  },
};

const inputClass =
  "w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none transition focus:border-[#006b7a] focus:ring-2 focus:ring-[#006b7a]/30";

const Field = ({ label, ...props }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-semibold text-gray-700">
      {label}
    </span>
    <input required className={inputClass} {...props} />
  </label>
);

const EmployeeForgotPassword = () => {
  const { t } = useLanguage();
  const [step, setStep] = useState("email"); // email → code → done
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState("");

  const post = async (url, body, next, badKey) => {
    setErrorKey("");
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/employee${url}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const mailError = res.status === 502 || res.status === 503;
        setErrorKey(
          res.status === 400 ? badKey : mailError ? "mailFailed" : "failed",
        );
        return;
      }
      if (next === "done") localStorage.removeItem("employeeToken");
      setStep(next);
    } catch {
      setErrorKey("failed");
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () => post("/forgot-password", { email }, "code", "failed");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (step === "email") return sendCode();
    if (password !== confirm) return setErrorKey("mismatch");
    post(
      "/reset-password",
      { email, otp, newPassword: password },
      "done",
      "badCode",
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-teal-50 via-white to-teal-100">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-14">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-10 shadow-2xl space-y-5"
        >
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#004d5a]">
              {t(text.title)}
            </h1>
            {step !== "done" && (
              <p className="mt-1 text-sm text-gray-500">
                {t(step === "email" ? text.emailStep : text.codeSent)}
              </p>
            )}
          </div>

          {step === "email" && (
            <Field
              label={t(text.email)}
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}

          {step === "code" && (
            <>
              <Field
                label={t(text.code)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              />
              <Field
                label={t(text.newPw)}
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Field
                label={t(text.confirm)}
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </>
          )}

          {step === "done" && (
            <p className="rounded-lg bg-green-50 px-4 py-3 text-center text-green-700">
              {t(text.done)}
            </p>
          )}

          {errorKey && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700"
            >
              {t(text[errorKey])}
            </p>
          )}

          {step !== "done" && (
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#004d5a] py-3 font-bold text-white transition hover:bg-[#003842] disabled:opacity-60"
            >
              {t(busy ? text.wait : step === "email" ? text.send : text.reset)}
            </button>
          )}

          {step === "code" && (
            <button
              type="button"
              onClick={sendCode}
              disabled={busy}
              className="w-full text-sm text-[#006b7a] hover:underline"
            >
              {t(text.resend)}
            </button>
          )}

          <Link
            to="/employee-login"
            replace
            className="block text-center text-sm font-semibold text-[#006b7a] hover:underline"
          >
            {t(text.back)}
          </Link>
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default EmployeeForgotPassword;

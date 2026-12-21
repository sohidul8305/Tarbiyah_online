import React, { useState, useRef } from "react";
import { useLanguage } from "../../context/useLanguage";

const DARK = "#0f3d38";
const GOLD = "#b8892b";
// ফাইলের উপরে (DARK/GOLD এর নিচে)
const API = "https://api.tarbiyahonline.com".replace(/\/+$/, "");
const Complaint_box = () => {
  const { t } = useLanguage();
  const formRef = useRef(null);

  const initialForm = {
    type: "obijog",
    role: "",
    name: "",
    studentId: "",
    employeeId: "",
    department: "",
    rating: 0,
    message: "",
    anonymous: false,
  };

  const [hoverRating, setHoverRating] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const isEmployee = form.role === "employee";

  // ফর্ম টাইপ (Feedback / অভিযোগ / পরামর্শ)
  const types = [
    { key: "feedback", label: t({ en: "Feedback", bn: "ফিডব্যাক" }) },
    { key: "obijog", label: t({ en: "Complaint", bn: "অভিযোগ" }) },
    { key: "poramorsho", label: t({ en: "Suggestion", bn: "পরামর্শ" }) },
  ];

  // আপনি কে?
  const roles = [
    { key: "student", label: t({ en: "Student", bn: "বর্তমান শিক্ষার্থী" }) },
    { key: "guardian", label: t({ en: "Guardian", bn: "অভিভাবক" }) },
    {
      key: "alumni",
      label: t({ en: "Former Student", bn: "সাবেক শিক্ষার্থী" }),
    },
    { key: "wellwisher", label: t({ en: "Well-wisher", bn: "শুভাকাঙ্ক্ষী" }) },
    { key: "employee", label: t({ en: "Employee", bn: "কর্মচারী" }) },
  ];

  // নেভবারের ৪টি ডিপার্টমেন্ট
  const departments = [
    {
      key: "diploma",
      label: t({
        en: "Diploma in Islamic Studies",
        bn: "ডিপ্লোমা ইন ইসলামিক স্টাডিজ",
      }),
    },
    {
      key: "alemiah",
      label: t({
        en: "Tarbiyah Allimiyah",
        bn: "তারবিয়াহ আলেমিয়াহ প্রোগ্রাম",
      }),
    },
    {
      key: "kids",
      label: t({
        en: "Tarbiyah Quran Studies",
        bn: "তারবিয়াহ স্টাডিজ ফর কিডস",
      }),
    },
    {
      key: "quran",
      label: t({ en: "Quran for Elder", bn: "কুরআন ফর এল্ডারস" }),
    },
  ];

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleAnonymous = (e) => {
    const checked = e.target.checked;
    setForm((prev) => ({
      ...prev,
      anonymous: checked,
      // নাম ও আইডি গোপন রাখলে ফিল্ড খালি হয়ে যাবে
      name: checked ? "" : prev.name,
      studentId: checked ? "" : prev.studentId,
      employeeId: checked ? "" : prev.employeeId,
    }));
    setErrors((prev) => ({
      ...prev,
      name: undefined,
      studentId: undefined,
      employeeId: undefined,
    }));
  };

  const validate = () => {
    const err = {};
    const required = t({
      en: "This field is required",
      bn: "এই ঘরটি পূরণ করা আবশ্যক",
    });
    if (!form.role) err.role = required;
    if (!form.anonymous) {
      if (!form.name.trim()) err.name = required;
      if (isEmployee) {
        if (!form.employeeId.trim()) err.employeeId = required;
      } else if (!form.studentId.trim()) err.studentId = required;
    }
    if (!isEmployee && !form.department) err.department = required;
    if (!form.message.trim()) err.message = required;
    return err;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch(`${API}/api/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          // অ্যানোনিমাস হলে নাম/আইডি ফাঁকা পাঠাই
          name: form.anonymous ? "" : form.name.trim(),
          studentId: form.anonymous || isEmployee ? "" : form.studentId.trim(),
          employeeId:
            form.anonymous || !isEmployee ? "" : form.employeeId.trim(),
          department: isEmployee ? "" : form.department,
          rating: isEmployee ? 0 : form.rating,
          message: form.message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Failed to submit");
      setSubmitted(true);
      setForm(initialForm);
    } catch (error) {
      setErrors({
        submit: error.message || "Something went wrong. Try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const inputBase =
    "w-full border rounded-md px-3 py-2.5 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#b8892b]/60 focus:border-[#b8892b] disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed";
  const border = (field) =>
    errors[field] ? "border-red-400" : "border-gray-300";
  const labelCls = "block text-sm font-semibold mb-1.5";

  const patternStyle = {
    backgroundColor: DARK,
    backgroundImage:
      "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.05) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(184,137,43,0.10) 0, transparent 45%)",
  };

  const arabicFont = {
    fontFamily: "'Amiri', 'Scheherazade New', 'Traditional Arabic', serif",
  };

  return (
    <div className="min-h-screen bg-[#f1f5f3] text-gray-800 overflow-x-hidden">
      {/* Hero */}
      <section
        style={patternStyle}
        className="text-white text-center px-4 py-12 sm:py-16 lg:py-20"
      >
        <div className="max-w-3xl mx-auto">
          <p className="text-xs sm:text-sm text-yellow-200/80 mb-2">
            {t({
              en: "The Messenger of Allah (peace be upon him) said",
              bn: "রাসূলুল্লাহ ﷺ বলেছেন",
            })}
          </p>
          <h1
            dir="rtl"
            style={{ ...arabicFont, color: "#f3dc9a" }}
            className="text-4xl sm:text-5xl md:text-6xl leading-relaxed"
          >
            الدِّينُ النَّصِيحَةُ
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 mb-6">
            {t({ en: "— Sahih Muslim", bn: "— সহীহ মুসলিম" })}
          </p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4">
            {t({
              en: "Your Opinion Is Our Opportunity to Learn",
              bn: "আপনার মতামত আমাদের শেখার সুযোগ",
            })}
          </h2>
          <p className="text-sm sm:text-base text-gray-200 leading-relaxed max-w-2xl mx-auto mb-7">
            {t({
              en: "Share any feedback, complaint or suggestion about our classes, teachers or services. We read every message with care and work to improve.",
              bn: "আমাদের ক্লাস, শিক্ষক বা সেবা সম্পর্কে যেকোনো ফিডব্যাক, অভিযোগ বা পরামর্শ জানান। আমরা প্রতিটি বার্তা গুরুত্বের সাথে পড়ি এবং উন্নতির চেষ্টা করি।",
            })}
          </p>
          <button
            onClick={scrollToForm}
            style={{ backgroundColor: GOLD }}
            className="text-white font-bold px-6 py-2.5 rounded-md text-sm hover:brightness-110 transition"
          >
            {t({ en: "Share Your Opinion", bn: "মতামত জানান" })}
          </button>
        </div>
      </section>

      {/* কেন আপনার কথা দ*/}
      <section className="px-4 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div>
            <h3
              style={{ color: DARK }}
              className="text-xl sm:text-2xl font-bold mb-3"
            >
              {t({
                en: "Why We Need to Hear You",
                bn: "কেন আপনার কথা আমাদের দরকার",
              })}
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-3">
              {t({
                en: "Our students, guardians and well-wishers see things we may miss. Your honest words help us fix problems early and keep our standard high.",
                bn: "আমাদের শিক্ষার্থী, অভিভাবক ও শুভাকাঙ্ক্ষীরা এমন অনেক কিছু দেখেন যা আমাদের চোখ এড়িয়ে যেতে পারে। আপনার সৎ মতামত আমাদের সমস্যা দ্রুত সমাধান করতে এবং মান ধরে রাখতে সাহায্য করে।",
              })}
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              {t({
                en: "If you prefer, you can keep your name and ID hidden. Your message will still reach us.",
                bn: "চাইলে আপনি নাম ও আইডি গোপন রাখতে পারেন। তবুও আপনার বার্তা আমাদের কাছে পৌঁছাবে।",
              })}
            </p>
          </div>

          <div className="space-y-4">
            <div style={{ borderColor: GOLD }} className="border-l-2 pl-4">
              <p
                dir="rtl"
                style={arabicFont}
                className="text-xl sm:text-2xl text-[#0f3d38] mb-1"
              >
                وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
              </p>
              <p className="text-xs sm:text-sm text-gray-600">
                {t({
                  en: "Help one another in righteousness and piety. (Surah Al-Ma'idah 5:2)",
                  bn: "তোমরা সৎকর্ম ও তাকওয়ার কাজে একে অপরকে সহযোগিতা করো। (সূরা মায়িদাহ ৫:২)",
                })}
              </p>
            </div>
            <div style={{ borderColor: GOLD }} className="border-l-2 pl-4">
              <p
                dir="rtl"
                style={arabicFont}
                className="text-xl sm:text-2xl text-[#0f3d38] mb-1"
              >
                وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ
              </p>
              <p className="text-xs sm:text-sm text-gray-600">
                {t({
                  en: "And advise one another to truth and to patience. (Surah Al-Asr 103:3)",
                  bn: "এবং একে অপরকে সত্যের উপদেশ দেয় ও ধৈর্যের উপদেশ দেয়। (সূরা আসর ১০৩:৩)",
                })}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* তিনভাবে জানাতে পারেন */}
      <section className="bg-white border-y border-gray-200 px-4 py-10 sm:py-12">
        <div className="max-w-4xl mx-auto">
          <h3
            style={{ color: DARK }}
            className="text-xl sm:text-2xl font-bold mb-6"
          >
            {t({
              en: "You Can Reach Us in Three Ways",
              bn: "তিনভাবে আপনি জানাতে পারেন",
            })}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 sm:divide-x sm:divide-gray-200">
            {[
              {
                title: t({ en: "Feedback", bn: "ফিডব্যাক" }),
                text: t({
                  en: "Tell us what you liked or what felt good about our service.",
                  bn: "আমাদের সেবার কোন বিষয়টি ভালো লেগেছে বা ভালো লাগেনি তা জানান।",
                }),
              },
              {
                title: t({ en: "Complaint", bn: "অভিযোগ" }),
                text: t({
                  en: "Report a problem so that we can look into it and fix it.",
                  bn: "কোনো সমস্যা হলে জানান, আমরা তা খতিয়ে দেখে সমাধান করব।",
                }),
              },
              {
                title: t({ en: "Suggestion", bn: "পরামর্শ" }),
                text: t({
                  en: "Share an idea that can help us serve you better.",
                  bn: "নতুন কোনো ভালো আইডিয়া থাকলে আমাদের সাথে শেয়ার করুন।",
                }),
              },
            ].map((item) => (
              <div key={item.title} className="sm:px-6 first:sm:pl-0">
                <h4 style={{ color: DARK }} className="font-bold mb-1">
                  {item.title}
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* হাদীস ব্যান্ড */}
      <section
        style={patternStyle}
        className="text-white text-center px-4 py-8"
      >
        <p
          dir="rtl"
          style={{ ...arabicFont, color: "#f3dc9a" }}
          className="text-2xl sm:text-3xl mb-2"
        >
          الْمُؤْمِنُ مِرْآةُ الْمُؤْمِنِ
        </p>
        <p className="text-xs sm:text-sm text-gray-200">
          {t({
            en: "A believer is a mirror to a believer. (Abu Dawud)",
            bn: "একজন মুমিন আরেকজন মুমিনের আয়নাস্বরূপ। (আবু দাউদ)",
          })}
        </p>
      </section>

      {/* ফর্ম */}
      <section
        ref={formRef}
        id="complaint-form"
        className="px-4 py-10 sm:py-14 scroll-mt-20"
      >
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-6">
            <h3
              style={{ color: DARK }}
              className="text-xl sm:text-2xl font-bold"
            >
              {t({ en: "Write Your Opinion", bn: "আপনার মতামত লিখুন" })}
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {t({
                en: "Please fill in the form below carefully.",
                bn: "নিচের ফর্মটি যত্ন সহকারে পূরণ করুন।",
              })}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 sm:p-6">
            {submitted ? (
              <div className="text-center py-10">
                <div
                  style={{ backgroundColor: DARK }}
                  className="w-14 h-14 rounded-full text-white flex items-center justify-center text-2xl mx-auto mb-4"
                >
                  ✓
                </div>
                <h4 style={{ color: DARK }} className="text-lg font-bold mb-2">
                  {t({
                    en: "Thank you! Jazakumullahu khayran.",
                    bn: "ধন্যবাদ! জাযাকুমুল্লাহু খাইরান।",
                  })}
                </h4>
                <p className="text-sm text-gray-600 mb-5">
                  {t({
                    en: "Your message has been received. We will review it soon.",
                    bn: "আপনার বার্তা আমরা পেয়েছি। শীঘ্রই এটি পর্যালোচনা করা হবে।",
                  })}
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  style={{ backgroundColor: DARK }}
                  className="text-white text-sm font-bold px-5 py-2 rounded-md hover:brightness-125 transition"
                >
                  {t({ en: "Send Another", bn: "আরেকটি পাঠান" })}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* টাইপ */}
                <div>
                  <span style={{ color: DARK }} className={labelCls}>
                    {t({
                      en: "What would you like to share?",
                      bn: "আপনি কী জানাতে চান?",
                    })}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {types.map((ty) => (
                      <button
                        type="button"
                        key={ty.key}
                        onClick={() => setForm((p) => ({ ...p, type: ty.key }))}
                        style={
                          form.type === ty.key ? { backgroundColor: DARK } : {}
                        }
                        className={`px-4 py-1.5 rounded-full text-sm border transition ${
                          form.type === ty.key
                            ? "text-white border-transparent font-semibold"
                            : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100"
                        }`}
                      >
                        {ty.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1. আপনি কে */}
                <div>
                  <label
                    htmlFor="role"
                    style={{ color: DARK }}
                    className={labelCls}
                  >
                    {t({ en: "Who are you?", bn: "আপনি কে?" })}
                  </label>
                  <select
                    id="role"
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    className={`${inputBase} ${border("role")}`}
                  >
                    <option value="">
                      {t({ en: "Select one", bn: "নির্বাচন করুন" })}
                    </option>
                    {roles.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  {errors.role && (
                    <p className="text-xs text-red-500 mt-1">{errors.role}</p>
                  )}
                </div>

                {/* 2 & 3. নাম ও স্টুডেন্ট আইডি */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="name"
                      style={{ color: DARK }}
                      className={labelCls}
                    >
                      {t({ en: "Your Name", bn: "আপনার নাম" })}
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={handleChange}
                      disabled={form.anonymous}
                      placeholder={
                        form.anonymous ? t({ en: "Hidden", bn: "গোপন" }) : ""
                      }
                      className={`${inputBase} ${border("name")}`}
                    />
                    {errors.name && (
                      <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                    )}
                  </div>
                  {isEmployee ? (
                    <div>
                      <label
                        htmlFor="employeeId"
                        style={{ color: DARK }}
                        className={labelCls}
                      >
                        {t({
                          en: "Your Employee ID",
                          bn: "আপনার এমপ্লয়ি আইডি",
                        })}
                      </label>
                      <input
                        id="employeeId"
                        name="employeeId"
                        type="text"
                        value={form.employeeId}
                        onChange={handleChange}
                        disabled={form.anonymous}
                        placeholder={
                          form.anonymous ? t({ en: "Hidden", bn: "গোপন" }) : ""
                        }
                        className={`${inputBase} ${border("employeeId")}`}
                      />
                      {errors.employeeId && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.employeeId}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="studentId"
                        style={{ color: DARK }}
                        className={labelCls}
                      >
                        {t({
                          en: "Your Student ID",
                          bn: "আপনার স্টুডেন্ট আইডি",
                        })}
                      </label>
                      <input
                        id="studentId"
                        name="studentId"
                        type="text"
                        value={form.studentId}
                        onChange={handleChange}
                        disabled={form.anonymous}
                        placeholder={
                          form.anonymous ? t({ en: "Hidden", bn: "গোপন" }) : ""
                        }
                        className={`${inputBase} ${border("studentId")}`}
                      />
                      {errors.studentId && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.studentId}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {!isEmployee && (
                  <>
                    {/* 4. ডিপার্টমেন্ট */}
                    <div>
                      <label
                        htmlFor="department"
                        style={{ color: DARK }}
                        className={labelCls}
                      >
                        {t({
                          en: "Select Department",
                          bn: "ডিপার্টমেন্ট নির্বাচন করুন",
                        })}
                      </label>
                      <select
                        id="department"
                        name="department"
                        value={form.department}
                        onChange={handleChange}
                        className={`${inputBase} ${border("department")}`}
                      >
                        <option value="">
                          {t({
                            en: "Select department",
                            bn: "ডিপার্টমেন্ট নির্বাচন করুন",
                          })}
                        </option>
                        {departments.map((d) => (
                          <option key={d.key} value={d.key}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                      {errors.department && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.department}
                        </p>
                      )}
                    </div>

                    {/* রেটিং / রিভিউ (ঐচ্ছিক) */}
                    <div>
                      <span style={{ color: DARK }} className={labelCls}>
                        {t({
                          en: "How was your overall experience?",
                          bn: "সামগ্রিক অভিজ্ঞতা কেমন?",
                        })}{" "}
                        <span className="text-xs font-normal text-gray-400">
                          {t({ en: "(optional)", bn: "(ঐচ্ছিক)" })}
                        </span>
                      </span>
                      <div
                        className="flex items-center gap-1"
                        onMouseLeave={() => setHoverRating(0)}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            aria-label={`${star} star`}
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                rating: p.rating === star ? 0 : star,
                              }))
                            }
                            onMouseEnter={() => setHoverRating(star)}
                            style={{
                              color:
                                star <= (hoverRating || form.rating)
                                  ? GOLD
                                  : "#d1d5db",
                            }}
                            className="text-3xl leading-none transition-transform hover:scale-110 focus:outline-none"
                          >
                            ★
                          </button>
                        ))}
                        {form.rating > 0 && (
                          <span className="ml-2 text-sm text-gray-500">
                            {form.rating}/5
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* 5. বার্তা */}
                <div>
                  <label
                    htmlFor="message"
                    style={{ color: DARK }}
                    className={labelCls}
                  >
                    {t({
                      en: "Write what you want to say",
                      bn: "আপনার বার্তা যা বলতে চান লিখুন",
                    })}
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={5}
                    value={form.message}
                    onChange={handleChange}
                    placeholder={t({
                      en: "Write here...",
                      bn: "এখানে লিখুন...",
                    })}
                    className={`${inputBase} ${border("message")} resize-y`}
                  />
                  {errors.message && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.message}
                    </p>
                  )}
                </div>

                {/* সম্মতি: নাম  আইডি গোপন */}
                <label className="flex items-start gap-2 cursor-pointer text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.anonymous}
                    onChange={handleAnonymous}
                    className="mt-1 h-4 w-4 accent-[#0f3d38]"
                  />
                  <span>
                    {t({
                      en: "I agree to keep my name and ID hidden (anonymous).",
                      bn: "আমি সম্মত, আমার নাম ও আইডি গোপন রাখা হোক।",
                    })}
                  </span>
                </label>
                {errors.submit && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded">
                    {errors.submit}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  style={{ backgroundColor: DARK }}
                  className="w-full text-white font-bold py-3 rounded-md text-sm hover:brightness-125 transition disabled:opacity-60"
                >
                  {loading
                    ? t({ en: "Sending...", bn: "পাঠানো হচ্ছে..." })
                    : t({ en: "Submit", bn: "মতামত পাঠান" })}
                </button>

                <p className="text-[11px] sm:text-xs text-gray-500 text-center">
                  {t({
                    en: "Your message is kept confidential and used only to improve our services.",
                    bn: "আপনার বার্তা গোপন রাখা হবে এবং শুধু সেবার মান উন্নয়নে ব্যবহৃত হবে।",
                  })}
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Complaint_box;

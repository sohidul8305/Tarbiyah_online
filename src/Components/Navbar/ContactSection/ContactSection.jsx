import React, { useState } from "react";
import { Globe, BookOpen, GraduationCap, Users } from "lucide-react";
import { useLanguage } from "../../../context/useLanguage"; // আপনার সঠিক পাথ অনুযায়ী এটি ঠিক করে নিবেন

const API = "https://api.tarbiyahonline.com";
const EMPTY = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
  website: "",
};

const ContactSection = () => {
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const res = await fetch(`${API}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult({
          ok: false,
          text:
            data.message ||
            t({ en: "Submission failed", bn: "জমা দেওয়া যায়নি" }),
        });
        return;
      }
      setForm(EMPTY);
      setResult({
        ok: true,
        text: t({
          en: "Thank you! We will contact you soon.",
          bn: "ধন্যবাদ! আমরা শীঘ্রই যোগাযোগ করব।",
        }),
      });
    } catch {
      setResult({
        ok: false,
        text: t({
          en: "Network problem. Please try again.",
          bn: "নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।",
        }),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-[#1a5f7a] py-20 px-6 text-white overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12">
        {/* বাম পাশের ফিচার লিস্ট */}
        <div className="grid grid-cols-2 gap-10 w-full md:w-1/2">
          {[
            {
              icon: <Globe size={32} />,
              label: t({ en: "LEARN ANYWHERE", bn: "যেকোনো জায়গায় শিখুন" }),
            },
            {
              icon: <BookOpen size={32} />,
              label: t({ en: "DIPLOMA COURSE", bn: "ডিপ্লোমা কোর্স" }),
            },
            {
              icon: <GraduationCap size={32} />,
              label: t({
                en: "CERTIFICATE COURSES",
                bn: "সার্টিফিকেট কোর্সসমূহ",
              }),
            },
            {
              icon: <Users size={32} />,
              label: t({ en: "SKILLED TEACHERS", bn: "দক্ষ শিক্ষকবৃন্দ" }),
            },
          ].map((item, index) => (
            <div
              key={index}
              className="flex flex-col items-center text-center space-y-3"
            >
              <div className="bg-white/10 p-4 rounded-full">{item.icon}</div>
              <span className="font-bold tracking-wider text-sm">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* ডান পাশের আর্চ স্টাইল কন্টাক্ট ফর্ম */}
        <div className="w-full md:w-1/3 relative">
          {/* আর্চ ডিজাইন */}
          <div className="border-t-8 border-l-8 border-r-8 border-white/80 rounded-t-[100px] min-h-96 p-8 relative">
            {/* ফর্ম ফিল্ড */}
            <form onSubmit={handleSubmit} className="space-y-6 mt-10">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  {t({ en: "Your Name", bn: "আপনার নাম" })}
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={set("name")}
                  placeholder={t({ en: "FIRST NAME", bn: "প্রথম নাম" })}
                  className="w-full p-2 bg-white text-black rounded"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  {t({ en: "Email *", bn: "ইমেইল *" })}
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={set("email")}
                  placeholder={t({ en: "EMAIL ADDRESS", bn: "ইমেইল ঠিকানা" })}
                  className="w-full p-2 bg-white text-black rounded"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  {t({ en: "Mobile Number *", bn: "মোবাইল নম্বর *" })}
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={set("phone")}
                  placeholder="(+880) 1*********"
                  className="w-full p-2 bg-white text-black rounded"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">
                  {t({ en: "Your Message", bn: "আপনার বার্তা" })}
                </label>
                <textarea
                  rows={4}
                  maxLength={3000}
                  value={form.message}
                  onChange={set("message")}
                  placeholder={t({
                    en: "Write your message here...",
                    bn: "আপনার বার্তা এখানে লিখুন...",
                  })}
                  className="w-full p-2 bg-white text-black rounded resize-y"
                />
              </div>
              {/* bot ধরার লুকানো ঘর */}
              <input
                type="text"
                name="website"
                value={form.website}
                onChange={set("website")}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              {result && (
                <p
                  role="status"
                  className={`text-sm font-semibold ${result.ok ? "text-green-200" : "text-red-200"}`}
                >
                  {result.text}
                </p>
              )}
              <button
                type="submit"
                disabled={sending}
                className="bg-[#00acc1] hover:bg-[#008ba3] px-6 py-2 rounded font-bold uppercase transition disabled:opacity-60"
              >
                {sending
                  ? t({ en: "Sending...", bn: "পাঠানো হচ্ছে..." })
                  : t({ en: "Submit Form", bn: "ফর্ম জমা দিন" })}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;

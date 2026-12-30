import React from "react";
// আপনার প্রজেক্টে hook ফাইলটা যেখানে আছে সেই path
import { useLanguage } from "../../context/useLanguage";

const SITE = "https://tarbiyahlifestyle.com";
const shopUrl = (category) =>
  `${SITE}/shop?category=${encodeURIComponent(category)}`;

/* ================= DATA ================= */
const groups = [
  {
    title: { en: "Islamic Fashion", bn: "ইসলামিক পোশাক" },
    text: {
      en: "Modest and elegant wear for every occasion",
      bn: "প্রতিটি মুহূর্তের জন্য শালীন ও রুচিশীল পোশাক",
    },
    items: [
      { category: "Jubbah", icon: "👘", en: "Jubbah", bn: "জুব্বা" },
      { category: "Tupi", icon: "🧢", en: "Tupi", bn: "টুপি" },
      { category: "Panjabi", icon: "👔", en: "Panjabi", bn: "পাঞ্জাবি" },
      {
        category: "Hijab",
        icon: "🧕",
        en: "Hijab & Abaya",
        bn: "হিজাব ও আবায়া",
      },
    ],
  },
  {
    title: { en: "Fragrance", bn: "সুগন্ধি" },
    text: {
      en: "Let a pleasant scent stay with you",
      bn: "সুন্দর ঘ্রাণ থাকুক আপনার সঙ্গী",
    },
    items: [
      { category: "Attar", icon: "🏺", en: "Attar", bn: "আতর" },
      { category: "Perfume", icon: "✨", en: "Perfume", bn: "পারফিউম" },
      {
        category: "Body Spray",
        icon: "💨",
        en: "Body Spray",
        bn: "বডি স্প্রে",
      },
      { category: "Oud", icon: "🪵", en: "Oud & Musk", bn: "উদ ও মাস্ক" },
    ],
  },
  {
    title: { en: "Food", bn: "খাবার" },
    text: {
      en: "Favourites for your family table",
      bn: "পরিবারের জন্য পছন্দের খাবার",
    },
    items: [
      {
        category: "Dates",
        icon: "🌴",
        en: "Premium Dates",
        bn: "প্রিমিয়াম খেজুর",
      },
      {
        category: "Honey",
        icon: "🍯",
        en: "Honey & Olive Oil",
        bn: "মধু ও অলিভ অয়েল",
      },
      { category: "Zamzam", icon: "💧", en: "Zamzam Water", bn: "জমজমের পানি" },
      {
        category: "Halal Sweets",
        icon: "🍬",
        en: "Halal Sweets",
        bn: "হালাল মিষ্টি",
      },
      {
        category: "Islamic Snacks",
        icon: "🥨",
        en: "Islamic Snacks",
        bn: "ইসলামিক স্ন্যাকস",
      },
      { category: "Ghee", icon: "🧈", en: "Ghee & Butter", bn: "ঘি ও মাখন" },
      {
        category: "Spices",
        icon: "🌿",
        en: "Spices & Herbs",
        bn: "মশলা ও ভেষজ",
      },
    ],
  },
];

const books = [
  {
    path: "/course/diploma/book",
    en: "Diploma in Islamic Studies",
    bn: "ডিপ্লোমা ইন ইসলামিক স্টাডিজ",
  },
  {
    path: "/course/allimiyah/book",
    en: "Alimiyah Program",
    bn: "আলিমিয়াহ প্রোগ্রাম",
  },
  {
    path: "/course/quranstudis/book",
    en: "Tarbiyah Quran Studies",
    bn: "তারবিয়াহ কুরআন স্টাডিজ",
  },
  {
    path: "/course/quranelders/book",
    en: "Quran for Elders",
    bn: "কুরআন ফর এল্ডারস",
  },
  { path: "/islamic/book", en: "Islamic Books", bn: "ইসলামিক বই" },
];

const perks = [
  {
    icon: "🚚",
    title: { en: "Free Shipping", bn: "ফ্রি শিপিং" },
    text: { en: "On orders over ৳2000", bn: "৳২০০০ এর বেশি অর্ডারে" },
  },
  {
    icon: "🎁",
    title: { en: "Pre-Order Offer", bn: "প্রি-অর্ডার অফার" },
    text: { en: "5% off on pre-orders", bn: "প্রি-অর্ডারে ৫% ছাড়" },
  },
  {
    icon: "📦",
    title: { en: "Order Tracking", bn: "অর্ডার ট্র্যাকিং" },
    text: { en: "Follow your parcel online", bn: "অনলাইনে পার্সেলের খোঁজ নিন" },
  },
];

/* ================= HELPERS ================= */
const ExternalLink = ({ href, className, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={className}
  >
    {children}
  </a>
);

/* ================= PAGE ================= */
const Tarbiyah_online = () => {
  const { t } = useLanguage();

  return (
    <div className="bg-gray-50 overflow-x-hidden">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-[#003842] via-[#004d5a] to-[#006b7a] text-white overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-teal-300/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-amber-400/10 blur-2xl" />

        <div className="relative max-w-7xl mx-auto px-4 py-14 sm:py-20 lg:py-28 text-center">
          <span className="inline-block px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs sm:text-sm font-semibold text-teal-100">
            🛍️{" "}
            {t({
              en: "Our Own E-commerce Store",
              bn: "আমাদের নিজস্ব ই-কমার্স",
            })}
          </span>
          <h1 className="mt-5 text-3xl sm:text-4xl lg:text-6xl font-extrabold leading-tight">
            Tarbiyah Life Style
          </h1>
          <p className="mt-3 text-lg sm:text-2xl font-semibold text-amber-300">
            {t({
              en: "Live beautifully, the Sunnah way",
              bn: "সুন্নাহর ছোঁয়ায় সাজুক জীবন",
            })}
          </p>
          <p className="max-w-2xl mx-auto mt-4 text-sm sm:text-base text-teal-50/90">
            {t({
              en: "Islamic fashion, fragrance, food and books, all from Tarbiyah's own online shop.",
              bn: "ইসলামিক পোশাক, সুগন্ধি, খাবার ও বই — সবকিছু তারবিয়াহর নিজস্ব অনলাইন শপে।",
            })}
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
            <ExternalLink
              href={SITE}
              className="px-8 py-3.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 font-bold shadow-lg hover:shadow-amber-500/40 hover:scale-105 transition"
            >
              {t({ en: "Visit Our Shop →", bn: "আমাদের শপে যান →" })}
            </ExternalLink>
            <ExternalLink
              href={`${SITE}/preorder`}
              className="px-8 py-3.5 rounded-full bg-white text-[#004d5a] font-bold hover:scale-105 transition"
            >
              🎁 {t({ en: "Pre-Order, 5% Off", bn: "প্রি-অর্ডারে ৫% ছাড়" })}
            </ExternalLink>
          </div>
          <p className="mt-5 text-xs sm:text-sm text-teal-200 break-all">
            tarbiyahlifestyle.com
          </p>
        </div>
      </section>

      {/* Perks */}
      <section className="max-w-7xl mx-auto px-4 -mt-6 relative">
        <div className="grid sm:grid-cols-3 gap-3">
          {perks.map((perk) => (
            <div
              key={perk.title.en}
              className="flex items-center gap-4 bg-white rounded-2xl shadow-md p-4"
            >
              <span className="text-3xl" aria-hidden="true">
                {perk.icon}
              </span>
              <div>
                <p className="font-bold text-[#004d5a]">{t(perk.title)}</p>
                <p className="text-xs text-gray-500">{t(perk.text)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-12 lg:py-16 space-y-12 lg:space-y-16">
        {/* Categories */}
        {groups.map((group) => (
          <section key={group.title.en}>
            <div className="text-center mb-6">
              <h2 className="text-2xl lg:text-3xl font-extrabold text-[#003842]">
                {t(group.title)}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{t(group.text)}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
              {group.items.map((item) => (
                <ExternalLink
                  key={item.category}
                  href={shopUrl(item.category)}
                  className="group w-[calc(50%-0.375rem)] sm:w-44 lg:w-56 bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 text-center hover:border-teal-300 hover:shadow-xl hover:-translate-y-1 transition duration-300"
                >
                  <span
                    className="mx-auto flex items-center justify-center w-16 h-16 rounded-full bg-teal-50 text-3xl group-hover:scale-110 transition"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <p className="mt-3 text-sm sm:text-base font-bold text-gray-800">
                    {t(item)}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-teal-600">
                    {t({ en: "Shop now →", bn: "এখনই কিনুন →" })}
                  </p>
                </ExternalLink>
              ))}
            </div>
          </section>
        ))}

        {/* Books */}
        <section>
          <h2 className="text-center text-2xl lg:text-3xl font-extrabold text-[#003842] mb-6">
            📚 {t({ en: "Books", bn: "বই" })}
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {books.map((book) => (
              <ExternalLink
                key={book.path}
                href={`${SITE}${book.path}`}
                className="w-full sm:w-[calc(50%-0.375rem)] lg:w-[calc(33.333%-0.5rem)] flex items-center justify-between gap-3 bg-white rounded-2xl border border-gray-100 px-5 py-4 text-sm font-semibold text-gray-700 hover:text-[#004d5a] hover:border-teal-300 hover:shadow-md transition"
              >
                <span>{t(book)}</span>
                <span aria-hidden="true">→</span>
              </ExternalLink>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="rounded-3xl bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white px-5 py-10 lg:py-14 text-center">
          <h2 className="text-2xl lg:text-3xl font-extrabold">
            {t({ en: "Ready to start shopping?", bn: "কেনাকাটা শুরু করবেন?" })}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-teal-100">
            {t({
              en: "Every purchase keeps you close to the Tarbiyah family.",
              bn: "প্রতিটি কেনাকাটায় থাকুন তারবিয়াহ পরিবারের সাথে।",
            })}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 mt-7">
            <ExternalLink
              href={SITE}
              className="px-8 py-3.5 rounded-full bg-yellow-500 text-black font-bold hover:bg-yellow-400 hover:scale-105 transition"
            >
              {t({ en: "Shop Now", bn: "এখনই কেনাকাটা করুন" })}
            </ExternalLink>
            <ExternalLink
              href={`${SITE}/order-tracking`}
              className="px-8 py-3.5 rounded-full border border-white/40 font-bold hover:bg-white/10 transition"
            >
              {t({ en: "Track Order", bn: "অর্ডার ট্র্যাক করুন" })}
            </ExternalLink>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Tarbiyah_online;

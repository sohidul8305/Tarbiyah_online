import React, { useState, useEffect } from "react";
import { Link } from "react-router";
import SpokenEnglishImg from "../../image/spokingenglish.png";
import SpokenThumbImg from "../../image/Spoking Thumb.png";
import Footer from "../Navbar/Footer/Footer";
import Navbar from "../Navbar/Navbar";
import ShamsImg from "../../image/shamsimage.jpeg";

// Swiper and required modules
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";

import {
  FaArrowLeft,
  FaStar,
  FaChevronDown,
  FaChevronUp,
  FaDownload,
  FaShare,
  FaBookmark,
  FaInfoCircle,
  FaCommentDots,
  FaCheckCircle,
  FaPlayCircle,
  FaCertificate,
  FaUserTie,
} from "react-icons/fa";

// ===================================================
// ✏️ কোর্সের তথ্য: এখানে বসালেই পেজে দেখাবে
// ফাঁকা ("") রাখলে "শীঘ্রই জানানো হবে" দেখাবে বা অংশটি লুকানো থাকবে
// =====================================================
const COURSE_FEE = ""; // যেমন: "3000 TK"
const ADMISSION_FEE = ""; // যেমন: "1000 TK"
const CLASS_START = ""; // যেমন: "১ জানুয়ারি ২০২৭"
const CLASS_TIME = ""; // যেমন: "শনি, সোম, বুধ - রাত ৮টা"
const SEATS = ""; // যেমন: "২০"
const PHONE = ""; // যেমন: "+8801XXXXXXXXX"
const ENROLL_LINK = ""; // ভর্তি ফর্মের পুরো লিংক (https://...)
const ENROLLED = ""; // যেমন: "25"
const LAST_UPDATED = "26/12/2026";
const PROSPECTUS_LINK =
  "https://drive.google.com/file/d/1XJe7hryxzBOhUXd8g7mjvqRpEtroyfs6/view?usp=sharing";
const VIDEO_LINK = ""; // কোর্স পরিচিতি ভিডিও

// এই কোর্সের আসল তথ্য থাকলে যোগ করুন, তখন সেকশন নিজে থেকেই দেখাবে
// image ফাঁকা থাকলে আইকন দেখাবে
const instructors = [
  {
    id: 1,
    name: "Shams Maroof",
    title: { en: "Teacher", bn: "শিক্ষক" },
    subtitle: "TESOL-Certified (Global Language Center, UK), IELTS Score: 7.5",
    image: ShamsImg,
  },
];

// --- Language Hook ---
const useLanguage = () => {
  const [language, setLanguage] = useState(
    () => localStorage.getItem("language") || "en",
  );

  useEffect(() => {
    const handleStorageChange = () => {
      setLanguage(localStorage.getItem("language") || "en");
    };

    window.addEventListener("languageChange", handleStorageChange);
    return () => {
      window.removeEventListener("languageChange", handleStorageChange);
    };
  }, []);

  const t = (translations) => translations[language] || translations["en"];

  return { language, t };
};

// --- ছোট রিইউজেবল অংশ ---
const SectionHeading = ({ children }) => (
  <div className="flex items-center gap-3 mb-6">
    <div className="w-1 h-8 bg-yellow-500 rounded-full shrink-0"></div>
    <h2 className="text-xl sm:text-2xl font-bold text-[#00ADD2]">{children}</h2>
  </div>
);

const EnrollButton = ({ className, children }) =>
  ENROLL_LINK ? (
    <a
      href={ENROLL_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  ) : (
    <Link to="/admission-now" className={className}>
      {children}
    </Link>
  );

const SpokenEnglishKids = () => {
  const { t } = useLanguage();

  const [openUnit, setOpenUnit] = useState(0);
  const [activeTab, setActiveTab] = useState("info");
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "ViewContent",
      course_name: "Spoken English for Kids",
      course_id: "se1",
    });
  }, []);

  const toggleUnit = (index) => setOpenUnit(openUnit === index ? null : index);
  const toggleFaq = (index) => setOpenFaq(openFaq === index ? null : index);

  const tba = t({ en: "To be announced", bn: "শীঘ্রই জানানো হবে" });

  const gains = [
    t({
      en: "Confidence to introduce themselves and speak for one minute in English",
      bn: "ইংরেজিতে নিজের পরিচয় দেওয়া ও এক মিনিট কথা বলার আত্মবিশ্বাস",
    }),
    t({
      en: "Correct pronunciation through phonics and audio practice",
      bn: "ফোনিক্স ও অডিও অনুশীলনের মাধ্যমে শুদ্ধ উচ্চারণ",
    }),
    t({
      en: "200+ new English words and simple grammar",
      bn: "২০০+ নতুন ইংরেজি শব্দ ও সহজ ব্যাকরণ",
    }),
    t({
      en: "24 Du'as, Dhikr and Ayat with meanings",
      bn: "২৪টি দোয়া, জিকির ও আয়াত অর্থসহ",
    }),
    t({
      en: "The six pillars of Iman and five pillars of Islam in simple English",
      bn: "ঈমানের ছয় স্তম্ভ ও ইসলামের পাঁচ স্তম্ভ সহজ ইংরেজিতে",
    }),
    t({
      en: "Ability to say the steps of Wudu and the Salah times in English",
      bn: "ইংরেজিতে অজুর ধাপ ও নামাজের সময় বলতে পারা",
    }),
    t({
      en: "One Sunnah manner in every class",
      bn: "প্রতিটি ক্লাসে একটি করে সুন্নাহর আদব",
    }),
    t({
      en: "Ability to tell the stories of the Prophets in simple English",
      bn: "নবীদের গল্প সহজ ইংরেজিতে বলতে পারা",
    }),
    t({ en: "Fully online course", bn: "সম্পূর্ণ অনলাইন কোর্স" }),
    t({
      en: "Live classes, home practice and audio tracks",
      bn: "লাইভ ক্লাস, হোম প্র্যাকটিস ও অডিও ট্র্যাক",
    }),
    t({
      en: "Final Show and completion certificate",
      bn: "Final Show ও সমাপনী সনদ",
    }),
  ];

  const audience = [
    t({ en: "Children aged 7–10", bn: "৭–১০ বছর বয়সী শিশু" }),
    t({
      en: "Children who know the English alphabet (prior English is not required)",
      bn: "ইংরেজি বর্ণমালা চেনে এমন শিশু (আগে থেকে ইংরেজি জানা বাধ্যতামূলক নয়)",
    }),
    t({
      en: "Parents who want their child to learn English in an Islamic environment",
      bn: "যেসব অভিভাবক ইসলামি পরিবেশে সন্তানকে ইংরেজি শেখাতে চান",
    }),
    t({
      en: "Children who feel shy or afraid to speak English",
      bn: "যেসব শিশু ইংরেজি বলতে লজ্জা বা ভয় পায়",
    }),
    t({
      en: "Parents who want English lessons without music or inappropriate content",
      bn: "যেসব অভিভাবক গান-বাজনা ও অনুপযুক্ত বিষয় ছাড়া ইংরেজি শেখাতে চান",
    }),
  ];

  const materials = [
    [
      t({ en: "3 live classes per week", bn: "সপ্তাহে ৩টি লাইভ ক্লাস" }),
      t({
        en: "Weekly vocabulary test & Unit check",
        bn: "সাপ্তাহিক শব্দ পরীক্ষা ও Unit check",
      }),
    ],
    [
      t({ en: "Each class 90 minutes", bn: "প্রতিটি ক্লাস ৯০ মিনিটের" }),
      t({
        en: "Mid-course review, Speaking assessment & Final Show",
        bn: "Mid-course review, Speaking assessment ও Final Show",
      }),
    ],
    [
      t({
        en: "24 live classes in total (36 hours)",
        bn: "মোট ২৪টি লাইভ ক্লাস (৩৬ ঘণ্টা)",
      }),
      t({
        en: "107-page colour Student's Book with Bangla instructions",
        bn: "বাংলা নির্দেশনাসহ ১০৭ পৃষ্ঠার রঙিন Student’s Book",
      }),
    ],
    [
      t({
        en: "102 audio tracks for home practice (no instruments)",
        bn: "বাসায় চর্চার জন্য ১০২টি অডিও ট্র্যাক (বাদ্যযন্ত্রবিহীন)",
      }),
      t({
        en: "Picture Dictionary & Answer Key",
        bn: "Picture Dictionary ও Answer Key",
      }),
    ],
    [
      t({
        en: "Daily Adab & Du'a Tracker",
        bn: "Daily Adab ও Du’a Tracker",
      }),
      t({
        en: "Parent guide with a 10–15 minute daily home routine",
        bn: "প্রতিদিন ১০–১৫ মিনিটের ঘরের রুটিনসহ অভিভাবক গাইড",
      }),
    ],
    [
      t({ en: "8-week course", bn: "৮ সপ্তাহের কোর্স" }),
      t({ en: "Certificate of Completion", bn: "Certificate of Completion" }),
    ],
  ];

  const units = [
    {
      title: "Assalamu Alaikum, Friends!",
      topics: t({
        en: "Salam, name, age, numbers, colours",
        bn: "সালাম, নাম, বয়স, সংখ্যা, রং",
      }),
    },
    {
      title: "My Family and Home",
      topics: t({ en: "Family, home, animals", bn: "পরিবার, ঘর, প্রাণী" }),
    },
    {
      title: "The Six Pillars of Iman",
      topics: t({ en: "The six pillars of faith", bn: "ঈমানের ছয় স্তম্ভ" }),
    },
    {
      title: "The Five Pillars of Islam",
      topics: t({
        en: "Five pillars, Salah times, Wudu, Ramadan words",
        bn: "ইসলামের পাঁচ স্তম্ভ, নামাজের সময়, অজু, রমজানের শব্দ",
      }),
    },
    {
      title: "Good Muslim Manners",
      topics: t({ en: "Beautiful manners (Adab)", bn: "সুন্দর আদব" }),
    },
    {
      title: "Quran Stories (1)",
      topics: t({
        en: "Adam, Nuh and Ibrahim (AS)",
        bn: "আদম, নুহ ও ইবরাহিম (আ.)",
      }),
    },
    {
      title: "Quran Stories (2)",
      topics: t({
        en: "Yunus, Musa and Sulaiman (AS)",
        bn: "ইউনুস, মূসা ও সুলাইমান (আ.)",
      }),
    },
    {
      title: "Our Prophet ﷺ and Eid",
      topics: t({
        en: "Our Prophet ﷺ and Eid, with the Final Show",
        bn: "নবীজি ﷺ ও ঈদ, সঙ্গে Final Show",
      }),
    },
  ];

  const requirements = [
    [t({ en: "Age", bn: "বয়স" }), t({ en: "7–10 years", bn: "৭–১০ বছর" })],
    [
      t({ en: "Prior Knowledge", bn: "পূর্ব জ্ঞান" }),
      t({
        en: "Recognising the English alphabet is enough",
        bn: "ইংরেজি বর্ণমালা চেনা থাকলেই হবে",
      }),
    ],
    [
      t({ en: "Batch Size", bn: "ব্যাচের আকার" }),
      t({ en: "Small batch of 12–20", bn: "ছোট ব্যাচ (১২–২০ জন)" }),
    ],
  ];

  const fees = [
    [t({ en: "Course Fee", bn: "কোর্স ফি" }), COURSE_FEE],
    [t({ en: "Admission Fee", bn: "ভর্তি ফি" }), ADMISSION_FEE],
    [t({ en: "Class Starts", bn: "ক্লাস শুরু" }), CLASS_START],
    [t({ en: "Days & Time", bn: "দিন ও সময়" }), CLASS_TIME],
    [t({ en: "Seats", bn: "আসন সংখ্যা" }), SEATS],
  ];

  const whyFeatures = [
    t({ en: "Child-friendly teachers", bn: "শিশুবান্ধব শিক্ষক" }),
    t({
      en: "Fear-free learning, where mistakes are welcome",
      bn: "ভয়হীন শেখার পরিবেশ, যেখানে ভুল করা দোষের নয়",
    }),
    t({
      en: "Islamic values in every lesson",
      bn: "প্রতিটি পাঠে ইসলামি মূল্যবোধ",
    }),
    t({
      en: "No music or inappropriate content",
      bn: "গান-বাজনা ও অনুপযুক্ত বিষয় নেই",
    }),
    t({
      en: "Small batches, so every child gets to speak",
      bn: "ছোট ব্যাচ (১২–২০ জন), যাতে প্রত্যেক শিশু কথা বলার সুযোগ পায়",
    }),
    t({
      en: "Weekly progress message for parents",
      bn: "অভিভাবকের জন্য সাপ্তাহিক প্রগ্রেস মেসেজ",
    }),
    t({
      en: "Safe online space with a Child Safeguarding policy",
      bn: "Child Safeguarding নীতিমালাসহ নিরাপদ অনলাইন পরিবেশ",
    }),
    t({ en: "Final Show and certificate", bn: "Final Show ও সনদ" }),
  ];

  const testimonials = [
    {
      id: 1,
      name: "Sabikun Nahar",
      designation: "STUDENT ID: TDIS25B1128, BATCH: 11",
      quote:
        "আলহামদুলিল্লাহ জীবনে অনেক ক্লাস করেছি কিন্তু কুরআন শিক্ষার জন্য আমার মনে হয় আজকের ক্লাস টা বেস্ট। যারা জেন হন নি প্লিজ তাড়াতাড়ি জেন হন। অনেক গুরুত্বপূর্ণ আলোচনা হচ্ছে আলহামদুলিল্লাহ।",
      image:
        "https://i.ibb.co.com/wZ84kzn4/hijab-woman-no-face-photo-avatar-free-vector.jpg",
    },
    {
      id: 2,
      name: "আহলিয়া হাসান",
      designation: "STUDENT ID: TDIS24B8008, BATCH: 08",
      quote:
        "শায়খ প্রফেসর মোখতার স্যারের ভিডিওর মাধ্যমে। তারপর আমার মেয়েকে কুরআন ফর কিডস এ দিয়েছি। এখন আমার ছয় বছরের পাখিটা সহি শুদ্ধ করে কুরআন পড়তে পারে আলহামদুলিল্লাহ।। এবং সারাদিন একবার এই আয়াত একবার ওই আয়াত আনমনেই বলতে থাকে আলহামদুলিল্লাহ আলহামদুলিল্লাহ। এমনকি ওর সামনে কেউ তেলাওয়াত করতে গেলে তার ভুলও ধরে। আলহামদুলিল্লাহ অনেক অনেক দোয়া এবং ভালোবাসা এই প্রতিষ্ঠানের জন্য।",
      image:
        "https://i.ibb.co.com/wZ84kzn4/hijab-woman-no-face-photo-avatar-free-vector.jpg",
    },
    {
      id: 3,
      name: "Mehedi Hasan",
      designation: "STUDENT ID: TDIS23B6056, BATCH: 5&6",
      quote:
        "আসসালামু আলাইকুম। আমার বাচ্চার ৯ বছর আলিমিয়ান ফর কিডস বেসিক কোর্সটি সম্পন্ন করেছে। তাই আমি চাচ্ছি দ্বিতীয় কোর্সে একটু তাড়াতাড়ি ভর্তি করতে। আমাকে এ ব্যাপারে সাহায্য করবেন দয়া করে। ছয় মাসের কোর্সের মাধ্যমে এতটা উপকৃত হব আমি কখনো ভাবি নি আস্থা ছিল আপনাদের প্রতিষ্ঠানের উপর। আমরা ছাচ্ছি পরবর্তী কোর্সগুলো যদি ওদের কথা চিন্তা করে আপনারা কোনো কোর্সের উদ্যোগ নেন তাহলে আমরা উপকৃত হব।",
      image:
        "https://i.ibb.co.com/gZv5KDDx/images-q-tbn-ANd9-Gc-Tge-GIm6kq-Fp3x-NYHpqsl89ua-z2-JOR-Gy-XIYu-Gy-THG3-Q-s-10.jpg",
    },
    {
      id: 4,
      name: "MST SONEA KHATUN",
      designation: "STUDENT ID: TDIS25B1128, BATCH: 11",
      quote:
        "আমার সবগুলোই ভালো লেগেছে। কারণ, দ্বীন পালনের ক্ষেত্রে প্রত্যেকটাই সমান জরুরি। নির্দিষ্ট কোন একটাকে বাদ দিলে বা কম পছন্দের মনে করলে, কোর্সটি যেন অসম্পূর্ণ থেকে যাবে।",
      image:
        "https://i.ibb.co.com/wZ84kzn4/hijab-woman-no-face-photo-avatar-free-vector.jpg",
    },
    {
      id: 5,
      name: "MEHEDI HASAN",
      designation: "STUDENT ID: TDIS24B8008, BATCH: 08",
      quote:
        "চলমান সেমিস্টারে আমার সবচেয়ে ভালো লেগেছে সিরাহ কোর্সটি। এই কোর্সে মহানবী হযরত মুহাম্মদ (সা.) এর জীবন ও চরিত্র সম্পর্কে গভীরভাবে জানতে পেরেছি। তাঁর ধৈর্য, ন্যায়বিচার, দাওয়াতি পদ্ধতি ও নৈতিকতা আমার জীবনে অনুপ্রেরণা জুগিয়েছে। এ কারণে সিরাহ কোর্সটি আমার কাছে সবচেয়ে প্রিয়।",
      image:
        "https://i.ibb.co.com/gZv5KDDx/images-q-tbn-ANd9-Gc-Tge-GIm6kq-Fp3x-NYHpqsl89ua-z2-JOR-Gy-XIYu-Gy-THG3-Q-s-10.jpg",
    },
    {
      id: 6,
      name: "TAHMINA TARIN",
      designation: "STUDENT ID: TDIS23B6056, BATCH: 5&6",
      quote:
        "লাস্ট সেমিস্টার এ আমার সবচেয়ে ভালো লেগেছে কমপারেটিভ রিলিজিওন। উস্তাদ ডঃ আবু বকর যাকারিয়া এতো সুন্দর করে ভেঙ্গে ভেঙ্গে দ্বীন, ধর্ম, রিলিজিওন এর পার্থক্য এবং বিভিন্ন ধর্মগুলো এতো নিখুঁত ভাবে উপস্থাপন করেছেন যে আমাদের মন এবং মস্তিষ্কে তা গভীরভাবে গেথে গিয়েছে। আলহামদুলিল্লাহ। আমি শ্রদ্ধেয় উস্তাদগণের দীর্ঘায়ু কামনা করছি। পাশাপাশি তারবিয়া একাডেমি কে ধন্যবাদ জানাবো আমাদের জন্য এতো সুন্দর, ওয়েল অর্গানাইজড একটা কোর্স করার সুযোগ করে দেওয়ার জন্য। জাযাকুমুল্লাহ খাইরান।",
      image:
        "https://i.ibb.co.com/wZ84kzn4/hijab-woman-no-face-photo-avatar-free-vector.jpg",
    },
  ];

  const videoGallery = [
    {
      id: 1,
      title: t({ en: "Video 1", bn: "ভিডিও ১" }),
      thumbnail: "https://img.youtube.com/vi/qVdTFluIAT8/hqdefault.jpg",
      url: "https://youtu.be/qVdTFluIAT8?si=_qUSIGh0Ql4OndeB",
    },
    {
      id: 2,
      title: t({ en: "Video 2", bn: "ভিডিও ২" }),
      thumbnail: "https://img.youtube.com/vi/mgvGPEpZLVU/hqdefault.jpg",
      url: "https://youtu.be/mgvGPEpZLVU?si=cK_MmNmn3UsXmsTG",
    },
    {
      id: 3,
      title: t({ en: "Video 3", bn: "ভিডিও ৩" }),
      thumbnail: "https://img.youtube.com/vi/D5Ov8e2aDh0/hqdefault.jpg",
      url: "https://youtu.be/D5Ov8e2aDh0?si=9JfmHDwW0NGN_pUo",
    },
    {
      id: 4,
      title: t({ en: "Video 4", bn: "ভিডিও ৪" }),
      thumbnail: "https://img.youtube.com/vi/IqCms2QFZr0/hqdefault.jpg",
      url: "https://youtu.be/IqCms2QFZr0?si=xyYARWcerxeitdxp",
    },
    {
      id: 5,
      title: t({ en: "Video 5", bn: "ভিডিও ৫" }),
      thumbnail: "https://img.youtube.com/vi/I1ibIcH35k4/hqdefault.jpg",
      url: "https://youtu.be/I1ibIcH35k4?si=l2qVJZCk2qbfOzL6",
    },
    {
      id: 6,
      title: t({ en: "Video 6", bn: "ভিডিও ৬" }),
      thumbnail: "https://img.youtube.com/vi/r0JH4X805mE/hqdefault.jpg",
      url: "https://youtu.be/r0JH4X805mE?si=a0rPF6-t2sXVhELa",
    },
  ];

  const faqs = [
    {
      question: t({
        en: "What is the purpose of this program?",
        bn: "এই প্রোগ্রামের উদ্দেশ্য কী?",
      }),
      answer: t({
        en: "To give children a strong foundation in English listening, speaking, reading and writing, while introducing Iman, the pillars of Islam, Sunnah manners and the stories of the Prophets.",
        bn: "শিশুদের ইংরেজিতে শোনা, বলা, পড়া ও লেখার একটি শক্ত ভিত্তি দেওয়া এবং একই সঙ্গে ঈমান, ইসলামের স্তম্ভ, সুন্নাহর আদব ও নবীদের গল্পের সাথে পরিচয় করানো।",
      }),
    },
    {
      question: t({
        en: "What age group can enroll?",
        bn: "কত বছর বয়সী শিশুরা ভর্তি হতে পারবে?",
      }),
      answer: t({
        en: "Children aged 7–10. Recognising the English alphabet is enough; no other experience is needed.",
        bn: "৭–১০ বছর বয়সী শিশুরা। ইংরেজি বর্ণমালা চেনা থাকলেই হবে, আগে থেকে অন্য কোনো অভিজ্ঞতা লাগবে না।",
      }),
    },
    {
      question: t({
        en: "What will be taught in this program?",
        bn: "এই প্রোগ্রামে কী কী শেখানো হবে?",
      }),
      answer: t({
        en: "English vocabulary, simple grammar, phonics, listening, speaking and reading. Islamic topics include the six pillars of Iman, five pillars of Islam, Adab, Du'a and stories of the Prophets from the Qur'an.",
        bn: "ইংরেজি শব্দভান্ডার, সহজ ব্যাকরণ, ফোনিক্স, শোনা, বলা ও পড়া। ইসলামি বিষয়ের মধ্যে আছে ঈমানের ছয় স্তম্ভ, ইসলামের পাঁচ স্তম্ভ, আদব, দোয়া এবং কুরআনের নবীদের গল্প।",
      }),
    },
    {
      question: t({
        en: "Why should parents choose Tarbiyah?",
        bn: "অভিভাবকরা কেন তারবিয়াহ বেছে নেবেন?",
      }),
      answer: t({
        en: "Because children learn English from child-friendly teachers in a safe Islamic environment, without music or inappropriate content, and parents are part of the learning.",
        bn: "কারণ এখানে শিশু নিরাপদ ইসলামি পরিবেশে, গান-বাজনা ও অনুপযুক্ত বিষয় ছাড়া, শিশুবান্ধব শিক্ষকদের কাছে ইংরেজি শেখে এবং অভিভাবকও শেখার অংশ হন।",
      }),
    },
    {
      question: t({
        en: "How long is the course?",
        bn: "কোর্সের মেয়াদ কত?",
      }),
      answer: t({
        en: "8 weeks with 3 classes per week. Each class is 90 minutes: 24 classes, or 36 hours of live lessons.",
        bn: "৮ সপ্তাহ, সপ্তাহে ৩টি ক্লাস। প্রতিটি ক্লাস ৯০ মিনিটের। মোট ২৪টি ক্লাস, অর্থাৎ ৩৬ ঘণ্টা লাইভ ক্লাস।",
      }),
    },
    {
      question: t({
        en: "What will my child achieve?",
        bn: "কোর্স শেষে শিশু কী অর্জন করবে?",
      }),
      answer: t({
        en: "Your child will be able to introduce themselves in English, present for 1–2 minutes at the Final Show, use simple sentences and know 24 Du'as with meanings.",
        bn: "শিশু ইংরেজিতে নিজের পরিচয় দিতে পারবে, Final Show-তে ১–২ মিনিট ইংরেজিতে উপস্থাপন করতে পারবে, সহজ বাক্য ব্যবহার করতে পারবে এবং ২৪টি দোয়া অর্থসহ জানবে।",
      }),
    },
    {
      question: t({
        en: "Will a certificate be given?",
        bn: "কোর্স শেষে কি সনদ দেওয়া হবে?",
      }),
      answer: t({
        en: "Yes. Students with at least 80% attendance who complete at least 6 Unit checks, take two Speaking assessments and present at the Final Show receive the Certificate of Completion.",
        bn: "জি। যারা ন্যূনতম ৮০% ক্লাসে উপস্থিত থাকবে, কমপক্ষে ৬টি Unit check সম্পন্ন করবে, দুইটি Speaking assessment-এ অংশ নেবে এবং Final Show-তে উপস্থাপনা করবে, তারা Certificate of Completion পাবে।",
      }),
    },
    {
      question: t({
        en: "Will my child speak fluent English in 8 weeks?",
        bn: "৮ সপ্তাহে কি আমার সন্তান সাবলীল ইংরেজি বলতে পারবে?",
      }),
      answer: t({
        en: "No. A child does not become fluent in 36 hours. The goal is to build a strong foundation and the courage to speak English.",
        bn: "না। ৩৬ ঘণ্টায় শিশু সাবলীল হয়ে যায় না। লক্ষ্য হলো শক্ত ভিত্তি তৈরি করা এবং ইংরেজিতে কথা বলার সাহস জোগানো।",
      }),
    },
  ];

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        alert(t({ en: "Link copied!", bn: "লিংক কপি হয়েছে!" }));
      }
    } catch {
      // ব্যবহারকারী শেয়ার বাতিল করলে কিছু করার দরকার নেই
    }
  };

  const tabClass = (tab) =>
    `flex items-center gap-2 px-1 py-3 border-b-2 transition-all ${
      activeTab === tab
        ? "border-[#002b2b] text-[#002b2b] font-semibold"
        : "border-transparent text-gray-500 hover:text-[#002b2b]"
    }`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Navbar />
      <div className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Back Button */}
          <Link
            to="/course/alemiah"
            className="inline-flex items-center gap-2 text-[#002b2b] hover:text-yellow-600 mb-6 transition-colors group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-medium">
              {t({
                en: "Back to Alimiyah Page",
                bn: "আলিমিয়াহ পেজে ফিরে যান",
              })}
            </span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left Content - 2 Columns */}
            <div className="lg:col-span-2 space-y-6 min-w-0">
              <div>
                {/* Hero Banner */}
                <img
                  src={SpokenEnglishImg}
                  alt="Spoken English for Kids"
                  className="w-full h-44 sm:h-60 md:h-72 object-cover rounded-2xl border border-gray-100"
                />

                {/* Share & Wishlist */}
                <div className="flex items-center gap-4 py-3">
                  <button
                    onClick={handleShare}
                    className="flex items-center gap-2 text-gray-600 hover:text-[#002b2b] transition-colors"
                  >
                    <FaShare className="text-lg" />
                    <span className="font-medium">
                      {t({ en: "Share", bn: "শেয়ার" })}
                    </span>
                  </button>
                  <button className="flex items-center gap-2 text-gray-600 hover:text-[#002b2b] transition-colors">
                    <FaBookmark className="text-lg" />
                    <span className="font-medium">
                      {t({ en: "Wishlist", bn: "উইশলিস্ট" })}
                    </span>
                  </button>
                </div>

                {/* Course Title */}
                <h1 className="text-xl sm:text-2xl font-bold text-[#007a91] mb-1">
                  {t({
                    en: "Tarbiyah: Kids Islamic English Program",
                    bn: "তারবিয়াহ: শিশুদের ইসলামিক ইংরেজি শিক্ষা কার্যক্রম",
                  })}
                </h1>
                <p className="text-gray-600 mb-3">
                  {t({
                    en: "Learn English in the light of Islam",
                    bn: "ইংরেজি শিখুক, ইসলামের আলোয়",
                  })}
                </p>

                {/* মোবাইলে উপরেই ভর্তি বাটন */}
                <EnrollButton className="lg:hidden block text-center bg-[#007a91] text-white font-bold py-3 rounded-xl mb-3">
                  {t({ en: "ENROLL NOW", bn: "এখনই ভর্তি হোন" })}
                </EnrollButton>

                {/* Tabs */}
                <div className="flex items-center gap-6 border-b border-gray-200">
                  <button
                    onClick={() => setActiveTab("info")}
                    className={tabClass("info")}
                  >
                    <FaInfoCircle />
                    <span>{t({ en: "Course Info", bn: "কোর্স তথ্য" })}</span>
                  </button>
                  <button
                    onClick={() => setActiveTab("reviews")}
                    className={tabClass("reviews")}
                  >
                    <FaCommentDots />
                    <span>{t({ en: "Reviews", bn: "রিভিউ" })}</span>
                  </button>
                </div>

                {activeTab === "reviews" && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-xl">
                    <p className="text-gray-500 text-center">
                      {t({
                        en: "No reviews yet. Be the first to review!",
                        bn: "এখনো কোনো রিভিউ নেই। প্রথম রিভিউ দিন!",
                      })}
                    </p>
                  </div>
                )}
              </div>

              {/* ABOUT COURSE */}
              <div className="p-2 sm:p-8">
                <SectionHeading>
                  {t({ en: "ABOUT COURSE", bn: "কোর্স সম্পর্কে" })}
                </SectionHeading>
                <p className="text-gray-700 leading-relaxed text-base sm:text-lg">
                  {t({
                    en: "Tarbiyah Kids Islamic English Program is an eight-week foundation English course from Tarbiyah Online Madrasah for children aged 7–10. Children build basic skills in listening, speaking, reading and writing English, and get to know the six pillars of Iman, the five pillars of Islam, Sunnah manners and the stories of the Prophets in the Qur'an. Every English lesson carries an Islamic lesson, so children grow confident in English without losing their faith and manners. There is no fear here, because making mistakes is part of learning. There is no music or inappropriate content.",
                    bn: "তারবিয়াহ শিশুদের ইসলামিক ইংরেজি শিক্ষা কার্যক্রম হলো তারবিয়াহ অনলাইন মাদ্রাসার ৭–১০ বছর বয়সী শিশুদের জন্য আট সপ্তাহের একটি বুনিয়াদি ইংরেজি কোর্স। এই কোর্সে শিশু ইংরেজিতে শোনা, বলা, পড়া ও লেখার প্রাথমিক দক্ষতা অর্জন করবে। একই সঙ্গে ঈমানের ছয় স্তম্ভ, ইসলামের পাঁচ স্তম্ভ, সুন্নাহর আদব এবং কুরআনের নবীদের গল্পের সাথে পরিচিত হবে। প্রতিটি ইংরেজি পাঠের সঙ্গে একটি ইসলামি শিক্ষা যুক্ত থাকে, তাই শিশু ঈমান ও আদব না হারিয়েই ইংরেজিতে আত্মবিশ্বাসী হয়ে ওঠে। এখানে ভয় নেই, ভুল করা শেখারই অংশ। কোনো গান-বাজনা বা অনুপযুক্ত বিষয়বস্তু নেই।",
                  })}
                </p>
              </div>

              {/* EARN A CERTIFICATE */}
              {/* EARN A CERTIFICATE */}
              <div className="relative overflow-hidden bg-gradient-to-br from-white via-white to-cyan-50 rounded-3xl p-6 sm:p-8 shadow-sm border border-cyan-100">
                <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-6 sm:gap-8">
                  {/* Text */}
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-xl sm:text-2xl font-bold text-[#00ADD2] mb-3">
                      {t({ en: "EARN A CERTIFICATE", bn: "সনদ অর্জন করুন" })}
                    </h3>

                    <p className="text-gray-700 leading-relaxed">
                      {t({
                        en: "Complete the course to receive the",
                        bn: "কোর্স সম্পন্ন করলে পাবেন",
                      })}
                    </p>
                    <p className="text-base sm:text-lg font-bold text-[#002b2b] leading-snug my-2">
                      Certificate of Completion — Kids Islamic English Program
                    </p>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {t({
                        en: "Celebrate your child's first step in learning English.",
                        bn: "সন্তানের ইংরেজি শেখার প্রথম ধাপের এই অর্জনকে উদযাপন করুন।",
                      })}
                    </p>
                  </div>

                  {/* Certificate Icon */}
                  <div className="w-full sm:w-44 h-32 shrink-0 bg-white rounded-2xl border-2 border-yellow-400 p-1.5 shadow-md">
                    <div className="w-full h-full rounded-xl border border-dashed border-yellow-400 bg-yellow-50 flex items-center justify-center">
                      <FaCertificate className="text-5xl text-yellow-500" />
                    </div>
                  </div>
                </div>

                {/* Note */}
                <div className="flex items-start gap-2 mt-5 pt-4 border-t border-cyan-100">
                  <FaInfoCircle className="text-gray-400 text-sm mt-0.5 shrink-0" />
                  <p className="text-gray-500 text-xs leading-relaxed">
                    {t({
                      en: "Note: This is a course completion certificate, not a recognised language proficiency certificate like Cambridge or IELTS.",
                      bn: "বি.দ্র.: এটি কোর্স সমাপ্তির সনদ। এটি Cambridge বা IELTS-এর মতো স্বীকৃত ভাষা-দক্ষতা সনদ নয়।",
                    })}
                  </p>
                </div>
              </div>

              {/* WHAT YOU WILL GAIN */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
                <SectionHeading>
                  {t({
                    en: "WHAT YOUR CHILD WILL GAIN",
                    bn: "যা যা অর্জন করবে",
                  })}
                </SectionHeading>
                <ul className="space-y-3.5">
                  {gains.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-gray-700 leading-relaxed"
                    >
                      <span className="text-emerald-500 font-bold mt-1">✔</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Ready To Apply */}
              <div className="bg-gradient-to-r from-teal-50 to-cyan-50 rounded-3xl p-6 border border-teal-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                <div>
                  <h3 className="text-xl font-bold text-[#002b2b]">
                    {t({
                      en: "Ready To Enroll?",
                      bn: "কোর্সে ভর্তি হতে প্রস্তুত?",
                    })}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    {t({
                      en: "Enroll now and start your child's structured English learning journey.",
                      bn: "এখনই ভর্তি হোন এবং সন্তানের সুসংগঠিত ইংরেজি শেখার যাত্রা শুরু করুন।",
                    })}
                  </p>
                </div>
                <EnrollButton className="shrink-0 bg-[#002b2b] hover:bg-teal-900 text-white font-bold px-6 py-3 rounded-xl shadow-lg transition-all">
                  {t({ en: "Start Now", bn: "এখনই শুরু করুন" })}
                </EnrollButton>
              </div>

              {/* Target Audience */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm">
                <SectionHeading>
                  {t({ en: "Target Audience", bn: "কাদের জন্য" })}
                </SectionHeading>
                <div className="space-y-3">
                  {audience.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl hover:bg-yellow-50 transition-colors"
                    >
                      <span className="text-yellow-500 font-bold text-lg leading-none">
                        »
                      </span>
                      <span className="text-gray-700 text-sm">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Materials Included */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm">
                <SectionHeading>
                  {t({
                    en: "Materials Included",
                    bn: "কোর্সের সাথে যা যা থাকছে",
                  })}
                </SectionHeading>
                <div className="mb-8">
                  <table className="w-full text-left border-collapse text-sm sm:text-base">
                    <tbody className="text-gray-700">
                      {materials.map(([left, right]) => (
                        <tr key={left} className="border-b border-gray-100">
                          <td className="py-3 px-2 sm:px-4 font-semibold w-1/2 align-top">
                            {left}
                          </td>
                          <td className="py-3 px-2 sm:px-4 align-top">
                            {right}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Curriculu */}
                <h3 className="text-xl font-bold text-[#00ADD2] mb-4">
                  {t({ en: "Curriculum", bn: "কোর্স কারিকুলাম" })}
                </h3>
                <div className="space-y-4">
                  {units.map((unit, index) => (
                    <div
                      key={unit.title}
                      className="border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300"
                    >
                      <button
                        onClick={() => toggleUnit(index)}
                        className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 bg-gray-50 hover:bg-gray-100 text-left font-bold text-[#002b2b] transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-yellow-500 shrink-0"></span>
                          {t({
                            en: `Unit ${index + 1}`,
                            bn: `ইউনিট ${(index + 1).toLocaleString("bn-BD")}`,
                          })}
                          : {unit.title}
                        </span>
                        {openUnit === index ? (
                          <FaChevronUp className="text-gray-500 shrink-0" />
                        ) : (
                          <FaChevronDown className="text-gray-500 shrink-0" />
                        )}
                      </button>
                      {openUnit === index && (
                        <div className="p-4 sm:p-5 bg-white border-t border-gray-200 flex items-start gap-2 text-gray-700 text-sm">
                          <span className="text-yellow-500 font-bold">✔</span>
                          <span>{unit.topics}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* ADMISSION REQUIREMENTS */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm">
                <SectionHeading>
                  {t({
                    en: "ADMISSION REQUIREMENTS",
                    bn: "ভর্তির প্রয়োজনীয়তা",
                  })}
                </SectionHeading>
                <table className="w-full text-left border-collapse text-sm sm:text-base">
                  <thead>
                    <tr className="border-b-2 border-gray-200 text-[#002b2b]">
                      <th className="py-3 px-2 sm:px-4 font-bold">
                        {t({ en: "Requirement", bn: "শর্ত" })}
                      </th>
                      <th className="py-3 px-2 sm:px-4 font-bold">
                        {t({ en: "Details", bn: "বিবরণ" })}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-700">
                    {requirements.map(([label, value]) => (
                      <tr key={label} className="border-b border-gray-100">
                        <td className="py-3 px-2 sm:px-4 font-semibold">
                          {label}
                        </td>
                        <td className="py-3 px-2 sm:px-4">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* FEE STRUCTURE */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm">
                <SectionHeading>
                  {t({ en: "FEE STRUCTURE", bn: "ফি কাঠামো" })}
                </SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fees.map(([label, value]) => (
                    <div key={label} className="flex items-start gap-2">
                      <FaCheckCircle className="text-[#00ADD2] text-lg mt-1 shrink-0" />
                      <span className="font-medium text-[#002b2b]">
                        {label}: {value || tba}
                      </span>
                    </div>
                  ))}
                </div>
                {PHONE && (
                  <p className="mt-4 text-[#002b2b] font-medium">
                    {t({ en: "Phone / WhatsApp", bn: "ফোন / WhatsApp" })}:{" "}
                    <a href={`tel:${PHONE}`} className="text-[#00ADD2]">
                      {PHONE}
                    </a>
                  </p>
                )}
              </div>

              {/* 1. Why Tarbiyah */}
              <div className="bg-white text-black rounded-3xl shadow-2xl p-6 md:p-12 border border-gray-100">
                <div className="text-center mb-10">
                  <h2 className="text-2xl md:text-4xl font-bold mb-3 text-[#00ADD2]">
                    {t({
                      en: "Why Tarbiyah Kids Islamic English Program?",
                      bn: "কেন তারবিয়াহ শিশুদের ইসলামিক ইংরেজি শিক্ষা কার্যক্রম?",
                    })}
                  </h2>
                  <div className="w-24 h-1 bg-yellow-400 mx-auto rounded-full"></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  {whyFeatures.map((feature) => (
                    <div
                      key={feature}
                      className="bg-gray-50 border border-gray-200 p-5 rounded-2xl flex items-center gap-4 hover:bg-gray-100 transition-all shadow-md"
                    >
                      <div className="w-12 h-12 rounded-xl bg-yellow-500/25 text-yellow-600 flex items-center justify-center shrink-0 text-xl font-bold">
                        ✓
                      </div>
                      <h3 className="text-base font-semibold text-black">
                        {feature}
                      </h3>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Student & Parent Experiences */}
              <div className="bg-white rounded-3xl p-4 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1 h-8 bg-yellow-500 rounded-full"></div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#00ADD2]">
                    {t({
                      en: "Student & Parent Experiences",
                      bn: "শিক্ষার্থী ও অভিভাবকদের অভিজ্ঞতা",
                    })}
                  </h2>
                </div>
                <p className="text-gray-500 text-sm -mt-3 mb-5">
                  {t({
                    en: "From students and parents of other Tarbiyah courses",
                    bn: "তারবিয়াহর অন্যান্য কোর্সের শিক্ষার্থী ও অভিভাবকদের মতামত",
                  })}
                </p>
                <Swiper
                  modules={[Autoplay, Pagination]}
                  spaceBetween={20}
                  slidesPerView={1}
                  loop={true}
                  autoplay={{
                    delay: 4000,
                    disableOnInteraction: false,
                    reverseDirection: true,
                  }}
                  pagination={{ clickable: true, dynamicBullets: true }}
                  breakpoints={{
                    640: { slidesPerView: 2 },
                    1280: { slidesPerView: 3 },
                  }}
                  className="testimonial-swiper"
                >
                  {testimonials.map((item) => (
                    <SwiperSlide key={item.id}>
                      <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-6 text-center border border-gray-100 shadow-lg hover:shadow-xl transition-all duration-300 h-full">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#002b2b] to-[#004d4d] mx-auto mb-4 flex items-center justify-center text-white text-3xl shadow-md overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex justify-center mb-3">
                          {[...Array(5)].map((_, i) => (
                            <FaStar
                              key={i}
                              className="text-yellow-400 text-sm"
                            />
                          ))}
                        </div>
                        <p className="text-gray-700 text-sm italic leading-relaxed">
                          "{item.quote}"
                        </p>
                        <p className="text-[#002b2b] font-bold mt-3">
                          {item.name}
                        </p>
                        <p className="text-gray-500 text-xs">
                          {item.designation}
                        </p>
                        <div className="mt-3 flex justify-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
                          <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
                          <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
                        </div>
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>

              {/* 3. Video Gallery */}
              <div className="bg-white rounded-3xl p-4 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1 h-8 bg-yellow-500 rounded-full"></div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#00ADD2]">
                    {t({ en: "Video Gallery", bn: "ভিডিও গ্যালারি" })}
                  </h2>
                </div>
                <p className="text-gray-500 text-sm -mt-3 mb-5">
                  {t({
                    en: "Videos from other Tarbiyah programs",
                    bn: "তারবিয়াহর অন্যান্য প্রোগ্রামের ভিডিও",
                  })}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {videoGallery.map((video) => (
                    <a
                      key={video.id}
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-all duration-300"
                    >
                      <div className="relative h-48 bg-gray-200">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                          <div className="w-14 h-14 bg-[#008080] rounded-full flex items-center justify-center shadow-lg text-white transition-transform group-hover:scale-110">
                            <FaPlayCircle className="text-3xl" />
                          </div>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                          <p className="text-white text-sm font-semibold">
                            {video.title}
                          </p>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              {/* 4. FAQ */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm">
                <SectionHeading>
                  {t({ en: "FAQ", bn: "সচরাচর জিজ্ঞাসা" })}
                </SectionHeading>
                <div className="space-y-4">
                  {faqs.map((faq, index) => (
                    <div
                      key={faq.question}
                      className="border border-gray-200 rounded-xl overflow-hidden"
                    >
                      <button
                        onClick={() => toggleFaq(index)}
                        className="w-full flex items-center justify-between gap-3 p-4 bg-gray-50 hover:bg-gray-100 text-left transition-colors"
                      >
                        <span className="font-bold text-[#002b2b]">
                          {index + 1}. {faq.question}
                        </span>
                        {openFaq === index ? (
                          <FaChevronUp className="text-gray-500 shrink-0" />
                        ) : (
                          <FaChevronDown className="text-gray-500 shrink-0" />
                        )}
                      </button>
                      {openFaq === index && (
                        <div className="p-4 bg-white border-t border-gray-200 text-gray-700">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-4 w-full max-w-md mx-auto lg:max-w-none min-w-0">
              {/* Video Thumbnail */}
              <a
                href={VIDEO_LINK || undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="block relative group overflow-hidden rounded-2xl shadow-md"
              >
                <img
                  src={SpokenThumbImg}
                  alt="Spoken English for Kids"
                  className="block w-full h-auto object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center transition-colors group-hover:bg-black/40">
                  <div className="w-12 h-12 bg-[#008080] rounded-full flex items-center justify-center shadow-lg text-white transition-transform group-hover:scale-110">
                    <svg
                      className="w-6 h-6 fill-current translate-x-0.5"
                      viewBox="0 0 24 24"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              </a>

              {/* Enrollment Card */}
              <div className="bg-white rounded-xl p-4 sm:p-6 text-center shadow-sm border border-[#007a91]">
                <h2 className="text-2xl font-bold text-[#007a91] mb-5">
                  {t({ en: "ENROLL NOW", bn: "এখনই নিবন্ধন করুন" })}
                </h2>
                <EnrollButton className="block w-full bg-[#007a91] text-white font-bold py-3 rounded-md hover:opacity-90 transition mb-6">
                  {t({ en: "Enroll Now", bn: "এখনই ভর্তি হোন" })}
                </EnrollButton>
                <a
                  href={PROSPECTUS_LINK || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#003d3d] hover:bg-[#002b2b] text-white font-semibold py-3 rounded-xl shadow flex items-center justify-center gap-2 mb-6 transition-all"
                >
                  <FaDownload />
                  {t({ en: "Prospectus", bn: "প্রসপেক্টাস" })}
                </a>
                <div className="space-y-3 text-left px-1 text-[#002b2b] text-[15px]">
                  {[
                    [
                      t({ en: "Course Level:", bn: "কোর্স লেভেল:" }),
                      t({ en: "Beginner", bn: "প্রাথমিক" }),
                    ],
                    [t({ en: "Enrolled:", bn: "এনরোল্ড:" }), ENROLLED || "—"],
                    [
                      t({ en: "Last Updated:", bn: "শেষ আপডেট:" }),
                      LAST_UPDATED,
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center gap-2">
                      <span className="font-medium">{label}</span>
                      <span className="font-bold">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructors List */}
              <div className="bg-white rounded-3xl">
                <h3 className="text-xl font-bold text-[#002b2b] mb-4 border-b pb-2">
                  {t({ en: "Faculty", bn: "অনুষদ" })}
                </h3>
                <div className="space-y-4">
                  {instructors.map((instructor) => (
                    <div
                      key={instructor.id}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-none"
                    >
                      {instructor.image ? (
                        <img
                          src={instructor.image}
                          alt={instructor.name}
                          className="w-12 h-12 rounded-full object-cover border border-yellow-500 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center border border-yellow-500 shrink-0">
                          <FaUserTie className="text-xl" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-[#002b2b]">
                          {instructor.name}
                        </h4>
                        <p className="text-xs text-gray-600">
                          {t(instructor.title)}
                        </p>
                        {instructor.subtitle && (
                          <p className="text-[11px] text-gray-500">
                            {instructor.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default SpokenEnglishKids;

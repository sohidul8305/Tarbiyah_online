import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";

// সব পদের তালিকা। নিয়োগ দিতে চাইলে সেই পদের open: false কে open: true করুন।
// summary ও requirements নমুনা, সার্কুলার দেওয়ার আগে মিলিয়ে নিন।
const jobs = [
  {
    id: "quran-teacher",
    category: "teaching",
    open: false,
    en: {
      title: "Quran Teacher",
      type: "Part-time",
      location: "Online",
      summary: "Teach Quran recitation with Tajweed.",
      requirements: [
        "Strong command of Tajweed",
        "Teaching experience preferred",
      ],
    },
    bn: {
      title: "কুরআন শিক্ষক",
      type: "খণ্ডকালীন",
      location: "অনলাইন",
      summary: "তাজবিদসহ কুরআন তিলাওয়াত শেখানো।",
      requirements: [
        "তাজবিদে ভালো দক্ষতা",
        "শিক্ষকতার অভিজ্ঞতা থাকলে অগ্রাধিকার",
      ],
    },
  },
  {
    id: "arabic-instructor",
    category: "teaching",
    open: false,
    en: {
      title: "Arabic Language Instructor",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Teach Arabic courses and prepare lessons.",
      requirements: [
        "Degree or Alimiyah in a related field",
        "Ability to prepare lesson plans",
      ],
    },
    bn: {
      title: "আরবি ভাষা প্রশিক্ষক",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "আরবি কোর্স পড়ানো ও পাঠ প্রস্তুত করা।",
      requirements: [
        "সংশ্লিষ্ট বিষয়ে ডিগ্রি বা আলেমিয়াহ",
        "লেসন প্ল্যান তৈরির দক্ষতা",
      ],
    },
  },
  {
    id: "student-support",
    category: "admin",
    open: false,
    en: {
      title: "Student Support Executive",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Help students with admission, schedules and questions.",
      requirements: [
        "Good phone and written communication",
        "Friendly and responsible attitude",
      ],
    },
    bn: {
      title: "স্টুডেন্ট সাপোর্ট এক্সিকিউটিভ",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "ভর্তি, রুটিন ও বিভিন্ন প্রশ্নে শিক্ষার্থীদের সহায়তা।",
      requirements: [
        "ফোনে ও লিখিতভাবে ভালো যোগাযোগ দক্ষতা",
        "আন্তরিক ও দায়িত্বশীল মনোভাব",
      ],
    },
  },
  {
    id: "video-editor",
    category: "media",
    open: false,
    en: {
      title: "Video Editor",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Edit class, promotional and social media videos.",
      requirements: [
        "Skill in Premiere Pro or similar software",
        "Samples of previous work",
      ],
    },
    bn: {
      title: "ভিডিও এডিটর",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "ক্লাস, প্রচারণা ও সোশ্যাল মিডিয়ার ভিডিও এডিট করা।",
      requirements: [
        "Premiere Pro বা সমমানের সফটওয়্যারে দক্ষতা",
        "পূর্বের কাজের নমুনা",
      ],
    },
  },
  {
    id: "web-developer",
    category: "web",
    open: false,
    en: {
      title: "Web Developer",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Build and maintain our website and portals.",
      requirements: [
        "Knowledge of JavaScript and React",
        "Portfolio or project links",
      ],
    },
    bn: {
      title: "ওয়েব ডেভেলপার",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "ওয়েবসাইট ও পোর্টাল তৈরি এবং রক্ষণাবেক্ষণ করা।",
      requirements: [
        "JavaScript ও React এ দক্ষতা",
        "পোর্টফোলিও বা প্রজেক্টের লিংক",
      ],
    },
  },
  {
    id: "office-assistant",
    category: "office",
    open: false,
    en: {
      title: "Office Assistant",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Support daily office work.",
      requirements: [
        "Honest and punctual",
        "Able to follow instructions carefully",
      ],
    },
    bn: {
      title: "অফিস অ্যাসিস্ট্যান্ট",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "অফিসের দৈনন্দিন কাজে সহায়তা করা।",
      requirements: ["সৎ ও সময়নিষ্ঠ", "নির্দেশনা মেনে যত্নসহ কাজ করার দক্ষতা"],
    },
  },
  {
    id: "incharge",
    category: "admin",
    open: false,
    en: {
      title: "Incharge",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Lead the team and oversee daily operations.",
      requirements: [
        "Leadership and management experience",
        "Good communication skills",
      ],
    },
    bn: {
      title: "ইনচার্জ",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "টিম পরিচালনা ও দৈনন্দিন কার্যক্রম তদারকি করা।",
      requirements: ["নেতৃত্ব ও ব্যবস্থাপনার অভিজ্ঞতা", "যোগাযোগে দক্ষতা"],
    },
  },
  {
    id: "senior-admin",
    category: "admin",
    open: false,
    en: {
      title: "Senior Admin",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Run a department and guide junior admins.",
      requirements: ["Previous admin experience", "Good communication skills"],
    },
    bn: {
      title: "সিনিয়র অ্যাডমিন",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "বিভাগ পরিচালনা ও জুনিয়র অ্যাডমিনদের দিকনির্দেশনা দেওয়া।",
      requirements: ["অ্যাডমিন হিসেবে পূর্ব অভিজ্ঞতা", "যোগাযোগে দক্ষতা"],
    },
  },
  {
    id: "junior-admin",
    category: "admin",
    open: false,
    en: {
      title: "Junior Admin",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Help manage classes and students.",
      requirements: ["Basic computer skills", "Good communication skills"],
    },
    bn: {
      title: "জুনিয়র অ্যাডমিন",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "ক্লাস ও শিক্ষার্থী ব্যবস্থাপনায় সহায়তা করা।",
      requirements: ["কম্পিউটারের প্রাথমিক জ্ঞান", "যোগাযোগে দক্ষতা"],
    },
  },
  {
    id: "media-head",
    category: "media",
    open: false,
    en: {
      title: "Media Head",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Plan content and lead the media team.",
      requirements: [
        "Experience in media production",
        "Ability to lead a team",
      ],
    },
    bn: {
      title: "মিডিয়া হেড",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "কনটেন্ট পরিকল্পনা ও মিডিয়া টিম পরিচালনা করা।",
      requirements: ["মিডিয়া প্রোডাকশনে অভিজ্ঞতা", "টিম পরিচালনার দক্ষতা"],
    },
  },
  {
    id: "senior-editor",
    category: "media",
    open: false,
    en: {
      title: "Senior Editor",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Edit major projects and review the team's work.",
      requirements: ["Strong editing experience", "Portfolio of previous work"],
    },
    bn: {
      title: "সিনিয়র এডিটর",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "গুরুত্বপূর্ণ প্রজেক্ট এডিট ও টিমের কাজ যাচাই করা।",
      requirements: ["এডিটিংয়ে ভালো অভিজ্ঞতা", "পূর্বের কাজের পোর্টফোলিও"],
    },
  },
  {
    id: "junior-editor",
    category: "media",
    open: false,
    en: {
      title: "Junior Editor",
      type: "Full-time",
      location: "Mohammadpur, Dhaka",
      summary: "Assist with video and content editing.",
      requirements: ["Basic editing skills", "Willingness to learn"],
    },
    bn: {
      title: "জুনিয়র এডিটর",
      type: "পূর্ণকালীন",
      location: "মোহাম্মদপুর, ঢাকা",
      summary: "ভিডিও ও কনটেন্ট এডিটিংয়ে সহায়তা করা।",
      requirements: ["এডিটিংয়ের প্রাথমিক দক্ষতা", "শেখার আগ্রহ"],
    },
  },
];

// বর্তমান নিয়োগ বিজ্ঞপ্তি। নতুন সার্কুলার এলে শুধু এই অংশটি বদলান।
const circular = {
  id: "circular",
  image: "https://i.ibb.co.com/VpBCdhnR/Screenshot-53.png",
  email: "tarbiyahmanager@gmail.com",
  phone: "01841513434",
  whatsapp: "8801841513434",
  deadline: "2027-01-03T23:59:59+06:00", // এই সময়ের পর আবেদন বন্ধ দেখাবে
  bn: {
    label: "নিয়োগ বিজ্ঞপ্তি",
    title: "দুইজন আবাসিক যোগ্য ও অভিজ্ঞ শিক্ষক এবং গবেষণা কর্মী নিয়োগ",
    organisation: "তারবিয়াহ অনলাইন মাদরাসা",
    position: "আরবি ও ইসলামিক স্টাডিজ শিক্ষক এবং গবেষণা কর্মী",
    positionLabel: "পদের নাম",
    intro:
      "তারবিয়াহ অনলাইন মাদরাসা দক্ষ, আমানতদার ও গবেষণামনস্ক শিক্ষক নিয়োগ দিতে আগ্রহী। নির্বাচিত প্রার্থীগণ অনলাইন ক্লাস পরিচালনার পাশাপাশি পাঠ্যক্রম উন্নয়ন ও গবেষণা কার্যক্রমে অংশগ্রহণ করবেন।",
    dutiesTitle: "দায়িত্বসমূহ",
    duties: [
      "আরবি ভাষা ও ইসলামিক স্টাডিজ বিষয়ের অনলাইন ক্লাস পরিচালনা।",
      "শিক্ষার্থীদের উপযোগী পাঠ পরিকল্পনা ও পাঠ্যসামগ্রী প্রস্তুত করা।",
      "পাঠ্যক্রম (Curriculum) উন্নয়ন ও সংশোধনে অংশগ্রহণ।",
      "গবেষণা কার্যক্রম পরিচালনা এবং প্রাসঙ্গিক তথ্য সংগ্রহ, বিশ্লেষণ ও সংকলন।",
      "শিক্ষার্থীদের সাপ্তাহিক ও মাসিক মূল্যায়ন গ্রহণ এবং অগ্রগতি পর্যবেক্ষণ।",
      "শিক্ষার্থীদের প্রশ্নের উত্তর প্রদান ও একাডেমিক সহায়তা নিশ্চিত করা।",
      "প্রয়োজন অনুযায়ী শিক্ষামূলক কনটেন্ট, নোট ও প্রেজেন্টেশন প্রস্তুত করা।",
    ],
    qualificationTitle: "শিক্ষাগত যোগ্যতা",
    qualifications: [
      "আরবি ভাষা, ইসলামিক স্টাডিজ বা সংশ্লিষ্ট বিষয়ে স্নাতক/স্নাতকোত্তর ডিগ্রি।",
      "আরবি ভাষায় উচ্চতর দক্ষতা।",
      "ইংরেজি ভাষায় ভালো লিখিত ও মৌখিক যোগাযোগ দক্ষতা।",
      "কম্পিউটার পরিচালনা ও অনলাইন শিক্ষাদান প্ল্যাটফর্ম ব্যবহারে সক্ষমতা।",
    ],
    salaryTitle: "বেতন ও সুযোগ-সুবিধা",
    salary: "বেতন: ১৮-২৫ হাজার টাকা",
    benefits:
      "যোগ্যতা ও অভিজ্ঞতার ভিত্তিতে আকর্ষণীয় সুযোগ-সুবিধা প্রদান করা হবে।",
    howTitle: "আবেদন প্রক্রিয়া",
    how: "আগ্রহী প্রার্থীদের CV এবং প্রয়োজনীয় কাগজপত্রসহ নিচের ইমেইলে পাঠিয়ে আবেদন করার জন্য অনুরোধ করা হচ্ছে।",
    deadlineText: "আবেদনের শেষ তারিখ: ০৩ জানুয়ারি ২০২৭",
    expired: "আবেদনের সময় শেষ হয়েছে।",
    viewImage: "বিজ্ঞপ্তির ছবি পূর্ণ আকারে দেখুন",
  },
  en: {
    label: "Job Circular",
    title:
      "Hiring two residential, qualified and experienced teachers and researchers",
    organisation: "Tarbiyah Online Madrasa",
    position: "Arabic & Islamic Studies Teacher and Researcher",
    positionLabel: "Position",
    intro:
      "Tarbiyah Online Madrasa is looking for skilled, trustworthy and research-minded teachers. Selected candidates will take online classes and also take part in curriculum development and research.",
    dutiesTitle: "Responsibilities",
    duties: [
      "Conduct online classes in Arabic language and Islamic Studies.",
      "Prepare lesson plans and study materials suited to students.",
      "Take part in developing and revising the curriculum.",
      "Carry out research, and collect, analyse and compile relevant information.",
      "Take weekly and monthly assessments and monitor student progress.",
      "Answer students' questions and ensure academic support.",
      "Prepare educational content, notes and presentations as needed.",
    ],
    qualificationTitle: "Qualifications",
    qualifications: [
      "Bachelor's or Master's degree in Arabic, Islamic Studies or a related subject.",
      "Advanced proficiency in Arabic.",
      "Good written and spoken communication skills in English.",
      "Ability to use a computer and online teaching platforms.",
    ],
    salaryTitle: "Salary & Benefits",
    salary: "Salary: BDT 18-25k",
    benefits:
      "Attractive benefits will be offered based on qualifications and experience.",
    howTitle: "How to apply",
    how: "Interested candidates are requested to email their CV and necessary documents to the address below.",
    deadlineText: "Application deadline: 03 January 2027",
    expired: "The application period has ended.",
    viewImage: "View the circular image in full size",
  },
};

// সার্কুলারটি "আমাদের পদসমূহ" তালিকাতেও দেখানোর জন্য
const toPosition = (info, type, location) => ({
  title: info.position,
  type,
  location,
  summary: `${info.title}। ${info.deadlineText}`,
  requirements: info.qualifications,
});

const circularJob = {
  id: circular.id,
  category: "teaching",
  open: Date.now() <= new Date(circular.deadline).getTime(),
  bn: toPosition(circular.bn, "আবাসিক", "তারবিয়াহ অনলাইন মাদরাসা"),
  en: {
    ...toPosition(circular.en, "Residential", "Tarbiyah Online Madrasa"),
    summary: `${circular.en.title}. ${circular.en.deadlineText}`,
  },
};

const allJobs = [circularJob, ...jobs];

const translations = {
  en: {
    home: "Home",
    career: "Career",
    heroTitle: "Build your career with Tarbiyah",
    heroText:
      "Join a team dedicated to spreading Islamic knowledge with sincerity and excellence.",
    viewJobs: "View Job Circular",
    whyTitle: "Why work with us?",
    why: [
      ["📖", "Meaningful work", "Your effort helps students learn their Deen."],
      [
        "🕌",
        "Islamic environment",
        "A respectful workplace guided by Islamic values.",
      ],
      [
        "🌱",
        "Room to grow",
        "Learn new skills and take on more responsibility.",
      ],
      ["🤝", "Supportive team", "Work with colleagues who help each other."],
    ],
    openTitle: "Our Positions",
    all: "All",
    teaching: "Teaching",
    office: "Office",
    admin: "Admin",
    media: "Video & Media",
    web: "Web Development",
    hiring: "Now hiring",
    closed: "Not hiring now",
    details: "View details",
    hide: "Hide details",
    requirements: "Requirements",
    apply: "Apply Now",
    noJobs:
      "There are no open positions right now. You can still send us your CV.",
    processTitle: "How to apply",
    steps: [
      ["Send your CV", "Email your CV and mention the position name."],
      ["Shortlisting", "Our team reviews applications."],
      ["Interview", "Selected candidates are invited to an interview."],
      ["Joining", "Successful candidates receive joining details."],
    ],
    ctaTitle: "Didn't find a suitable position?",
    ctaText: "Send us your CV. We will keep it for future openings.",
    sendCv: "Send CV",
    subject: "Application for",
    general: "General Application",
    fullCircular: "Read the full circular",
    selectedFile: "Selected file",
    changeFile: "Change file",
    cancel: "Cancel",
    submit: "Submit CV",
    yourName: "Your name *",
    yourPhone: "Mobile number *",
    yourEmail: "Email (optional)",
    sending: "Sending...",
    sent: "Your CV has been sent.",
    failed: "Could not send the CV. Please try again or email it to us.",
    badType: "Please choose a PDF, DOC or DOCX file.",
    tooBig: "The file must be 5 MB or smaller.",
  },
  bn: {
    home: "হোম",
    career: "ক্যারিয়ার",
    heroTitle: "তারবিয়াহ'র সাথে গড়ুন আপনার ক্যারিয়ার",
    heroText:
      "ইখলাস ও উৎকর্ষের সাথে দ্বীনি ইলম ছড়িয়ে দিতে নিবেদিত একটি টিমে যুক্ত হোন।",
    viewJobs: "নিয়োগ বিজ্ঞপ্তি দেখুন",
    whyTitle: "কেন আমাদের সাথে কাজ করবেন?",
    why: [
      ["📖", "অর্থবহ কাজ", "আপনার শ্রম শিক্ষার্থীদের দ্বীন শিখতে সাহায্য করে।"],
      ["🕌", "দ্বীনি পরিবেশ", "ইসলামি মূল্যবোধে পরিচালিত সম্মানজনক কর্মস্থল।"],
      ["🌱", "এগিয়ে যাওয়ার সুযোগ", "নতুন দক্ষতা শিখুন ও বড় দায়িত্ব নিন।"],
      [
        "🤝",
        "সহযোগী টিম",
        "পরস্পরকে সাহায্য করেন এমন সহকর্মীদের সাথে কাজ করুন।",
      ],
    ],
    openTitle: "আমাদের পদসমূহ",
    all: "সব",
    teaching: "শিক্ষকতা",
    office: "অফিস",
    admin: "অ্যাডমিন",
    media: "ভিডিও ও মিডিয়া",
    web: "ওয়েব ডেভেলপমেন্ট",
    hiring: "নিয়োগ চলছে",
    closed: "নিয়োগ বন্ধ",
    details: "বিস্তারিত দেখুন",
    hide: "বিস্তারিত লুকান",
    requirements: "যোগ্যতা",
    apply: "আবেদন করুন",
    noJobs:
      "এই মুহূর্তে কোনো পদ খালি নেই। তবুও আপনার সিভি পাঠিয়ে রাখতে পারেন।",
    processTitle: "আবেদন প্রক্রিয়া",
    steps: [
      ["সিভি পাঠান", "পদের নাম উল্লেখ করে সিভি ইমেইল করুন।"],
      ["বাছাই", "আমাদের টিম আবেদনগুলো যাচাই করে।"],
      ["ইন্টারভিউ", "নির্বাচিত প্রার্থীদের ইন্টারভিউতে ডাকা হয়।"],
      ["যোগদান", "চূড়ান্ত প্রার্থীদের যোগদানের তথ্য জানানো হয়।"],
    ],
    ctaTitle: "আপনার উপযোগী পদ খুঁজে পাননি?",
    ctaText: "আপনার সিভি পাঠিয়ে রাখুন। ভবিষ্যতে সুযোগ এলে বিবেচনা করা হবে।",
    sendCv: "সিভি পাঠান",
    subject: "আবেদন",
    general: "সাধারণ আবেদন",
    fullCircular: "পুরো বিজ্ঞপ্তি পড়ুন",
    selectedFile: "নির্বাচিত ফাইল",
    changeFile: "ফাইল বদলান",
    cancel: "বাতিল",
    submit: "সিভি জমা দিন",
    yourName: "আপনার নাম *",
    yourPhone: "মোবাইল নম্বর *",
    yourEmail: "ইমেইল (ঐচ্ছিক)",
    sending: "পাঠানো হচ্ছে...",
    sent: "আপনার সিভি পাঠানো হয়েছে।",
    failed: "সিভি পাঠানো যায়নি। আবার চেষ্টা করুন অথবা ইমেইল করুন।",
    badType: "PDF, DOC অথবা DOCX ফাইল দিন।",
    tooBig: "ফাইলের সাইজ সর্বোচ্চ 5 MB হতে হবে।",
  },
};

// সিভি যে ইমেইলে যাবে
const CAREER_EMAIL = "hello.tarbiyah@gmail.com";

// আবেদন ও CV ম্যানেজার ড্যাশবোর্ডে জমা হয়
const CV_UPLOAD_URL = "https://api.tarbiyahonline.com/api/manager/apply";

const MAX_CV_SIZE = 5 * 1024 * 1024; // 5 MB

const getLanguage = () =>
  localStorage.getItem("language") === "bn" ? "bn" : "en";

const Career = () => {
  const [language, setLanguage] = useState(getLanguage);
  const [filter, setFilter] = useState("all");
  const [openJob, setOpenJob] = useState(null);

  const fileInput = useRef(null);
  const [cv, setCv] = useState(null); // { file, jobId }
  const [status, setStatus] = useState(""); // "", sending, sent, failed, badType, tooBig
  const [person, setPerson] = useState({ name: "", phone: "", email: "" });
  const [target, setTarget] = useState(null); // কোন পদের জন্য, null = সাধারণ

  // কম্পিউটার বা মোবাইলের ফাইল বাছাই করার উইন্ডো খোলে
  const pickFile = (jobId) => {
    setTarget(jobId);
    fileInput.current.click();
  };

  const handleFile = (event) => {
    const file = event.target.files[0];
    event.target.value = ""; // একই ফাইল আবার বাছাই করা যাবে
    if (!file) return;
    setCv(null);
    if (!/\.(pdf|docx?)$/i.test(file.name)) return setStatus("badType");
    if (file.size > MAX_CV_SIZE) return setStatus("tooBig");
    setStatus("");
    setCv({ file, jobId: target });
  };

  const closeBox = () => {
    setCv(null);
    setStatus("");
  };

  // Navbar এ ভাষা বদলালে এই পেজও বদলাবে
  useEffect(() => {
    const syncLanguage = () => setLanguage(getLanguage());
    window.addEventListener("languageChange", syncLanguage);
    return () => window.removeEventListener("languageChange", syncLanguage);
  }, []);

  const t = translations[language];
  const visibleJobs = allJobs.filter(
    (job) => filter === "all" || job.category === filter,
  );
  const c = circular[language];
  const circularOpen = Date.now() <= new Date(circular.deadline).getTime();

  const positionName = (jobId) => {
    if (jobId === circular.id) return c.position;
    return jobs.find((job) => job.id === jobId)?.[language].title ?? t.general;
  };

  // সার্কুলারের আবেদন আলাদা ইমেইলে যাবে
  const emailFor = (jobId) =>
    jobId === circular.id ? circular.email : CAREER_EMAIL;

  const submitCv = async (event) => {
    event.preventDefault();
    setStatus("sending");
    try {
      const data = new FormData();
      data.append("name", person.name);
      data.append("phone", person.phone);
      data.append("email", person.email);
      data.append("jobId", cv.jobId ?? "general");
      data.append("jobTitle", positionName(cv.jobId));
      data.append("cv", cv.file);
      const response = await fetch(CV_UPLOAD_URL, {
        method: "POST",
        body: data,
      });
      if (!response.ok) throw new Error("Upload failed");
      setCv(null);
      setPerson({ name: "", phone: "", email: "" });
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  const heading = "text-2xl md:text-3xl font-bold text-[#004d5a] text-center";

  return (
    <div className="w-full overflow-x-hidden bg-gray-50 text-gray-700 break-words">
      {/* Hero */}
      <header className="bg-gradient-to-r from-[#003842] via-[#004d5a] to-[#006b7a] text-white text-center px-4 py-14 md:py-24">
        <p className="text-sm text-teal-200 mb-3">
          <Link to="/" className="hover:text-white">
            {t.home}
          </Link>{" "}
          / {t.career}
        </p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold max-w-3xl mx-auto leading-tight">
          {t.heroTitle}
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-base md:text-lg text-teal-50">
          {t.heroText}
        </p>
        <a
          href="#circular"
          className="block sm:inline-block mt-8 bg-yellow-500 text-black font-bold px-6 py-3 rounded-md hover:bg-yellow-400 hover:scale-105 transition-all shadow-lg"
        >
          {t.viewJobs}
        </a>
      </header>

      {/* নিয়োগ বিজ্ঞপ্তি */}
      <section id="circular" className="max-w-6xl mx-auto px-4 pt-12 md:pt-16">
        <article className="bg-white rounded-2xl shadow-xl border-t-4 border-[#004d5a] overflow-hidden">
          <div className="bg-teal-50 text-center px-4 py-6 md:px-8">
            <span
              className={`inline-block rounded-full px-4 py-1 text-xs font-bold ${
                circularOpen
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {c.label} • {circularOpen ? t.hiring : t.closed}
            </span>
            <h2 className="mt-3 text-xl md:text-3xl font-bold text-[#004d5a]">
              {c.title}
            </h2>
            <p className="mt-2 font-semibold">{c.organisation}</p>
            <p className="mt-1 text-sm md:text-base">
              {c.positionLabel}: {c.position}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 p-4 sm:p-6 md:p-8">
            <div className="lg:col-span-2">
              <a
                href={circular.image}
                target="_blank"
                rel="noopener noreferrer"
                className="block lg:sticky lg:top-28 text-center"
              >
                <img
                  src={circular.image}
                  alt={c.title}
                  loading="lazy"
                  className="w-full max-w-md mx-auto h-auto rounded-xl border border-gray-200 shadow-md"
                />
                <span className="inline-block mt-2 text-sm font-semibold text-[#004d5a] underline">
                  {c.viewImage}
                </span>
              </a>
            </div>

            <div className="lg:col-span-3 space-y-6 min-w-0">
              <p>{c.intro}</p>

              {[
                [c.dutiesTitle, c.duties],
                [c.qualificationTitle, c.qualifications],
                [c.salaryTitle, [c.salary, c.benefits]],
              ].map(([title, items]) => (
                <div key={title}>
                  <h3 className="text-lg font-bold text-[#004d5a]">{title}</h3>
                  <ul className="list-disc pl-5 mt-2 space-y-1 text-sm md:text-base">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 sm:p-5">
                <h3 className="text-lg font-bold text-[#004d5a]">
                  {c.howTitle}
                </h3>
                <p className="mt-2 text-sm md:text-base">{c.how}</p>
                <p className="mt-3 text-sm break-all">
                  📧{" "}
                  <a
                    href={`mailto:${circular.email}`}
                    className="font-semibold"
                  >
                    {circular.email}
                  </a>
                </p>
                <p className="mt-1 text-sm">📞 {circular.phone} (WhatsApp)</p>
                <p className="mt-3 font-bold text-red-700">{c.deadlineText}</p>

                {circularOpen ? (
                  <div className="mt-4 flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => pickFile(circular.id)}
                      className="bg-yellow-500 text-black px-6 py-2.5 rounded-md font-bold hover:bg-yellow-400 transition-all"
                    >
                      {t.apply}
                    </button>
                    <a
                      href={`https://wa.me/${circular.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-center bg-[#004d5a] text-white px-6 py-2.5 rounded-md font-bold hover:bg-[#003842] transition-all"
                    >
                      WhatsApp
                    </a>
                  </div>
                ) : (
                  <p className="mt-3 font-semibold">{c.expired}</p>
                )}
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Why join */}
      <section className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <h2 className={heading}>{t.whyTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          {t.why.map(([icon, title, text]) => (
            <div
              key={title}
              className="bg-white rounded-xl p-6 text-center shadow-md border-t-4 border-[#004d5a] hover:-translate-y-1 hover:shadow-xl transition-all"
            >
              <div className="text-4xl" aria-hidden="true">
                {icon}
              </div>
              <h3 className="mt-3 font-bold text-[#004d5a]">{title}</h3>
              <p className="mt-2 text-sm">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Open positions */}
      <section id="open-positions" className="bg-white px-4 py-12 md:py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className={heading}>{t.openTitle}</h2>

          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mt-6">
            {["all", "teaching", "admin", "media", "web", "office"].map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={`px-3 sm:px-5 py-1.5 rounded-full text-sm sm:text-base font-bold border border-[#004d5a] transition-all ${
                    filter === key
                      ? "bg-[#004d5a] text-white"
                      : "text-[#004d5a] hover:bg-teal-50"
                  }`}
                >
                  {t[key]}
                </button>
              ),
            )}
          </div>

          <div className="mt-8 space-y-4">
            {visibleJobs.length === 0 && (
              <p className="text-center">{t.noJobs}</p>
            )}

            {visibleJobs.map((job) => {
              const info = job[language];
              const isOpen = openJob === job.id;
              return (
                <article
                  key={job.id}
                  className="border border-gray-200 rounded-xl p-5 md:p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-lg md:text-xl font-bold text-[#004d5a]">
                        {info.title}
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs font-semibold">
                        <span
                          className={`px-3 py-1 rounded-full ${
                            job.open
                              ? "bg-green-100 text-green-800"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {job.open ? t.hiring : t.closed}
                        </span>
                        <span className="bg-teal-50 text-[#004d5a] px-3 py-1 rounded-full">
                          {info.type}
                        </span>
                        <span className="bg-gray-100 px-3 py-1 rounded-full">
                          📍 {info.location}
                        </span>
                      </div>
                      <p className="mt-3 text-sm">{info.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenJob(isOpen ? null : job.id)}
                      aria-expanded={isOpen}
                      className="w-full md:w-auto shrink-0 bg-[#004d5a] text-white px-5 py-2 rounded-md font-bold hover:bg-[#003842] transition-all"
                    >
                      {isOpen ? t.hide : t.details}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="mt-5 pt-5 border-t">
                      <h4 className="font-bold text-[#004d5a]">
                        {t.requirements}
                      </h4>
                      <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                        {info.requirements.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      {job.id === circular.id && (
                        <a
                          href="#circular"
                          className="block mt-4 text-sm font-semibold text-[#004d5a] underline"
                        >
                          {t.fullCircular}
                        </a>
                      )}
                      {job.open ? (
                        <button
                          type="button"
                          onClick={() => pickFile(job.id)}
                          className="w-full sm:w-auto mt-5 bg-yellow-500 text-black px-6 py-2 rounded-md font-bold hover:bg-yellow-400 transition-all"
                        >
                          {t.apply}
                        </button>
                      ) : (
                        <p className="mt-5 text-sm font-semibold text-red-700">
                          {t.closed}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <h2 className={heading}>{t.processTitle}</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
          {t.steps.map(([title, text], index) => (
            <li key={title} className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#004d5a] text-white font-bold text-lg">
                {(index + 1).toLocaleString(
                  language === "bn" ? "bn-BD" : "en-US",
                )}
              </span>
              <h3 className="mt-3 font-bold text-[#004d5a]">{title}</h3>
              <p className="mt-1 text-sm">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="px-4 pb-12 md:pb-16">
        <div className="max-w-4xl mx-auto rounded-2xl bg-gradient-to-r from-[#004d5a] to-[#006b7a] text-white text-center p-8 md:p-12 shadow-xl">
          <h2 className="text-xl md:text-2xl font-bold">{t.ctaTitle}</h2>
          <p className="mt-3 text-teal-50">{t.ctaText}</p>
          <button
            type="button"
            onClick={() => pickFile(null)}
            className="w-full sm:w-auto mt-6 bg-white text-[#004d5a] px-6 py-2.5 rounded-md font-bold hover:scale-105 transition-all"
          >
            {t.sendCv}
          </button>
          <p className="mt-3 text-sm break-all">{CAREER_EMAIL}</p>
        </div>
      </section>

      <input
        ref={fileInput}
        type="file"
        accept=".pdf,.doc,.docx"
        onChange={handleFile}
        className="hidden"
      />

      {/* CV বাছাইয়ের পর পপআপ */}
      {(cv || status) && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 text-center shadow-2xl"
          >
            {cv && (
              <>
                <h3 className="text-lg font-bold text-[#004d5a]">
                  {positionName(cv.jobId)}
                </h3>
                <p className="mt-3 text-xs text-gray-500">{t.selectedFile}</p>
                <p className="mt-1 rounded-md bg-teal-50 px-3 py-2 text-sm font-semibold break-all">
                  📄 {cv.file.name}
                </p>
              </>
            )}

            {status && (
              <p role="status" className="mt-3 text-sm font-semibold">
                {t[status]}
                {status === "failed" && (
                  <span className="block break-all">{emailFor(cv?.jobId)}</span>
                )}
              </p>
            )}

            {cv && (
              <form
                id="apply-form"
                onSubmit={submitCv}
                className="mt-4 space-y-3"
              >
                {[
                  ["name", "text", t.yourName, true],
                  ["phone", "tel", t.yourPhone, true],
                  ["email", "email", t.yourEmail, false],
                ].map(([key, type, label, required]) => (
                  <input
                    key={key}
                    type={type}
                    required={required}
                    maxLength={key === "phone" ? 30 : 100}
                    value={person[key]}
                    onChange={(e) =>
                      setPerson((p) => ({ ...p, [key]: e.target.value }))
                    }
                    placeholder={label}
                    aria-label={label}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-[#006b7a]"
                  />
                ))}
              </form>
            )}

            <div className="mt-5 flex flex-col sm:flex-row justify-center gap-3">
              {cv && (
                <button
                  type="submit"
                  form="apply-form"
                  disabled={status === "sending"}
                  className="bg-[#004d5a] text-white px-5 py-2 rounded-md font-bold hover:bg-[#003842] disabled:opacity-60"
                >
                  {t.submit}
                </button>
              )}
              {status !== "sent" && (
                <button
                  type="button"
                  onClick={() => pickFile(cv ? cv.jobId : target)}
                  disabled={status === "sending"}
                  className="border border-[#004d5a] text-[#004d5a] px-5 py-2 rounded-md font-bold hover:bg-teal-50"
                >
                  {t.changeFile}
                </button>
              )}
              <button
                type="button"
                onClick={closeBox}
                disabled={status === "sending"}
                className="px-5 py-2 rounded-md font-bold text-gray-500 hover:bg-gray-100"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Career;

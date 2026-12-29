import React, { useState } from "react";
import { useLanguage } from "../../context/useLanguage";
import ShakilImg from "../../image/Shakil.png";
import BariImg from "../../image/abulbari.jpeg";
import SohanImg from "../../image/sohan.png";
import RobulImg from "../../image/Robul.png";
import Mahfujur from "../../image/mahfuz.png";
import Murad from "../../image/muradshek.png";
import Sowrab from "../../image/surav.png";
import Shohidul from "../../image/sohid.png";
import Kawsar from "../../image/kawser.png";
import Ashik from "../../image/ashik.png";
import yasin from "../../image/yasin.png";
// সেকশনগুলো এই ক্রমেই দেখাবে। যে সেকশনে কেউ নেই, সেটা লুকানো থাকবে।
const groups = [
  { key: "management", title: { en: "Management", bn: "ম্যানেজমেন্ট" } },
  { key: "teacher", title: { en: "Teachers", bn: "শিক্ষকবৃন্দ" } },
  { key: "admin", title: { en: "Admin Team", bn: "অ্যাডমিন টিম" } },
  {
    key: "video",
    title: { en: "Video Editing & Media", bn: "ভিডিও এডিটিং ও মিডিয়া" },
  },
  { key: "web", title: { en: "Web Development", bn: "ওয়েব ডেভেলপমেন্ট" } },
  { key: "office", title: { en: "Office", bn: "অফিস" } },
];

const Members = () => {
  const { t } = useLanguage();
  const [active, setActive] = useState("all");

  const membersList = [
    {
      group: "management",
      name: { en: "Shakil Ahmmed", bn: "শাকিল আহমেদ" },
      designation: { en: "Incharge", bn: "ইনচার্জ" },
      department: { en: "Management", bn: "ম্যানেজমেন্ট" },
      image: ShakilImg,
    },
    {
      group: "admin",
      name: { en: "Abdul Bari", bn: "আব্দুল বারি" },
      designation: { en: "Senior Admin", bn: "সিনিয়র অ্যাডমিন" },
      department: {
        en: "Diploma In Islamic Studies",
        bn: "ডিপ্লোমা ইন ইসলামিক স্টাডিজ",
      },
      image: BariImg,
    },
    {
      group: "admin",
      name: { en: "Sohanur Rahman", bn: "সোহানুর রাহমান" },
      designation: { en: "Junior Admin", bn: "জুনিয়র অ্যাডমিন" },
      department: { en: "Quran Studies", bn: "কুরআন স্টাডিজ" },
      image: SohanImg,
    },
    {
      group: "admin",
      name: { en: "Robul hossain", bn: "রবিউল হুসাইন" },
      designation: { en: "Junior Admin", bn: "জুনিয়র অ্যাডমিন" },
      department: { en: "Allimiyah", bn: "আলিমিয়াহ" },
      image: RobulImg,
    },
    {
      group: "admin",
      name: { en: "Mahfujur Rahman", bn: "মাহফুজুর রহমান" },
      designation: { en: "Junior Admin", bn: "জুনিয়র অ্যাডমিন" },
      department: { en: "Quran For Elders", bn: "কুরআন ফর এল্ডার্স" },
      image: Mahfujur,
    },
    {
      group: "video",
      name: { en: "Murad Sheikh", bn: "মুরাদ শেখ" },
      designation: { en: "Media Head", bn: "মিডিয়া হেড" },
      department: { en: "Media", bn: "মিডিয়া" },
      image: Murad,
    },
    {
      group: "video",
      name: { en: "Sowrab Ahmad", bn: "সৌরভ আহমেদ" },
      designation: { en: "Senior Editor", bn: "সিনিয়র এডিটর" },
      department: { en: "Media", bn: "মিডিয়া" },
      image: Sowrab,
    },
    {
      group: "video",
      name: { en: "Ashikur Rahman", bn: "আশিকুর রহমান" },
      designation: { en: "Junior Editor", bn: "জুনিয়র এডিটর" },
      department: { en: "Media", bn: "মিডিয়া" },
      image: Ashik,
    },
    {
      group: "web",
      name: { en: "Shohidul Islam", bn: "শহিদুল ইসলাম" },
      designation: { en: "Junior Web Developer", bn: "জুনিয়র ওয়েব ডেভেলপার" },
      department: { en: "Web Development", bn: "ওয়েব ডেভেলপমেন্ট" },
      image: Shohidul,
    },
    {
      group: "video",
      name: { en: "Yasin Ahmad Omar", bn: "ইয়াসিন আহমদ ওমর" },
      designation: { en: "Junior Editor", bn: "জুনিয়র এডিটর" },
      department: { en: "Media", bn: "মিডিয়া" },
      image: yasin,
    },
    {
      group: "office",
      name: { en: "Kawsar Ahmad", bn: "কাওসার আহমেদ" },
      designation: { en: "Office Assistant", bn: "অফিস অ্যাসিস্ট্যান্ট" },
      department: { en: "Office", bn: "অফিস" },
      image: Kawsar,
    },
  ];

  const filledGroups = groups
    .map((group) => ({
      ...group,
      members: membersList.filter((member) => member.group === group.key),
    }))
    .filter((group) => group.members.length > 0);

  const visibleGroups = filledGroups.filter(
    (group) => active === "all" || group.key === active,
  );

  const tabs = [
    { key: "all", title: { en: "All", bn: "সব" } },
    ...filledGroups,
  ];

  return (
    <div className="bg-gray-50 py-12 px-4 md:px-10 lg:px-24">
      <div className="mb-8 text-center">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#004d5a] mb-2">
          {t({ en: "OUR TEAM MEMBERS", bn: "আমাদের টিম মেম্বারবৃন্দ" })}
        </h2>
        <p className="text-gray-600 text-sm sm:text-base">
          {t({
            en: "Our dedicated management and administrative team",
            bn: "আমাদের নিবেদিত প্রাণ ব্যবস্থাপনা ও প্রশাসনিক টিম",
          })}
        </p>
      </div>

      {/* Department বাটন */}
      <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-10">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActive(tab.key)}
            aria-pressed={active === tab.key}
            className={`px-4 py-1.5 rounded-full text-sm font-bold border border-[#004d5a] transition-all ${
              active === tab.key
                ? "bg-[#004d5a] text-white"
                : "bg-white text-[#004d5a] hover:bg-teal-50"
            }`}
          >
            {t(tab.title)}
          </button>
        ))}
      </div>

      {/* প্রতিটি department আলাদা সেকশনে */}
      {visibleGroups.map((group) => (
        <section key={group.key} className="mb-12 last:mb-0">
          <div className="flex items-center gap-3 mb-6">
            <span className="h-px flex-1 bg-[#004d5a]/20" />
            <h3 className="text-lg sm:text-xl font-bold text-white bg-[#004d5a] px-5 py-1.5 rounded-md text-center">
              {t(group.title)}
            </h3>
            <span className="h-px flex-1 bg-[#004d5a]/20" />
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            {group.members.map((member) => (
              <div
                key={member.name.en}
                className="w-full sm:w-64 border-t-4 border-[#004d5a] p-5 rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col items-center text-center bg-white"
              >
                <div className="w-28 h-28 bg-gray-100 rounded-xl overflow-hidden mb-4 flex items-center justify-center border border-gray-100">
                  {member.image ? (
                    <img
                      src={member.image}
                      alt={t(member.name)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-400 text-xs font-medium">
                      No Image
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-gray-900 text-lg">
                  {t(member.name)}
                </h4>
                <p className="text-xs text-[#006b7a] font-semibold mt-1">
                  {t(member.designation)}
                </p>
                <p className="text-xs text-gray-500 mt-1 font-medium">
                  {t(member.department)}
                </p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default Members;

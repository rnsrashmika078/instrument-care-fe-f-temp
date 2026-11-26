import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DefaultProfileImage from "../../assets/images/profile-image.jpeg";
import { assetUrl } from "../utils/api";
import { API_BASE } from "../../config";

const SECTIONS = [
  { slug: "personal", label: "Person Information" },
  { slug: "expertise", label: "Technical Expertise & Coverage" },
  { slug: "work", label: "Work Experience" },
  { slug: "terms", label: "Terms and Conditions" },
];

const ACTIVE_ALIASES = {
  overview: "personal",
  dashboard: "personal",
  information: "personal",
  "personal-information": "personal",
  supervisor: "personal",
  documents: "personal",
  coverage: "expertise",
  qualifications: "expertise",
  employment: "work",
  "related-work": "work",
  "service-records": "work",
};

const activeBtnClass =
  "w-full rounded-xl bg-orange-500 px-4 py-2.5 text-left text-sm font-semibold text-white transition-colors duration-200 hover:bg-orange-600";
const inactiveBtnClass =
  "w-full rounded-xl border border-gray-200 bg-orange-50 px-4 py-2.5 text-left text-sm font-semibold text-orange-700 transition-colors duration-200 hover:bg-orange-100";

export default function ProfileSidebar({ technicianId }) {
  const navigate = useNavigate();
  const { section } = useParams();

  const rawSection = section || "personal";
  const active = ACTIVE_ALIASES[rawSection] ||
    (SECTIONS.some((item) => item.slug === rawSection) ? rawSection : "personal");

  const [fullName, setFullName] = useState("Untitled Technician");
  const [designation, setDesignation] = useState("Technician");
  const [image, setImage] = useState(null);
  const [status, setStatus] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch(`${API_BASE}/user/dashboard/${technicianId}`, {
          headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        if (!res.ok) return;

        const data = await res.json();
        if (cancelled) return;

        const name = [data.first_name, data.last_name]
          .filter((part) => part && String(part).trim())
          .join(" ");

        setFullName(name || "Untitled Technician");
        setDesignation(data.designation || "Technician");
        setImage(data.picture || null);
        setStatus(data.status || null);
      } catch (error) {
        console.error("Error loading profile sidebar:", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [technicianId]);

  const goTo = (slug) => {
    navigate(`/user/view-profile/${technicianId}/${slug}`);
    setIsOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-white p-4 font-poppins">
      <div className="flex flex-col items-center">
        <button
          className="mb-2 self-end text-2xl leading-none text-gray-600 hover:text-gray-900 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-label="Close menu"
        >
          ✕
        </button>

        <div className="mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-gray-200 bg-orange-50">
          <img
            src={image ? assetUrl(image) : DefaultProfileImage}
            alt="Profile"
            className="h-full w-full object-cover"
          />
        </div>

        <h2 className="text-center text-lg font-bold text-gray-800">{fullName}</h2>
        <p className="text-sm text-gray-600">{designation}</p>

        {status && (
          <span
            className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              status === "Approved"
                ? "border-green-300 bg-green-50 text-green-700"
                : "border-gray-300 bg-amber-50 text-amber-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "Approved" ? "bg-green-600" : "bg-amber-600"
              }`}
            />
            {status === "Approved" ? "Approved" : `Not Approved (${status})`}
          </span>
        )}

        <hr className="my-4 w-full border-gray-200" />

        <nav className="flex w-full flex-col gap-2">
          {SECTIONS.map((sectionItem) => (
            <button
              key={sectionItem.slug}
              type="button"
              onClick={() => goTo(sectionItem.slug)}
              aria-current={active === sectionItem.slug ? "page" : undefined}
              className={active === sectionItem.slug ? activeBtnClass : inactiveBtnClass}
            >
              {sectionItem.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      <button
        className="fixed left-4 top-16 z-50 rounded-xl border border-gray-200 bg-white p-2 text-orange-500 md:hidden"
        onClick={() => setIsOpen(true)}
        aria-label="Open profile sections"
      >
        <span className="mb-1 block h-0.5 w-5 bg-orange-500" />
        <span className="mb-1 block h-0.5 w-5 bg-orange-500" />
        <span className="block h-0.5 w-5 bg-orange-500" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div
        className={`fixed left-0 top-0 z-50 h-full w-64 border-r border-gray-200 bg-white transition-transform duration-300 ease-in-out md:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarContent />
      </div>

      <aside className="sticky top-[76px] hidden h-[calc(100vh-84px)] w-64 flex-shrink-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white font-poppins md:flex">
        <SidebarContent />
      </aside>
    </>
  );
}

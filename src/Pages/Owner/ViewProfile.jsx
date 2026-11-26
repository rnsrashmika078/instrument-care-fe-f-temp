import React from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Navbar from "../../Components/owner/Navbar";
import Footer from "../../Components/Common/Footer";
import ProfileDetails from "../../Components/owner/ProfileDetails";
import ProfileSidebar from "../../Components/owner/ProfileSidebar";
import SectionTabs from "../../Components/owner/SectionTabs";
import Qualifications from "../../Components/owner/Qualifications";
import TechnicalExpertise from "../../Components/Technician/TechnicalExpertise";
import WorkExperience from "../../Components/Technician/WorkExperience";
import RelatedWorkExperience from "../../Components/Technician/RelatedWorkExperience";
import TermsAndConditions from "../../Components/Technician/TermsAndConditions";

const SECTION_TITLES = {
  personal: "Person Information",
  expertise: "Technical Expertise & Coverage",
  work: "Work Experience",
  terms: "Terms and Conditions",
};

const SECTION_TABS = {
  personal: [
    { key: "personal", label: "Personal" },
    { key: "institute", label: "Institute" },
    { key: "documents", label: "Documents" },
    { key: "supervisor", label: "Supervisor" },
  ],
  expertise: [
    { key: "areas", label: "Areas of Technical Expertise" },
    { key: "coverage", label: "Service Coverage & Availability" },
    { key: "qualifications", label: "Qualifications" },
  ],
  work: [
    { key: "past", label: "Past Employment" },
    { key: "related", label: "Related Work Experience" },
  ],
  terms: [],
};

const SECTION_ALIASES = {
  dashboard: "personal",
  overview: "personal",
  information: "personal",
  "personal-information": "personal",
  documents: "personal",
  supervisor: "personal",
  coverage: "expertise",
  qualifications: "expertise",
  employment: "work",
  "related-work": "work",
  "service-records": "work",
};

const TAB_ALIASES = {
  information: "personal",
  "personal-information": "personal",
  documents: "documents",
  letters: "documents",
  supervisor: "supervisor",
  coverage: "coverage",
  qualifications: "qualifications",
  employment: "past",
  "related-work": "related",
  "service-records": "past",
};

export default function ViewProfile() {
  const { id, section } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeSection = SECTION_ALIASES[section] ||
    (SECTION_TITLES[section] ? section : "personal");

  const tabs = SECTION_TABS[activeSection] || [];
  const requestedTab = searchParams.get("tab") || TAB_ALIASES[section];
  const activeTab = tabs.some((tab) => tab.key === requestedTab)
    ? requestedTab
    : tabs[0]?.key;

  const changeTab = (key) => {
    setSearchParams({ tab: key });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderSection = () => {
    if (activeSection === "personal") {
      switch (activeTab) {
        case "institute":
          return <ProfileDetails technicianId={id} section="institute" />;
        case "documents":
          return <ProfileDetails technicianId={id} section="documents" />;
        case "supervisor":
          return <ProfileDetails technicianId={id} section="supervisor" />;
        default:
          return <ProfileDetails technicianId={id} section="personal" />;
      }
    }

    if (activeSection === "expertise") {
      switch (activeTab) {
        case "coverage":
          return <ProfileDetails technicianId={id} section="coverage" />;
        case "qualifications":
          return <Qualifications technicianId={id} id="profile-qualifications" />;
        default:
          return <TechnicalExpertise technicianId={id} sectionId="profile-expertise" readOnly />;
      }
    }

    if (activeSection === "work") {
      return activeTab === "related" ? (
        <RelatedWorkExperience
          technicianId={id}
          sectionId="profile-related-work"
          readOnly
        />
      ) : (
        <WorkExperience technicianId={id} sectionId="profile-employment" readOnly />
      );
    }

    return <TermsAndConditions technicianId={id} sectionId="profile-terms" readOnly />;
  };

  return (
    <>
      <Navbar />
      <div className="view-profile-flat cards-md-radius min-h-screen w-full bg-gradient-to-br from-orange-50/30 to-amber-50/30 px-3 py-4 md:px-6 md:py-6">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pt-14 md:flex-row md:pt-0">
          <ProfileSidebar technicianId={id} />

          <div className="min-w-0 flex-1">
            {tabs.length > 0 && (
              <SectionTabs tabs={tabs} active={activeTab} onChange={changeTab} />
            )}

            <div className="mt-4 flex flex-col gap-4">{renderSection()}</div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

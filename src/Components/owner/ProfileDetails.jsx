import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { assetUrl } from "../utils/api";
import AreasOfTechnicalExpertiseView from "../Technician/AreasOfTechnicalExpertiseView";
import { SectionCard, SectionEmpty } from "../admin/TableUI";

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="w-32 flex-shrink-0 font-medium text-gray-500">{label}</span>
      <span className="min-w-0 flex-1 break-words text-gray-800">{value || "—"}</span>
    </div>
  );
}

function LetterCard({ title, path }) {
  const url = path && assetUrl(path);
  return (
    <div className="rounded-lg border border-gray-200 bg-orange-50/30 p-4">
      <h4 className="mb-2 text-sm font-semibold text-gray-800">{title}</h4>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          View document
        </a>
      ) : (
        <p className="text-xs text-gray-400">No document uploaded</p>
      )}
    </div>
  );
}

function DetailCard({ id, title, children }) {
  return (
    <SectionCard id={id} title={title}>
      {children}
    </SectionCard>
  );
}

const yesNo = (value) => {
  if (value === 1 || value === "1") return "Yes";
  if (value === 0 || value === "0") return "No";
  return null;
};

export default function ProfileDetails({ technicianId, section }) {
  const [tech, setTech] = useState(null);
  const [loading, setLoading] = useState(true);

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

        if (!res.ok) throw new Error("Failed to fetch technician");

        const data = await res.json();
        if (!cancelled) setTech(data);
      } catch (error) {
        console.error("Error fetching technician details:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [technicianId]);

  if (loading) {
    return (
      <SectionCard title="Profile Information">
        <SectionEmpty title="Loading profile details..." />
      </SectionCard>
    );
  }

  if (!tech) {
    return (
      <SectionCard title="Profile Information">
        <SectionEmpty
          title="Profile details are unavailable"
          message="The technician profile could not be loaded."
        />
      </SectionCard>
    );
  }

  const hasDocuments = Boolean(tech.service_letter || tech.approval_letter || tech.proof);

  const lettersSection = (
    <DetailCard id="profile-documents" title="Documents">
      {hasDocuments ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <LetterCard title="Service Letter" path={tech.service_letter} />
          <LetterCard title="Employment Letter" path={tech.approval_letter} />
          <LetterCard title="Guarantee Proof" path={tech.proof} />
        </div>
      ) : (
        <SectionEmpty
          title="No documents uploaded"
          message="No supporting documents have been uploaded yet."
        />
      )}
    </DetailCard>
  );

  const sections = {
    personal: (
      <DetailCard id="profile-personal" title="Personal Information">
        <DetailRow label="Name with Initials" value={tech.name_with_initials} />
        <DetailRow label="NIC / Passport" value={tech.nic} />
        <DetailRow label="Gender" value={tech.gender} />
        <DetailRow label="Address" value={tech.address} />
        <DetailRow label="Land Phone" value={tech.phone_number} />
        <DetailRow label="Additional Comment" value={tech.additional_comment} />
      </DetailCard>
    ),
    institute: (
      <DetailCard id="profile-institute" title="Institute Information">
        <DetailRow label="Designation" value={tech.designation} />
        <DetailRow label="Institute" value={tech.institute_name} />
        <DetailRow label="Other Institute" value={tech.other_institute_name} />
        <DetailRow label="Email" value={tech.email} />
        <DetailRow label="Mobile" value={tech.mobile_number} />
      </DetailCard>
    ),
    letters: lettersSection,
    supervisor: (
      <DetailCard id="profile-supervisor" title="Supervisor">
        <DetailRow label="Has Supervisor" value={yesNo(tech.has_supervisor)} />
        <DetailRow label="Name" value={tech.supervisor_name} />
        <DetailRow label="Designation" value={tech.supervisor_designation} />
        <DetailRow label="Email" value={tech.supervisor_email} />
        <DetailRow label="Contact Number" value={tech.supervisor_contact_no} />
      </DetailCard>
    ),
    coverage: (
      <DetailCard id="profile-coverage" title="Service Coverage & Availability">
        <AreasOfTechnicalExpertiseView technicianId={technicianId} />
      </DetailCard>
    ),
    information: (
      <DetailCard id="profile-personal" title="Personal Information">
        <DetailRow label="Name with Initials" value={tech.name_with_initials} />
        <DetailRow label="NIC / Passport" value={tech.nic} />
        <DetailRow label="Gender" value={tech.gender} />
        <DetailRow label="Address" value={tech.address} />
        <DetailRow label="Land Phone" value={tech.phone_number} />
        <DetailRow label="Additional Comment" value={tech.additional_comment} />
      </DetailCard>
    ),
    documents: lettersSection,
  };

  return sections[section] || null;
}

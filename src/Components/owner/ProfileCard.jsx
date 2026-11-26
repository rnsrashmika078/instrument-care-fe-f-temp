import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Eye } from "lucide-react";
import DefaultProfileImage from "../../assets/images/profile-image.jpeg";
import { assetUrl } from "../utils/api";
import { API_BASE } from "../../config";

export default function ProfileCard({ technicianId }) {
  const { id: routeId } = useParams();
  const id = technicianId || routeId;
  const [tech, setTech] = useState(null);
  const [views, setViews] = useState(0);
  const viewLogged = useRef(false);

  const token = sessionStorage.getItem("token");
  const userId = sessionStorage.getItem("user_id");
  const impressionKey = `technician_impression_${userId || "guest"}_${id}`;

  useEffect(() => {
    const fetchTechnician = async () => {
      try {
        const response = await fetch(`${API_BASE}/user/dashboard/${id}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) throw new Error("Failed to fetch technician");
        const data = await response.json();
        setTech(data);
        setViews(Number(data.impressions) || 0);

        if (!viewLogged.current && !sessionStorage.getItem(impressionKey)) {
          viewLogged.current = true;
          sessionStorage.setItem(impressionKey, "1");
          try {
            const viewResponse = await fetch(
              `${API_BASE}/user/dashboard/${id}/impression`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
              }
            );
            if (!viewResponse.ok) throw new Error("Failed to record profile view");
            const viewData = await viewResponse.json();
            if (typeof viewData?.impressions === "number") {
              setViews(viewData.impressions);
            }
          } catch (viewError) {
            sessionStorage.removeItem(impressionKey);
            viewLogged.current = false;
            console.error("Error recording profile view:", viewError);
          }
        }
      } catch (error) {
        console.error("Error fetching technician:", error);
      }
    };

    fetchTechnician();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!tech) {
    return (
      <section className="rounded-xl border-2 border-gray-200 bg-white p-6 font-poppins text-sm text-gray-500 shadow-sm">
        Loading profile...
      </section>
    );
  }

  const profileImageUrl =
    (tech.picture && assetUrl(tech.picture)) || DefaultProfileImage;

  const name = [tech.first_name, tech.last_name]
    .filter((part) => part && String(part).trim())
    .join(" ");
  const fullName = name || "Technician";
  const displayName = [tech.title, fullName].filter(Boolean).join(" ");

  return (
    <section className="rounded-xl border-2 border-gray-200 bg-white p-6 font-poppins shadow-sm">
      <div className="flex flex-col items-center text-center">
        <img
          src={profileImageUrl}
          alt={fullName}
          className="h-24 w-24 flex-shrink-0 rounded-full object-cover ring-2 ring-gray-100 transition hover:scale-105"
        />
        <h2 className="mt-3 text-base font-bold leading-snug text-gray-900">
          {displayName}
        </h2>
        {tech.designation && (
          <p className="mt-0.5 text-sm text-gray-600">{tech.designation}</p>
        )}
        {tech.institute_name && (
          <p className="mt-1.5 text-xs text-gray-500">{tech.institute_name}</p>
        )}
        {tech.district && (
          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {tech.district}
          </span>
        )}
        <span
          className="mt-3 inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700 ring-1 ring-inset ring-orange-100"
          title="Total profile views"
        >
          <Eye className="h-3 w-3" aria-hidden="true" />
          {views.toLocaleString()} view{views === 1 ? "" : "s"}
        </span>
      </div>
    </section>
  );
}

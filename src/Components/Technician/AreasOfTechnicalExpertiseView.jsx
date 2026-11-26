import { useState, useEffect } from "react";
import { API_BASE } from "../../config";
import { SectionEmpty } from "../admin/TableUI";

const GROUPS = [
  { key: "technical_services", title: "Technical Services" },
  { key: "service_coverage", title: "Service Coverage" },
  { key: "availability", title: "Availability" },
];

function AreasOfTechnicalExpertiseView({ userId, technicianId }) {
  const token = sessionStorage.getItem("token");
  const [techId, setTechId] = useState(technicianId || null);
  const [areas, setAreas] = useState(null);

  useEffect(() => {
    if (technicianId) {
      setTechId(technicianId);
      return;
    }
    if (!userId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`${API_BASE}/tech/profile/${userId}`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();
        if (!cancelled) setTechId(data.id || null);
      } catch (error) {
        console.error(error);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, technicianId]);

  useEffect(() => {
    if (!techId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(
          `${API_BASE}/tech/profile/areas-of-expertise/${techId}`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await res.json();
        const grouped = data.data || {};

        if (!cancelled) setAreas(grouped);
      } catch (error) {
        console.error(error);
        if (!cancelled) setAreas({});
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [techId]);

  const groups = GROUPS.map(({ key, title }) => {
    const names = [];

    ((areas || {})[key] || []).forEach((row) => {
      const value = (row.value || "").trim();

      if (value.toLowerCase() === "other") {
        const label = row.other_specify ? row.other_specify.trim() : "Other";
        if (!names.includes(label)) names.push(label);
      } else if (value && !names.includes(value)) {
        names.push(value);
      }
    });

    return { key, title, names };
  });

  const hasAny = groups.some((group) => group.names.length > 0);

  return (
    <div className="space-y-4">
      {hasAny ? (
        groups.map(({ key, title, names }) => (
          <div key={key}>
            <p className="mb-1.5 text-sm font-medium text-gray-600">{title}</p>

            <div className="flex flex-wrap gap-1.5">
              {names.length > 0 ? (
                names.map((name, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-gray-200 bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700"
                  >
                    {name}
                  </span>
                ))
              ) : (
                <span className="text-xs text-gray-400">—</span>
              )}
            </div>
          </div>
        ))
      ) : (
        <SectionEmpty
          title="No service coverage details"
          message="No technical services, coverage or availability details have been added yet."
        />
      )}
    </div>
  );
}

export default AreasOfTechnicalExpertiseView;

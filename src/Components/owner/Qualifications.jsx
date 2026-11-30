import { useEffect, useState } from "react";
import { assetUrl } from "../utils/api";
import { fileNameFromPath } from "../utils/format";
import { API_BASE } from "../../config";
import { DetailRow, RecordsBadge, SectionCard, SectionEmpty } from "../admin/TableUI";

/**
 * Full-width Qualifications section for the read-only profile view. The data
 * used to be squeezed into the narrow identity column, so each entry now gets
 * a proper card in a two-up grid with room for every labelled field.
 */
export default function Qualifications({ technicianId, id = "profile-qualifications" }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!technicianId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`${API_BASE}/tech/certificates/${technicianId}`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("token")}`,
          },
        });
        const result = await res.json();
        if (!cancelled) setItems(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        console.error("Error fetching qualifications:", error);
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [technicianId]);

  return (
    <SectionCard
      id={id}
      title="Qualification"
      actions={
        !loading && items.length > 0 ? (
          <RecordsBadge
            count={items.length}
            noun={items.length === 1 ? "record" : "records"}
          />
        ) : null
      }
    >
      {loading ? (
        <SectionEmpty title="Loading qualifications..." />
      ) : items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((c, i) => (
            <article
              key={c.id || i}
              className="rounded-lg border border-gray-200 bg-white p-4 transition hover:border-gray-300 hover:bg-gray-50"
            >
              <div className="space-y-2">
                <DetailRow label="Qualification Name" value={c.certificate_name} />
                <DetailRow label="Company Name" value={c.oem_company_name} />
                <DetailRow label="Instrument Name" value={c.instrument_name} />
                <DetailRow label="Qualification Type" value={c.qualification_type} />
                <DetailRow label="Certificate Number" value={c.certificate_number} />
                <DetailRow label="Offered Institute" value={c.offered_institute} />
                <DetailRow label="Effective Date" value={c.issue_date} />
                <DetailRow label="Expiry Date" value={c.expiry_date} />
              </div>

              {c.certificate_file && (
                <div className="mt-2">
                  <DetailRow
                    label="Certificate File"
                    value={
                      <a
                        href={assetUrl(c.certificate_file)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {fileNameFromPath(c.certificate_file)}
                      </a>
                    }
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <SectionEmpty
          title="No qualifications"
          message="No qualifications have been added yet."
        />
      )}
    </SectionCard>
  );
}

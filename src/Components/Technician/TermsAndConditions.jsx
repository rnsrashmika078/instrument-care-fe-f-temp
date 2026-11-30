import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { API_BASE } from "../../config";
import { toast } from "react-toastify";
import { SectionCard, SectionEmpty } from "../admin/TableUI";
import { onInstituteStatus } from "../utils/profileCompletion";

const TERMS = [
    {
        key: "nid_term_1",
        text: "I hereby declare that the information and supporting documents provided for registration in the National Instrument Database (NID) are true and accurate to the best of my knowledge.",
    },
    {
        key: "nid_term_2",
        text: "I consent to the inclusion of my professional details in the Instrument Care Module of the National Instrument Database (NID) and understand that the information may be made available to registered users of the NID for the purposes of facilitating access to technical expertise in the repair, maintenance, calibration, and operation of scientific instruments.",
    },
    {
        key: "nid_term_3",
        text: "I acknowledge that inclusion in the NID does not constitute certification, accreditation, endorsement, or guarantee of competence by the National Science Foundation (NSF) and does not confer any entitlement to employment, professional recognition, or other privileges.",
    },
];

const INSTITUTE_TERM = {
    key: "nid_term_4",
    text: "Any work undertaken under the Instrument Care initiative will be performed outside regular office hours without affecting or hindering my official responsibilities.",
};

const TERM_KEY_ALIASES = {
    nid_term_1: ["nid_term_1", "term_1"],
    nid_term_2: ["nid_term_2", "term_2"],
    nid_term_3: ["nid_term_3", "term_3"],
    nid_term_4: ["nid_term_4", "term_4"],
};

const canonicalTermKey = (key) =>
    Object.keys(TERM_KEY_ALIASES).find((canonical) =>
        TERM_KEY_ALIASES[canonical].includes(key),
    ) || null;

const TermsAndConditions = forwardRef(function TermsAndConditions(
  { userId: userIdProp, technicianId, sectionId = "profile-terms", readOnly = false },
  ref,
) {
    const userId = userIdProp || sessionStorage.getItem("user_id");
    const token = sessionStorage.getItem("token");

    const [tech_id, setTechId] = useState(technicianId || null);
    const [checkedKeys, setCheckedKeys] = useState([]);
    const [termRows, setTermRows] = useState([]);
    const [hasInstitute, setHasInstitute] = useState(false);

    const [sectionErrors, setSectionErrors] = useState([]);

    const activeTerms = hasInstitute ? [...TERMS, INSTITUTE_TERM] : TERMS;

    useEffect(
        () =>
            onInstituteStatus((value) => {
                setHasInstitute(value);
                if (!value) {
                    setCheckedKeys((prev) =>
                        prev.filter((key) => key !== INSTITUTE_TERM.key),
                    );
                }
            }),
        [],
    );

    useEffect(() => {
        if (!technicianId) fetchTechnicianID();
        else fetchInstituteStatus(`${API_BASE}/user/dashboard/${technicianId}`);
    }, [technicianId]);

    const setInstituteFromProfile = (data) => {
        if (!data) return;

        setHasInstitute(
            Number(data.institute_id) > 0 ||
                Boolean((data.institute_name || "").trim()),
        );
    };

    const fetchInstituteStatus = async (url) => {
        try {
            const res = await fetch(url, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            setInstituteFromProfile(data);
        } catch (err) {
            console.error("Error fetching institute details:", err);
        }
    };

    const fetchTechnicianID = async () => {
        const res = await fetch(`${API_BASE}/tech/profile/${userId}`, {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        });
        const data = await res.json();
        setTechId(data.id || null);
        setInstituteFromProfile(data);
    };

    useEffect(() => {
        if (tech_id) {
            fetchTerms();
        }
    }, [tech_id]);

    const fetchTerms = async () => {
        try {
            const res = await fetch(`${API_BASE}/tech/terms/${tech_id}`, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            const rows = Array.isArray(data.data) ? data.data : [];
            const accepted = rows
                .filter((t) => t.accepted == 1)
                .map((t) => canonicalTermKey(t.term_key))
                .filter(Boolean);

            setTermRows(rows);
            setCheckedKeys((prev) =>
                [...new Set([...prev, ...accepted])],
            );
        } catch (err) {
            console.error("Error fetching terms and conditions:", err);
        }
    };

    const toggle = (key) => {
        setCheckedKeys((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );
    };

    const handleSave = async () => {
        if (!tech_id) {
            toast.warn("Please make sure your profile is loaded.");
            return false;
        }

        try {


            const payload = {
                terms: activeTerms.map((t) => ({
                    term_key: t.key,
                    term_text: t.text,
                    accepted: checkedKeys.includes(t.key) ? 1 : 0,
                })),
            };

            const res = await fetch(`${API_BASE}/tech/profile/terms/${tech_id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const result = await res.json();

            if (res.ok) {
                // All terms accepted, but this technician has no supervisor, so
                // the backend holds the status at Pending until the profile is
                // 100% complete. Say so instead of leaving them guessing.
                if (result?.awaiting_complete_profile) {
                    const completion = result.profile_completion || {};
                    toast.warn(
                        "All terms accepted, but your profile is " +
                            (completion.percent ?? 0) +
                            "% complete. Complete every section to move your status to Submitted.",
                        { autoClose: 8000 },
                    );
                }

                return true;
            } else {
                console.error(result);
                toast.error("Failed to save terms and conditions");
                return false;
            }
        } catch (err) {
            console.error("Error saving terms and conditions:", err);
            toast.error("Error saving terms and conditions");
            return false;
        }
    };

    const validate = () => {
        const msgs = [];
        const missing = activeTerms.filter((t) => !checkedKeys.includes(t.key));

        if (missing.length > 0) {
            msgs.push(
                `Please accept all ${activeTerms.length} terms${
                    missing.length
                        ? ` (${missing.length} not accepted)`
                        : ""
                }.`,
            );
        }

        setSectionErrors(msgs);
        return msgs;
    };

    const completion = () => {
        const done = activeTerms.filter((t) => checkedKeys.includes(t.key)).length;
        return { done, total: activeTerms.length };
    };

    useImperativeHandle(ref, () => ({
        validate,
        submit: handleSave,
        completion,
    }));

    if (readOnly) {
        const storedByKey = new Map(
            termRows
                .map((row) => [canonicalTermKey(row.term_key), row])
                .filter(([key]) => key),
        );

        const rows = activeTerms.map((term) => {
            const stored = storedByKey.get(term.key);
            return {
                term_key: term.key,
                term_text: term.text,
                accepted: stored
                    ? stored.accepted == 1
                        ? 1
                        : 0
                    : checkedKeys.includes(term.key)
                        ? 1
                        : 0,
            };
        });

        return (
            <SectionCard id={sectionId} title="Terms and Conditions">
                {rows.length > 0 ? (
                    <div className="space-y-3">
                        {rows.map((term, i) => {
                            const accepted = term.accepted == 1;
                            return (
                                <div
                                    key={term.term_key || i}
                                    className="flex items-start gap-3 rounded-lg border border-gray-200 p-4"
                                >
                                    <span
                                        className={`mt-0.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                            accepted
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-gray-100 text-gray-500"
                                        }`}
                                    >
                                        {accepted ? "✓" : "—"}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm text-gray-700">
                                            {term.term_text || "—"}
                                        </p>
                                        <p className={`mt-1 text-[11px] font-semibold ${accepted ? "text-emerald-700" : "text-gray-500"}`}>
                                            {accepted ? "Accepted" : "Not accepted"}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <SectionEmpty
                        title="No terms and conditions"
                        message="No terms and conditions are available for this technician."
                    />
                )}
            </SectionCard>
        );
    }

    return (
        <div id={sectionId} className="bg-white shadow-md rounded-2xl p-6 space-y-4 border-2 border-gray-200">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">
                  Terms and Conditions <span className="text-red-500">*</span>
                </h3>
                {sectionErrors.length > 0 && (
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-600 border border-red-200">
                        Needs attention
                    </span>
                )}
            </div>

            {sectionErrors.length > 0 && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-700 text-sm">
                    <ul className="list-disc list-inside space-y-1">
                        {sectionErrors.map((e, i) => (
                            <li key={i}>{e}</li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="space-y-3">
                {activeTerms.map((t) => (
                    <label
                        key={t.key}
                        className="flex items-start gap-3 bg-white border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition cursor-pointer"
                    >
                        <input
                            type="checkbox"
                            checked={checkedKeys.includes(t.key)}
                            onChange={() => toggle(t.key)}
                            className="term-checkbox"
                        />
                        <span className="text-sm text-gray-700">{t.text}</span>
                    </label>
                ))}
            </div>

            {/* <p className="text-xs text-gray-400">
                Placeholder text - to be replaced with the final terms.
            </p> */}
        </div>
    );
});

export default TermsAndConditions;

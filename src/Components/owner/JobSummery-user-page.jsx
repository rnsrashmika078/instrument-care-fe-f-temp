import React, { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import { Star } from "lucide-react";
import { API_BASE } from "../../config";
import { dateOnly } from "../utils/format";
import {
  DateField,
  FilterSelect,
  Pagination,
  RecordsBadge,
  SearchInput,
  StatusPill,
  TableCard,
  TableEmpty,
  TableHead,
  TableScroll,
  TableSkeleton,
  TableToolbar,
  Td,
  Th,
  Tr,
} from "../admin/TableUI";

const STATUS_OPTIONS = [
  { value: "All", label: "All Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "In Progress", label: "In Progress" },
  { value: "Completed", label: "Completed" },
  { value: "Cancelled", label: "Cancelled" },
];

export default function JobSummaryTable_UserPage() {
  const token = sessionStorage.getItem("token");
  const { id: techId } = useParams(); // Get technician ID from URL
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);


  // for pagination and search bar
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  // Filter jobs based on search, status and date range
  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return jobs.filter((job) => {
      const haystack = [
        job.instrument_name,
        job.institute_name,
        job.laboratory_name,
        job.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || haystack.includes(query);
      const matchesStatus = statusFilter === "All" || job.status === statusFilter;

      const jobDate = dateOnly(job.created_at || job.updated_at);
      const matchesDate =
        (!fromDate || (jobDate && jobDate >= fromDate)) &&
        (!toDate || (jobDate && jobDate <= toDate));

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [jobs, search, statusFilter, fromDate, toDate]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredJobs.length / recordsPerPage);
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * recordsPerPage,
    currentPage * recordsPerPage
  );

  useEffect(() => {
    if (!techId) return;

    const fetchServiceRequests = async () => {
      try {
        const response = await fetch(`${API_BASE}/user/service-request/${techId}`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          }
        });
        if (!response.ok) throw new Error("No data found or server error");
        const data = await response.json();
        // console.log("THis is data", data);
        setJobs(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching service requests:", error);
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchServiceRequests();
  }, [techId]);

  // return (
  //   <div className="bg-[#ffffff80] rounded-lg shadow-sm p-4 font-poppins">
  //     <div className="flex justify-between items-center mb-4">
  //       <h2 className="font-bold">Service Record</h2>
  //       {/* Search Bar */}
  //       <div className="mb-4">
  //         <input
  //           type="text"
  //           placeholder="Search records..."
  //           value={search}
  //           onChange={(e) => {
  //             setSearch(e.target.value);
  //             setCurrentPage(1); // reset to first page when searching
  //           }}
  //           className="w-full md:w-3/3 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-300"
  //         />
  //       </div>
  //     </div>

  //     <div className="overflow-x-auto">
  //       <div className="max-h-[420px] overflow-y-auto">
  //         <table className="w-full text-left text-sm border-collapse">
  //           <thead>
  //             <tr className="border-b">
  //               <th className="p-2">Instrument Name</th>
  //               <th className="p-2">Institute Name</th>
  //               <th className="p-2">Laboratory Name</th>
  //               <th className="p-2">Status</th>
  //               <th className="p-2">Rate</th>
  //             </tr>
  //           </thead>
  //           <tbody>
  //             {loading ? (
  //               <tr>
  //                 <td colSpan={5} className="text-center text-gray-500 italic p-4">
  //                   Loading...
  //                 </td>
  //               </tr>
  //             ) : jobs.length === 0 ? (
  //               <tr>
  //                 <td colSpan={5} className="text-center text-gray-500 italic p-4">
  //                   No job summaries found.
  //                 </td>
  //               </tr>
  //             ) : (
  //               paginatedJobs.map((job) => (
  //                 <tr key={job.id} className="border-b">
  //                   <td className="p-2">{job.instrument_name}</td>
  //                   <td className="p-2">{job.institute_name}</td>
  //                   <td className="p-2">-</td>
  //                   {/* <td className="p-2">{job.updated_at.split(" ")[0]}</td> */}
  //                   <td
  //                     className={`p-2 font-bold ${job.status === "In Progress"
  //                       ? "text-blue-500"
  //                       : job.status === "Cancelled"
  //                         ? "text-red-500"
  //                         : job.status === "Pending"
  //                           ? "text-yellow-500"
  //                           : job.status === "Completed"
  //                             ? "text-green-500"
  //                             : ""
  //                       }`}
  //                   >
  //                     {job.status}
  //                   </td>
  //                   <td className="p-2">
  //                     <div className="flex gap-1">
  //                       {job.rate > 0 ? (
  //                         [...Array(job.rate)].map((_, i) => (
  //                           <Star key={i} className="w-4 h-4 fill-orange-300 text-orange-500" />
  //                         ))
  //                       ) : null}
  //                     </div>
  //                   </td>
  //                   {/* <td className="p-2">4</td> need to insert a rate column in the database and fetch it here instead of hardcoding 4 */}
  //                 </tr>
  //               ))
  //             )}
  //           </tbody>
  //         </table>
  //       </div>
  //     </div>
  //     {/* Pagination */}
  //     {totalPages > 1 && (
  //       <div className="mt-4 flex justify-center gap-2">
  //         <button
  //           disabled={currentPage === 1}
  //           onClick={() => setCurrentPage((prev) => prev - 1)}
  //           className="px-3 py-1 border rounded disabled:opacity-50"
  //         >
  //           Prev
  //         </button>
  //         {Array.from({ length: totalPages }, (_, i) => (
  //           <button
  //             key={i}
  //             onClick={() => setCurrentPage(i + 1)}
  //             className={`px-3 py-1 border rounded ${currentPage === i + 1 ? "bg-orange-500 text-white" : ""
  //               }`}
  //           >
  //             {i + 1}
  //           </button>
  //         ))}
  //         <button
  //           disabled={currentPage === totalPages}
  //           onClick={() => setCurrentPage((prev) => prev + 1)}
  //           className="px-3 py-1 border rounded disabled:opacity-50"
  //         >
  //           Next
  //         </button>
  //       </div>
  //     )}
  //   </div>
  // );
  return (
    <>
      <TableCard>
        <TableHead
          title="Service Record"
          subtitle={
            loading
              ? "Loading records..."
              : `${filteredJobs.length} record${filteredJobs.length === 1 ? "" : "s"}`
          }
        />

        <TableToolbar>
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setCurrentPage(1);
            }}
            placeholder="Search by instrument, institute, status…"
          />
          <FilterSelect
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              setCurrentPage(1);
            }}
            options={STATUS_OPTIONS}
            className="sm:max-w-[10.5rem]"
          />
          <DateField
            label="From"
            value={fromDate}
            onChange={(value) => {
              setFromDate(value);
              setCurrentPage(1);
            }}
          />
          <DateField
            label="To"
            value={toDate}
            onChange={(value) => {
              setToDate(value);
              setCurrentPage(1);
            }}
          />
          <RecordsBadge count={filteredJobs.length} noun="records" />
        </TableToolbar>

        {loading ? (
          <TableSkeleton rows={8} columns={5} />
        ) : filteredJobs.length === 0 ? (
          <TableEmpty
            title="No service records"
            message="No records match the current search, status or date range."
            hint="Try clearing the filters"
          />
        ) : (
          <TableScroll maxHeight="max-h-[420px]">
            <thead>
              <tr>
                <Th>Instrument</Th>
                <Th>Institute</Th>
                <Th>Laboratory</Th>
                <Th>Status</Th>
                <Th>Rating</Th>
              </tr>
            </thead>
            <tbody>
              {paginatedJobs.map((job) => (
                <Tr key={job.id}>
                  <Td>
                    <span className="font-medium text-gray-800">
                      {job.instrument_name || "—"}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-gray-600">{job.institute_name || "—"}</span>
                  </Td>
                  <Td>
                    <span className="text-gray-500">{job.laboratory_name || "—"}</span>
                  </Td>
                  <Td>
                    <StatusPill status={job.status} />
                  </Td>
                  <Td>
                    <div className="flex gap-0.5">
                      {job.rate > 0 ? (
                        [...Array(job.rate)].map((_, k) => (
                          <Star key={k} className="h-4 w-4 fill-orange-400 text-orange-500" />
                        ))
                      ) : (
                        <span className="text-xs italic text-gray-300">—</span>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableScroll>
        )}
      </TableCard>

      <Pagination
        page={currentPage}
        totalPages={totalPages}
        total={filteredJobs.length}
        onPage={setCurrentPage}
        noun="records"
      />
    </>
  );
}

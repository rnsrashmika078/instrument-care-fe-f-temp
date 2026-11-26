import React from "react";
import { useParams } from "react-router-dom";
import Navbar from "../../Components/owner/Navbar";
import Footer from "../../Components/Common/Footer";
import ProfileSidebar from "../../Components/owner/ProfileSidebar";
import RequestHistoryTable from "../../Components/owner/RequestHistoryTable";

export default function RequestHistory() {
  const { id } = useParams();

  return (
    <>
      <Navbar />
      <div className="view-profile-flat cards-md-radius min-h-screen w-full bg-gradient-to-br from-orange-50/30 to-amber-50/30 px-3 py-4 md:px-6 md:py-6">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pt-14 md:flex-row md:pt-0">
          <ProfileSidebar technicianId={id} />

          <div className="min-w-0 flex-1">
            <h1 className="mb-4 text-xl font-bold text-gray-800 md:text-2xl">Previous Requests</h1>

            <div className="mt-4 flex flex-col gap-4">
              <RequestHistoryTable />
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

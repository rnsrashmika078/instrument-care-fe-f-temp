import React, { useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../../Components/owner/Navbar";
import Footer from "../../Components/Common/Footer";
import ProfileSidebar from "../../Components/owner/ProfileSidebar";
import ServiceRequestForm from "../../Components/owner/ServiceRequestForm";
import ServiceRequestSuccess from "../../Components/owner/ServiceRequestSuccess";

export default function ServiceRequest() {
  const { id } = useParams();
  const [showSuccess, setShowSuccess] = useState(false);

  return (
    <>
      <Navbar />
      <div className="view-profile-flat cards-md-radius min-h-screen w-full bg-gradient-to-br from-orange-50/30 to-amber-50/30 px-3 py-4 md:px-6 md:py-6">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pt-14 md:flex-row md:pt-0">
          <ProfileSidebar technicianId={id} />

          <div className="min-w-0 flex-1">
            <h1 className="mb-4 text-xl font-bold text-gray-800 md:text-2xl">Service Request</h1>

            <div className="mt-4 flex flex-col gap-4">
              {!showSuccess ? (
                <ServiceRequestForm onSend={() => setShowSuccess(true)} />
              ) : (
                <ServiceRequestSuccess onBack={() => setShowSuccess(false)} />
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

import React, { useState } from "react";
import Navbar from "./components/Navbar";
import CallInterface from "./components/CallInterface";
import Footer from "./components/Footer";
import emailjs from "@emailjs/browser";

const App: React.FC = () => {
  const [selectedAgent, setSelectedAgent] = useState<"dental" | "factory">("dental");

  // Dental agent stop call logic
  const stopDentalCall = async (
    callId: string | null,
    setStatus: (status: "idle" | "connecting" | "connected" | "ending") => void,
    setIsCallActive: (active: boolean) => void
  ) => {
    if (!callId) {
      console.error("No call ID available for processing");
      return;
    }

    try {
      setTimeout(async () => {
        try {
          const getCallID = await fetch(`https://api.retellai.com/v2/get-call/${callId}`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer key_31c35b40bde529d2eb00579bb673`,
            },
          });

          const data = await getCallID.json();

          // Dental-specific data structure
          const values = {
            callData: data.start_timestamp || "",
            serviceDesired: data.call_analysis?.custom_analysis_data?.reason_for_appointment || "",
            dateAndTime: data.call_analysis?.custom_analysis_data?.get_date_and_time || "",
            fullName: data.call_analysis?.custom_analysis_data?._full_name || "",
            email: data.call_analysis?.custom_analysis_data?.email || "",
            phone: data.call_analysis?.custom_analysis_data?.phone || "",
            birthday: data.call_analysis?.custom_analysis_data?.birthday || "",
            reasonForAppointment: data.call_analysis?.custom_analysis_data?.reason_for_appointment || "",
            dentalInsurance: data.call_analysis?.custom_analysis_data?.detal_insurance || "", // Note: "detal_insurance" typo retained from original
            callSummary: data.call_analysis?.call_summary || "",
            transcript: data.transcript || "",
            recording: data.recording_url || "",
          };

          // Submit to dental-specific endpoint
          await fetch("https://bitrox-dental.vercel.app/submit", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
          });

          // Send email for dental agent
          emailjs
            .send(
              "service_4aeezgn",
              "template_e1h3mb8",
              {
                name: data.call_analysis?.custom_analysis_data?._full_name,
                email: data.call_analysis?.custom_analysis_data?.email,
                date: data.call_analysis?.custom_analysis_data?.get_date_and_time,
              },
              { publicKey: "x9lzwA0HaG0gyPS8A" }
            )
            .then(
              () => {
                console.log("Dental email sent successfully!");
              },
              (error) => {
                console.error("Dental email failed:", error.text);
              }
            );
        } catch (error) {
          console.error("Error processing dental call data:", error);
        }
      }, 5000);
    } catch (error) {
      console.error("Error in dental stop call:", error);
    }
  };

  // Factory agent stop call logic
  const stopFactoryCall = async (
    callId: string | null,
    setStatus: (status: "idle" | "connecting" | "connected" | "ending") => void,
    setIsCallActive: (active: boolean) => void
  ) => {
    if (!callId) {
      console.error("No call ID available for processing");
      return;
    }

    try {
      setTimeout(async () => {
        try {
          const getCallID = await fetch(`https://api.retellai.com/v2/get-call/${callId}`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer key_31c35b40bde529d2eb00579bb673`,
            },
          });

          const data = await getCallID.json();

          // Factory-specific data structure
          const values = {
            callId: callId,
            timestamp: data.start_timestamp || "",
            callSummary: data.call_analysis?.call_summary || "",
            transcript: data.transcript || "",
            recordingUrl: data.recording_url || "",
            // Example: Factory-specific fields (customize as needed)
            factoryOrderId: data.call_analysis?.custom_analysis_data?.order_id || "",
            productDetails: data.call_analysis?.custom_analysis_data?.product_details || "",
            customerName: data.call_analysis?.custom_analysis_data?.customer_name || "",
            contactEmail: data.call_analysis?.custom_analysis_data?.email || "",
          };

          // Submit to factory-specific endpoint (example endpoint, replace with actual)
          await fetch("https://bitrox-factory.vercel.app/submit", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
          });

          // Send email for factory agent (example, customize as needed)
          emailjs
            .send(
              "service_factory_example", // Replace with actual EmailJS service ID
              "template_factory_example", // Replace with actual EmailJS template ID
              {
                name: data.call_analysis?.custom_analysis_data?.customer_name || "",
                email: data.call_analysis?.custom_analysis_data?.email || "",
                order_id: data.call_analysis?.custom_analysis_data?.order_id || "",
              },
              { publicKey: "factory_public_key_example" } // Replace with actual EmailJS public key
            )
            .then(
              () => {
                console.log("Factory email sent successfully!");
              },
              (error) => {
                console.error("Factory email failed:", error.text);
              }
            );
        } catch (error) {
          console.error("Error processing factory call data:", error);
        }
      }, 5000);
    } catch (error) {
      console.error("Error in factory stop call:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 py-12">
        <div className="max-w-4xl mx-auto p-6">
          {/* Agent Selection */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8 border border-gray-200 text-center">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Select Agent</h3>
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => setSelectedAgent("dental")}
                className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                  selectedAgent === "dental"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Dental Agent
              </button>
              <button
                onClick={() => setSelectedAgent("factory")}
                className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                  selectedAgent === "factory"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Factory Agent
              </button>
            </div>
          </div>
          {/* Render CallInterface with the selected agent_id and stopCall handler */}
          <CallInterface
            agentId={
              selectedAgent === "dental"
                ? 'agent_0a868742cbdda518e350abb805'
                : "agent_11b40a9ec4a2a1a2ebe33e0c92"
            }
            agentName={selectedAgent.charAt(0).toUpperCase() + selectedAgent.slice(1)}
            onStopCall={selectedAgent === "dental" ? stopDentalCall : stopFactoryCall}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;
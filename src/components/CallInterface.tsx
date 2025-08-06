import React, { useState, useEffect } from "react";
import { RetellWebClient } from "retell-client-js-sdk";
import { Phone, PhoneCall, Mic, Volume2, Loader2, CheckCircle, XCircle } from 'lucide-react';
import emailjs from '@emailjs/browser';

const CallInterface: React.FC = () => {
  const [retellWebClient] = useState(new RetellWebClient());
  const [isCallActive, setIsCallActive] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [callId, setCallId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedMic, setSelectedMic] = useState<string>("default");
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>("");
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'ending'>('idle');

  // Fetch available audio devices
  const fetchDevices = async () => {
    try {
      const deviceInfos = await navigator.mediaDevices.enumerateDevices();
      const audioDevices = deviceInfos.filter(
        (device) => device.kind === "audioinput" || device.kind === "audiooutput"
      );
      setDevices(audioDevices);
      if (audioDevices.length) {
        setSelectedMic(audioDevices.find((d) => d.kind === "audioinput")?.deviceId || "default");
        setSelectedSpeaker(audioDevices.find((d) => d.kind === "audiooutput")?.deviceId || "");
      }
    } catch (error) {
      console.error("Error fetching devices:", error);
    }
  };

  // Fetch the access token from the API
  const fetchAccessToken = async () => {
    try {
      setLoading(true);
      const response = await fetch("https://api.retellai.com/v2/create-web-call", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer key_31c35b40bde529d2eb00579bb673`,
        },
        body: JSON.stringify({
          agent_id: `agent_11b40a9ec4a2a1a2ebe33e0c92`,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch token: ${response.status}`);
      }

      const data = await response.json();
      setCallId(data.call_id);
      setAccessToken(data.access_token);
    } catch (error) {
      console.error("Error fetching access token:", error);
    } finally {
      setLoading(false);
    }
  };

  // Start the call
  const startCall = async () => {
    if (!accessToken) {
      console.error("Access token not available");
      return;
    }

    try {
      setStatus('connecting');
      await retellWebClient.startCall({
        accessToken,
        sampleRate: 24000,
        captureDeviceId: selectedMic,
        playbackDeviceId: selectedSpeaker,
        emitRawAudioSamples: false,
      });

      setIsCallActive(true);
      setStatus('connected');
    } catch (error) {
      console.error("Error starting call:", error);
      setStatus('idle');
    }
  };

  const sendEmail = (data: Record<string, any>, serviceID: string, templateId: string, publicKey: any) => {
    emailjs
      .send(serviceID, templateId, data, { publicKey })
      .then(
        () => {
          console.log('Email sent successfully!');
        },
        (error) => {
          console.log('Email failed...', error.text);
        },
      );
  };

  // Stop the call
  const stopCall = async () => {
    try {
      setStatus('ending');
      retellWebClient.stopCall();
      setIsCallActive(false);
      setStatus('idle');
      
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
          
          const values = {
            callData: data.start_timestamp || "",
            serviceDesired: data.call_analysis?.custom_analysis_data?.reason_for_appointment || "",
            dateAndTime: data.call_analysis?.custom_analysis_data?.get_date_and_time || "",
            fullName: data.call_analysis?.custom_analysis_data?._full_name || "",
            email: data.call_analysis?.custom_analysis_data?.email || "",
            phone: data.call_analysis?.custom_analysis_data?.phone || "",
            birthday: data.call_analysis?.custom_analysis_data?.birthday || "",
            reasonForAppointment: data.call_analysis?.custom_analysis_data?.reason_for_appointment || "",
            dentalInsurance: data.call_analysis?.custom_analysis_data?.detal_insurance || "",
            callSummary: data.call_analysis?.call_summary || "",
            transcript: data.transcript || "",
            recording: data.recording_url || "",
          };
      
          await fetch("https://bitrox-dental.vercel.app/submit", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
          });
      
          sendEmail(
            {
              name: data.call_analysis?.custom_analysis_data?._full_name,
              email: data.call_analysis?.custom_analysis_data?.email,
              date: data.call_analysis?.custom_analysis_data?.get_date_and_time
            },
            "service_4aeezgn",
            "template_e1h3mb8",
            "x9lzwA0HaG0gyPS8A"
          );
        } catch (error) {
          console.error("Error in processing:", error);
        }
      }, 5000);
      
    } catch (error) {
      console.error("Error stopping call:", error);
      setStatus('idle');
    }
  };

  // Event listeners
  useEffect(() => {
    fetchDevices();

    retellWebClient.on("call_started", () => {
      console.log("Call started");
      setStatus('connected');
    });
    
    retellWebClient.on("call_ended", () => {
      console.log("Call ended");
      setIsCallActive(false);
      setStatus('idle');
    });
    
    retellWebClient.on("error", (error) => {
      console.error("Error occurred:", error);
      stopCall();
    });

    retellWebClient.on("agent_start_talking", () => {
      console.log("Agent started talking");
    });
    
    retellWebClient.on("agent_stop_talking", () => {
      console.log("Agent stopped talking");
    });

    return () => {
      retellWebClient.stopCall();
    };
  }, [retellWebClient]);

  const getStatusIcon = () => {
    switch (status) {
      case 'connecting':
        return <Loader2 className="h-5 w-5 animate-spin" />;
      case 'connected':
        return <CheckCircle className="h-5 w-5" />;
      case 'ending':
        return <XCircle className="h-5 w-5" />;
      default:
        return <Phone className="h-5 w-5" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connecting':
        return 'Connecting...';
      case 'connected':
        return 'Connected';
      case 'ending':
        return 'Ending call...';
      default:
        return 'Ready to connect';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'connecting':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'connected':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'ending':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header Card */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl p-8 mb-8 shadow-lg">
        <div className="text-center">
          <PhoneCall className="h-16 w-16 mx-auto mb-4 opacity-90" />
          <h2 className="text-3xl font-bold mb-2">Professional Web Call System</h2>
          <p className="text-blue-100 text-lg">Connect instantly with our advanced voice technology</p>
        </div>
      </div>

      {/* Status Card */}
      <div className={`border-2 rounded-xl p-6 mb-8 ${getStatusColor()}`}>
        <div className="flex items-center justify-center space-x-3">
          {getStatusIcon()}
          <span className="text-lg font-semibold">{getStatusText()}</span>
        </div>
      </div>

      {/* Main Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Connection Setup */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Phone className="h-6 w-6 mr-3 text-blue-600" />
            Connection Setup
          </h3>
          
          <div className="space-y-4">
            <button
              onClick={fetchAccessToken}
              disabled={loading || isCallActive}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 
                       text-white font-semibold py-3 px-6 rounded-lg transition-colors 
                       duration-200 flex items-center justify-center space-x-2"
            >
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
              <span>{loading ? "Initializing..." : "Initialize Call System"}</span>
            </button>

            {accessToken && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 text-sm font-medium">
                  ✓ System initialized successfully. Ready to start call.
                </p>
              </div>
            )}

            {!accessToken && !loading && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-gray-600 text-sm">
                  Click "Initialize Call System" to prepare for your call.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Audio Settings */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Volume2 className="h-6 w-6 mr-3 text-blue-600" />
            Audio Settings
          </h3>

          {devices.length > 0 ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Mic className="h-4 w-4 mr-2" />
                  Microphone
                </label>
                <select
                  value={selectedMic}
                  onChange={(e) => setSelectedMic(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 
                           focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  disabled={isCallActive}
                >
                  {devices
                    .filter((d) => d.kind === "audioinput")
                    .map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || "Default Microphone"}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Volume2 className="h-4 w-4 mr-2" />
                  Speaker
                </label>
                <select
                  value={selectedSpeaker}
                  onChange={(e) => setSelectedSpeaker(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 
                           focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  disabled={isCallActive}
                >
                  {devices
                    .filter((d) => d.kind === "audiooutput")
                    .map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || "Default Speaker"}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-gray-600 text-sm">Loading audio devices...</p>
            </div>
          )}
        </div>
      </div>

      {/* Call Controls */}
      {accessToken && (
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
          <div className="text-center space-y-6">
            <h3 className="text-2xl font-bold text-gray-900">Call Controls</h3>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center max-w-md mx-auto">
              <button
                onClick={startCall}
                disabled={isCallActive || status === 'connecting'}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 
                         text-white font-semibold py-4 px-8 rounded-xl transition-all 
                         duration-200 flex items-center justify-center space-x-3
                         shadow-lg hover:shadow-xl transform hover:-translate-y-1
                         disabled:transform-none disabled:shadow-lg"
              >
                {status === 'connecting' ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <PhoneCall className="h-6 w-6" />
                )}
                <span className="text-lg">
                  {status === 'connecting' ? 'Connecting...' : 'Start Call'}
                </span>
              </button>

              <button
                onClick={stopCall}
                disabled={!isCallActive && status !== 'connected'}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 
                         text-white font-semibold py-4 px-8 rounded-xl transition-all 
                         duration-200 flex items-center justify-center space-x-3
                         shadow-lg hover:shadow-xl transform hover:-translate-y-1
                         disabled:transform-none disabled:shadow-lg"
              >
                <XCircle className="h-6 w-6" />
                <span className="text-lg">End Call</span>
              </button>
            </div>

            {isCallActive && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mt-6">
                <div className="flex items-center justify-center space-x-3 mb-4">
                  <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-blue-800 font-semibold text-lg">Call in Progress</span>
                </div>
                <p className="text-blue-600 text-sm">
                  You are now connected. Speak clearly into your microphone.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CallInterface;
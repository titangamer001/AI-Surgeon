import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Detection, SurgicalEvent, VideoMetadata, MicroInstruction, PreOpScan, AppMode } from './types';
import { MOCK_DETECTION_SCRIPT, DEMO_VIDEOS, MOCK_FAULT_ANALYSIS_EVENTS } from './constants';
import { analyzeSurgicalFrame } from './services/geminiService';
import VideoPlayer from './components/VideoPlayer';
import ControlPanel from './components/ControlPanel';
import Disclaimer from './components/Disclaimer';
import { Settings, Shield, UploadCloud, PlayCircle } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [mode, setMode] = useState<AppMode>('analysis');
  const [currentVideo, setCurrentVideo] = useState<VideoMetadata>(DEMO_VIDEOS[0]);
  const [currentTime, setCurrentTime] = useState(0);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [events, setEvents] = useState<SurgicalEvent[]>([]);
  const [currentNarration, setCurrentNarration] = useState<string | null>(null);
  const [activeMicroInstruction, setActiveMicroInstruction] = useState<MicroInstruction | undefined>(undefined);
  const [preOpScan, setPreOpScan] = useState<PreOpScan | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const analysisIntervalRef = useRef<number | null>(null);

  // Capture Frame from Video
  const captureFrame = useCallback((): string | null => {
    if (!videoRef.current) return null;
    const video = videoRef.current;
    
    // Safety check for ready state
    if (video.readyState < 2) return null;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth / 2; // Downscale for performance
    canvas.height = video.videoHeight / 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Check if frame is empty (black)
    const frameData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = frameData.data;
    let hasContent = false;
    for(let i = 0; i < data.length; i += 4) {
        // Check for non-black pixels
        if(data[i] > 10 || data[i+1] > 10 || data[i+2] > 10) {
            hasContent = true;
            break;
        }
    }
    
    if (!hasContent) {
        console.warn("Skipping empty black frame");
        return null;
    }

    return canvas.toDataURL('image/jpeg', 0.8);
  }, []);

  // Run Analysis on Current Frame
  const runAnalysis = useCallback(async () => {
    if (isAnalyzing || !videoRef.current) return;
    
    // Double check video readiness
    if (videoRef.current.readyState < 2) {
        console.log("Video not ready for analysis yet.");
        return;
    }

    setIsAnalyzing(true);
    
    const time = videoRef.current.currentTime;
    const imageBase64 = captureFrame();
    
    if (!imageBase64) {
        setIsAnalyzing(false);
        // If capture failed (e.g. black frame), try again shortly
        return;
    }

    setCurrentNarration("Analyzing frame anatomy & faults...");

    try {
        const result = await analyzeSurgicalFrame(detections, time, imageBase64);
        
        // Log result for debugging
        console.log("Gemini Analysis:", result);

        // Update Narration immediately
        setCurrentNarration(result.severity === 'low' ? `Normal: ${result.explain}` : `ALERT: ${result.suggestion}`);

        // Only add significant events to timeline
        if (result.severity !== 'low' || mode === 'emergency' || events.length === 0) {
            const newEvent: SurgicalEvent = {
                id: `scan-${Date.now()}`,
                timestamp: time,
                type: result.severity === 'critical' || result.severity === 'high' ? 'fault' : 'risk',
                description: result.explain,
                severity: result.severity,
                confidence: result.confidence,
                verified: null,
                complicationPrediction: result.complication,
                correctiveAction: result.correction,
                microInstruction: {
                    text: result.correction || result.suggestion,
                    action: 'fix',
                }
            };

            setEvents(prev => {
                // Deduplicate repetitive messages
                if (prev.length > 0 && prev[prev.length - 1].description === newEvent.description) return prev;
                return [...prev, newEvent];
            });

            if (result.correction) {
                setActiveMicroInstruction(newEvent.microInstruction);
                // Clear instruction after 6s
                setTimeout(() => setActiveMicroInstruction(undefined), 6000);
            }
        } 
    } catch (e) {
        console.error("Analysis error", e);
        setCurrentNarration("Analysis failed. Retrying...");
    } finally {
        setIsAnalyzing(false);
    }
  }, [isAnalyzing, detections, mode, captureFrame, events]);


  // Auto-Analysis Loop for Emergency Mode
  useEffect(() => {
    if (mode === 'emergency' && currentVideo.type === 'upload') {
        // Run analysis every 4 seconds if in emergency mode and watching a custom video
        analysisIntervalRef.current = window.setInterval(() => {
            if (videoRef.current && !videoRef.current.paused && videoRef.current.readyState >= 2) {
                runAnalysis();
            }
        }, 4000);
    } else {
        if (analysisIntervalRef.current) clearInterval(analysisIntervalRef.current);
    }
    return () => { if (analysisIntervalRef.current) clearInterval(analysisIntervalRef.current); };
  }, [mode, currentVideo, runAnalysis]);


  // Logic to process frame updates (Simulated Data Fallback)
  const handleTimeUpdate = useCallback(async (time: number) => {
    setCurrentTime(time);
    
    // Only use mock script if we are in demo mode
    if (currentVideo.type === 'demo') {
        const roundedTime = Math.floor(time);
        const currentDetections = MOCK_DETECTION_SCRIPT[roundedTime] || [];
        setDetections(currentDetections);
    } else {
        setDetections([]); // Clear CV detections for uploads as we rely on Gemini Vision
    }
  }, [currentVideo]);

  const handleVerify = (id: string, verified: boolean) => {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, verified } : e));
  };

  const handleExport = () => {
    const report = {
      mode,
      meta: { video: currentVideo.title, date: new Date().toISOString() },
      events: events.filter(e => e.verified !== false)
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `surgeon-copilot-${mode}-${Date.now()}.json`;
    a.click();
  };

  // Pre-Op Handlers
  const handleUploadScan = (file: File) => {
    const url = URL.createObjectURL(file);
    setPreOpScan({ id: `scan-${Date.now()}`, name: file.name, url, opacity: 0.5 });
  };
  const handleUpdateScanOpacity = (opacity: number) => preOpScan && setPreOpScan({ ...preOpScan, opacity });
  const handleRemoveScan = () => preOpScan && (URL.revokeObjectURL(preOpScan.url), setPreOpScan(null));

  // Video Upload Handler
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const url = URL.createObjectURL(file);
          
          setCurrentVideo({
              id: 'upload-' + Date.now(),
              title: file.name,
              duration: 0,
              url,
              type: 'upload'
          });
          setEvents([]); 
          setDetections([]);
          setCurrentNarration("Video uploaded. Initializing...");

          // Wait for the video element to be available and loaded
          // We use a short timeout to let React render the new video src
          setTimeout(() => {
              if (videoRef.current) {
                  const vid = videoRef.current;
                  
                  // Setup one-time listener to analyze once enough data is loaded
                  const onLoadedData = () => {
                      // Skip first second to avoid black frames at 0:00
                      vid.currentTime = 1.0; 
                      setCurrentNarration("Video loaded. Scanning initial frame...");
                      
                      const onSeeked = () => {
                          runAnalysis(); // Run initial analysis
                          vid.removeEventListener('seeked', onSeeked);
                      };
                      vid.addEventListener('seeked', onSeeked);
                      vid.removeEventListener('loadeddata', onLoadedData);
                  };
                  
                  vid.addEventListener('loadeddata', onLoadedData);
              }
          }, 500);
      }
  };

  const handleSeek = (time: number) => {
      if (videoRef.current) videoRef.current.currentTime = time;
  };

  return (
    <div className={`flex flex-col h-screen overflow-hidden ${mode === 'emergency' ? 'border-4 border-red-600' : ''}`}>
      <Disclaimer />
      
      {/* Top Bar */}
      <header className={`${mode === 'emergency' ? 'bg-red-950' : 'bg-slate-900'} border-b border-slate-700 h-14 flex items-center justify-between px-6 z-10 transition-colors duration-500`}>
        <div className="flex items-center space-x-3">
          <div className={`${mode === 'emergency' ? 'bg-red-600 animate-pulse' : 'bg-indigo-600'} p-1.5 rounded-lg`}>
            <Shield className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            AI Surgeon's <span className={mode === 'emergency' ? 'text-red-400' : 'text-indigo-400'}>Co-Pilot</span>
          </h1>
          {mode === 'emergency' && <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded animate-pulse">EMERGENCY ACTIVE</span>}
        </div>

        <div className="flex items-center space-x-4">
            {/* Main Video Upload */}
            <div className="relative">
                <input type="file" id="video-upload" className="hidden" accept="video/*" onChange={handleVideoUpload} />
                <label htmlFor="video-upload" className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium py-1.5 px-3 rounded flex items-center transition-colors">
                    <UploadCloud className="w-4 h-4 mr-2" /> Upload Surgery Video
                </label>
            </div>

            <div className="flex bg-slate-800 rounded-lg p-1">
                {DEMO_VIDEOS.map(v => (
                    <button 
                        key={v.id}
                        onClick={() => { setCurrentVideo(v); setEvents([]); setDetections([]); }}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${currentVideo.id === v.id ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    >
                        {v.title.replace('Laparoscopic ', '')}
                    </button>
                ))}
            </div>
            <button className="text-slate-400 hover:text-white">
                <Settings className="w-5 h-5" />
            </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Video Area */}
        <div className="flex-1 relative bg-black flex flex-col">
            <div className="flex-1 relative">
                <VideoPlayer 
                    ref={videoRef}
                    url={currentVideo.url} 
                    detections={detections}
                    microInstruction={activeMicroInstruction}
                    onTimeUpdate={handleTimeUpdate}
                    preOpScan={preOpScan}
                />
            </div>
        </div>

        {/* Right: Controls */}
        <ControlPanel 
            mode={mode}
            setMode={setMode}
            events={events} 
            currentNarration={currentNarration}
            onVerify={handleVerify}
            onExportReport={handleExport}
            preOpScan={preOpScan}
            onUploadScan={handleUploadScan}
            onUpdateScanOpacity={handleUpdateScanOpacity}
            onRemoveScan={handleRemoveScan}
            onSeek={handleSeek}
            onAnalyzeNow={runAnalysis}
            isAnalyzing={isAnalyzing}
        />
      </div>
    </div>
  );
};

export default App;
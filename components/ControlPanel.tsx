import React, { useRef, useEffect } from 'react';
import { SurgicalEvent, RiskLevel, PreOpScan, AppMode } from '../types';
import { Mic, CheckCircle, XCircle, Activity, Download, Upload, Image as ImageIcon, Trash2, AlertOctagon, BrainCircuit, Stethoscope, ScanEye, Loader2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface ControlPanelProps {
  mode: AppMode;
  setMode: (m: AppMode) => void;
  events: SurgicalEvent[];
  currentNarration: string | null;
  onVerify: (id: string, verified: boolean) => void;
  onExportReport: () => void;
  preOpScan: PreOpScan | null;
  onUploadScan: (file: File) => void;
  onUpdateScanOpacity: (opacity: number) => void;
  onRemoveScan: () => void;
  onSeek: (time: number) => void;
  onAnalyzeNow: () => void;
  isAnalyzing: boolean;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
    mode,
    setMode,
    events, 
    currentNarration, 
    onVerify, 
    onExportReport,
    preOpScan,
    onUploadScan,
    onUpdateScanOpacity,
    onRemoveScan,
    onSeek,
    onAnalyzeNow,
    isAnalyzing
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const getSeverityStyles = (s: RiskLevel) => {
    switch (s) {
      case 'critical': return { bg: 'bg-red-950/40', border: 'border-red-500', text: 'text-red-400' };
      case 'high': return { bg: 'bg-orange-950/40', border: 'border-orange-500', text: 'text-orange-400' };
      case 'medium': return { bg: 'bg-yellow-950/40', border: 'border-yellow-500', text: 'text-yellow-400' };
      default: return { bg: 'bg-slate-800', border: 'border-slate-700', text: 'text-slate-300' };
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        onUploadScan(e.target.files[0]);
    }
  };

  return (
    <div className={`flex flex-col h-full border-l w-full lg:w-96 shadow-2xl transition-colors duration-500 ${mode === 'emergency' ? 'bg-red-950 border-red-800' : 'bg-slate-900 border-slate-700'}`}>
      
      {/* Mode Switcher */}
      <div className={`p-4 border-b flex flex-col gap-3 ${mode === 'emergency' ? 'bg-red-900/20 border-red-800' : 'bg-slate-800 border-slate-700'}`}>
        <div className="flex justify-between items-center">
            <h2 className={`font-bold text-lg flex items-center ${mode === 'emergency' ? 'text-red-100' : 'text-slate-100'}`}>
            {mode === 'emergency' ? <AlertOctagon className="w-6 h-6 mr-2 text-red-500 animate-pulse" /> : <BrainCircuit className="w-5 h-5 mr-2 text-indigo-400" />}
            {mode === 'emergency' ? 'EMERGENCY MODE' : 'AI Analysis Mode'}
            </h2>
        </div>
        
        <div className="flex bg-black/20 p-1 rounded-lg">
            <button 
                onClick={() => setMode('analysis')}
                className={`flex-1 py-1.5 text-xs font-bold rounded transition-colors ${mode === 'analysis' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
                ANALYSIS
            </button>
            <button 
                onClick={() => setMode('emergency')}
                className={`flex-1 py-1.5 text-xs font-bold rounded transition-colors ${mode === 'emergency' ? 'bg-red-600 text-white animate-pulse' : 'text-slate-400 hover:text-white'}`}
            >
                EMERGENCY
            </button>
        </div>
      </div>

      {/* Live Narration / Guidance */}
      <div className={`p-4 border-b min-h-[120px] ${mode === 'emergency' ? 'bg-red-900/10 border-red-800' : 'bg-slate-800/50 border-slate-700'}`}>
        <h3 className="text-xs uppercase tracking-wider opacity-70 mb-2 flex items-center justify-between">
            <span className="flex items-center"><Mic className="w-3 h-3 mr-1" /> {mode === 'emergency' ? 'Active Guidance' : 'Procedure Log'}</span>
            {isAnalyzing && <span className="flex items-center text-indigo-400 animate-pulse"><Loader2 className="w-3 h-3 mr-1 animate-spin"/> Processing</span>}
        </h3>
        {mode === 'emergency' ? (
             <div className="text-xl font-black text-white leading-tight">
                {currentNarration || "System Ready. Monitoring..."}
             </div>
        ) : (
            <div className="flex flex-col h-full justify-between">
                <p className="text-sm font-mono text-cyan-300 leading-relaxed mb-2">
                    {currentNarration || "Analysis module ready. Upload video to begin."}
                </p>
                <button 
                    onClick={onAnalyzeNow}
                    disabled={isAnalyzing}
                    className="self-end bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 text-indigo-200 text-xs px-3 py-1.5 rounded flex items-center transition-colors disabled:opacity-50"
                >
                    {isAnalyzing ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <ScanEye className="w-3 h-3 mr-1" />}
                    Analyze Frame
                </button>
            </div>
        )}
      </div>

      {/* Analysis UI specific - PreOp */}
      {mode === 'analysis' && (
        <div className="p-4 border-b border-slate-700 bg-slate-800/20">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 mb-2 flex items-center">
                <ImageIcon className="w-3 h-3 mr-1" /> Pre-Op Context
            </h3>
            
            {!preOpScan ? (
                <div 
                    className="border border-dashed border-slate-600 rounded-lg p-3 text-center hover:bg-slate-800 transition-colors cursor-pointer group"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Upload className="w-5 h-5 text-slate-500 mx-auto mb-1 group-hover:text-indigo-400" />
                    <span className="text-[10px] text-slate-400 group-hover:text-slate-200">Upload DICOM</span>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.dcm" onChange={handleFileChange} />
                </div>
            ) : (
                <div className="bg-slate-800 rounded-lg p-2 border border-slate-700 flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-300 truncate max-w-[150px]">{preOpScan.name}</span>
                    <input type="range" min="0" max="1" step="0.1" value={preOpScan.opacity} onChange={(e) => onUpdateScanOpacity(parseFloat(e.target.value))} className="w-20 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer" />
                    <Trash2 className="w-3 h-3 text-slate-500 cursor-pointer hover:text-red-400" onClick={onRemoveScan} />
                </div>
            )}
        </div>
      )}

      {/* Events Timeline */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        <h3 className="text-xs uppercase tracking-wider opacity-50 mb-2">
            {mode === 'emergency' ? 'Critical Actions Detected' : 'Identified Faults & Risks'}
        </h3>
        
        {events.length === 0 && (
            <div className="opacity-40 text-sm text-center py-8 italic">
                {isAnalyzing ? "Scanning..." : "No anomalies detected yet."}
            </div>
        )}

        {events.map((event) => {
            const style = getSeverityStyles(event.severity);
            return (
                <div 
                    key={event.id} 
                    className={`p-3 rounded-lg border ${style.bg} ${style.border} cursor-pointer hover:opacity-80 transition-opacity`}
                    onClick={() => onSeek(event.timestamp)}
                >
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-mono opacity-70">
                            {new Date(event.timestamp * 1000).toISOString().substr(14, 5)}
                        </span>
                        {event.type === 'fault' && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-red-600 text-white">
                                FAULT
                            </span>
                        )}
                    </div>
                    
                    <p className={`text-sm font-bold mb-1 ${style.text}`}>{event.description}</p>
                    
                    {/* Complication & Correction Section */}
                    {(event.complicationPrediction || event.correctiveAction) && (
                        <div className="mt-2 text-xs bg-black/30 p-2 rounded space-y-1">
                            {event.complicationPrediction && (
                                <div className="text-red-300">
                                    <span className="font-bold">Complication:</span> {event.complicationPrediction}
                                </div>
                            )}
                            {event.correctiveAction && (
                                <div className="text-green-300">
                                    <span className="font-bold">Correction:</span> {event.correctiveAction}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            );
        })}
      </div>

      <div className={`p-4 border-t ${mode === 'emergency' ? 'bg-red-900/20 border-red-800' : 'bg-slate-800 border-slate-700'}`}>
        <button 
            onClick={onExportReport}
            className={`w-full font-bold py-3 px-4 rounded shadow-lg flex items-center justify-center transition-colors ${mode === 'emergency' ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
        >
            <Download className="w-4 h-4 mr-2" /> Export {mode === 'emergency' ? 'Incident Log' : 'Analysis Report'}
        </button>
      </div>

    </div>
  );
};

export default ControlPanel;
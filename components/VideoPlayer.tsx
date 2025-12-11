import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { Detection, MicroInstruction, PreOpScan } from '../types';
import OverlayLayer from './OverlayLayer';
import { Play, Pause, Maximize } from 'lucide-react';

interface VideoPlayerProps {
  url: string;
  detections: Detection[];
  microInstruction?: MicroInstruction;
  onTimeUpdate: (time: number) => void;
  preOpScan?: PreOpScan | null;
}

const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(({ url, detections, microInstruction, onTimeUpdate, preOpScan }, ref) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [dimensions, setDimensions] = useState({ w: 0, h: 0 });

  // Expose the video ref to the parent
  useImperativeHandle(ref, () => localVideoRef.current as HTMLVideoElement);

  useEffect(() => {
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          w: entry.contentRect.width,
          h: entry.contentRect.height
        });
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => resizeObserver.disconnect();
  }, []);

  const togglePlay = () => {
    if (localVideoRef.current) {
      if (isPlaying) localVideoRef.current.pause();
      else localVideoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (localVideoRef.current) {
      onTimeUpdate(localVideoRef.current.currentTime);
    }
  };

  return (
    <div className="relative w-full h-full bg-black flex flex-col group">
      {/* Video Container */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden flex items-center justify-center bg-black">
        <video
          ref={localVideoRef}
          src={url}
          className="max-w-full max-h-full object-contain"
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => setIsPlaying(false)}
          loop
          muted
          playsInline
          crossOrigin="anonymous"
        />
        
        {/* Pre-Op Scan Overlay */}
        {preOpScan && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <img 
              src={preOpScan.url} 
              alt="Pre-Op Scan" 
              className="max-w-full max-h-full object-contain mix-blend-screen"
              style={{ opacity: preOpScan.opacity }}
            />
          </div>
        )}
        
        {/* CV Overlays */}
        <OverlayLayer 
            detections={detections} 
            microInstruction={microInstruction}
            videoWidth={1280} // Assumption for demo scaling
            videoHeight={720}
            containerWidth={dimensions.w}
            containerHeight={dimensions.h}
        />

        {/* Play/Pause Center Overlay (visible when paused) */}
        {!isPlaying && (
            <div 
                className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
                onClick={togglePlay}
            >
                <div className="bg-white/10 backdrop-blur-sm p-6 rounded-full border border-white/20 hover:scale-110 transition-transform">
                    <Play className="w-12 h-12 text-white fill-current" />
                </div>
            </div>
        )}
      </div>

      {/* Bottom Controls Bar (Visible on hover) */}
      <div className="h-16 bg-gradient-to-t from-black/90 to-transparent absolute bottom-0 left-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center px-6 space-x-4">
        <button onClick={togglePlay} className="text-white hover:text-indigo-400 transition-colors">
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
        </button>
        
        {/* Progress Bar (Mock) */}
        <div className="flex-1 h-1 bg-slate-600 rounded-full overflow-hidden">
             <div className="h-full bg-indigo-500 w-1/3 animate-pulse"></div>
        </div>

        <button className="text-white hover:text-indigo-400">
            <Maximize className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
});

export default VideoPlayer;
import React from 'react';
import { Detection, MicroInstruction } from '../types';

interface OverlayLayerProps {
  detections: Detection[];
  microInstruction?: MicroInstruction;
  videoWidth: number;
  videoHeight: number;
  containerWidth: number;
  containerHeight: number;
}

const OverlayLayer: React.FC<OverlayLayerProps> = ({ 
  detections, 
  microInstruction, 
  videoWidth, 
  videoHeight, 
  containerWidth, 
  containerHeight 
}) => {
  if (containerWidth === 0 || containerHeight === 0) return null;

  // Scale factors to map video coordinates to container DOM coordinates
  // Assuming mock coords are based on 1280x720 logic
  const scaleX = containerWidth / 1280;
  const scaleY = containerHeight / 720;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <svg className="w-full h-full">
        <defs>
          <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
            <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {detections.map((d) => {
          let strokeColor = '#3b82f6'; // blue-500 default
          if (d.status === 'warning') strokeColor = '#eab308'; // yellow-500
          if (d.status === 'danger') strokeColor = '#ef4444'; // red-500
          if (d.type === 'vessel') strokeColor = '#f43f5e'; // rose-500

          const x = d.bbox.x * scaleX;
          const y = d.bbox.y * scaleY;
          const w = d.bbox.width * scaleX;
          const h = d.bbox.height * scaleY;

          return (
            <g key={d.id}>
              {/* Bounding Box */}
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2"
                strokeDasharray={d.type === 'zone' ? '5,5' : 'none'}
                filter="url(#neon-glow)"
                className="opacity-80"
              />
              
              {/* Label Tag */}
              <rect x={x} y={y - 20} width={d.label.length * 8 + 40} height={20} fill={strokeColor} rx="2" />
              <text x={x + 4} y={y - 6} fill="white" fontSize="10" fontFamily="sans-serif" fontWeight="bold">
                {d.label} {Math.round(d.confidence * 100)}%
              </text>

              {/* Mask path if available (simplified scaling) */}
              {d.maskPath && (
                <path 
                  d={d.maskPath} // In real app, would need path parsing/rescaling
                  fill={strokeColor} 
                  fillOpacity="0.2" 
                  stroke={strokeColor} 
                  strokeWidth="1"
                />
              )}
            </g>
          );
        })}

        {/* Micro-Instruction Vector Arrow */}
        {microInstruction && microInstruction.vector && (
           <g>
             <line 
                x1={microInstruction.vector.start.x * scaleX} 
                y1={microInstruction.vector.start.y * scaleY} 
                x2={microInstruction.vector.end.x * scaleX} 
                y2={microInstruction.vector.end.y * scaleY} 
                stroke="#10b981" 
                strokeWidth="4"
                markerEnd="url(#arrowhead)"
                className="animate-pulse"
             />
              <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="#10b981" />
                </marker>
              </defs>
           </g>
        )}
      </svg>
    </div>
  );
};

export default OverlayLayer;
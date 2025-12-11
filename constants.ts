import { VideoMetadata, Detection, SurgicalEvent } from './types';

// Mock Videos
export const DEMO_VIDEOS: VideoMetadata[] = [
  {
    id: 'demo-appendectomy',
    title: 'Laparoscopic Appendectomy (Standard)',
    duration: 120,
    url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 
    type: 'demo'
  },
  {
    id: 'demo-cholecystectomy',
    title: 'Laparoscopic Cholecystectomy (Complex)',
    duration: 180,
    url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    type: 'demo'
  }
];

export const GEMINI_SYSTEM_INSTRUCTION = `
You are AI Surgeon’s Co-Pilot. You operate in two modes:
1. ANALYSIS: Identify surgical faults, predict long-term complications (sepsis, necrosis), and suggest corrective techniques.
2. EMERGENCY: Provide short, imperative commands to a non-expert to save a life.

Output structured JSON.

Few-shot (Analysis Mode):
Input: Frame 300. Detections: [Scalpel deep in liver tissue].
Output:
{
 "explain": "Deep laceration of hepatic parenchyma.",
 "severity": "critical",
 "complication": "Severe hemorrhage, Bile leak.",
 "correction": "Apply Pringle maneuver. Suture with blunt needle."
}
`;

// Simulated Detections Script
export const MOCK_DETECTION_SCRIPT: Record<number, Detection[]> = {
  // Normal flow
  5: [
    { id: 'inst-1', label: 'Scalpel', type: 'instrument', confidence: 0.98, bbox: { x: 400, y: 300, width: 50, height: 100 }, status: 'normal' },
    { id: 'tis-1', label: 'Appendix', type: 'tissue', confidence: 0.92, bbox: { x: 500, y: 350, width: 100, height: 80 } }
  ],
  // The Fault Scenario
  12: [
     { id: 'inst-bad', label: 'Trocar', type: 'instrument', confidence: 0.99, bbox: { x: 550, y: 320, width: 60, height: 120 }, status: 'danger' },
     { id: 'ves-bad', label: 'Aorta', type: 'vessel', confidence: 0.88, bbox: { x: 540, y: 300, width: 40, height: 200 }, maskPath: "M540 300 L560 500 Z", status: 'danger' }
  ]
};

// Data to populate when a user uploads a "Faulty" video for analysis
export const MOCK_FAULT_ANALYSIS_EVENTS: SurgicalEvent[] = [
  {
    id: 'fault-1',
    timestamp: 12,
    type: 'fault',
    description: 'Trocar entry angle too steep (>60°). Risk of vascular injury.',
    severity: 'critical',
    confidence: 0.96,
    verified: null,
    complicationPrediction: 'Retroperitoneal hemorrhage, Aortic puncture.',
    correctiveAction: 'Withdraw trocar immediately. Convert to open laparotomy if hypotensive.',
    microInstruction: { text: 'STOP. Withdraw Instrument.', action: 'stop' }
  },
  {
    id: 'fault-2',
    timestamp: 45,
    type: 'risk',
    description: 'Thermal spread from cautery near ureter.',
    severity: 'high',
    confidence: 0.82,
    verified: null,
    complicationPrediction: 'Ureteral stricture, Delayed leakage.',
    correctiveAction: 'Identify ureter course. Use cold scissors for dissection.',
    microInstruction: { text: 'Switch to Cold Scissors', action: 'switch_tool' }
  },
  {
    id: 'fault-3',
    timestamp: 88,
    type: 'decision',
    description: 'Improper knot integrity (Slip knot detected).',
    severity: 'medium',
    confidence: 0.91,
    verified: null,
    complicationPrediction: 'Dehiscence, Herniation.',
    correctiveAction: 'Place additional square knot.',
    microInstruction: { text: 'Secure Knot', action: 'suture' }
  }
];

export const INITIAL_EVENTS: SurgicalEvent[] = [];
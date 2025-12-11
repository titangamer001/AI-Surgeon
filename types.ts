export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type AppMode = 'analysis' | 'emergency';

export interface Point {
  x: number;
  y: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Detection {
  id: string;
  label: string;
  type: 'instrument' | 'tissue' | 'vessel' | 'suture' | 'zone';
  confidence: number;
  bbox: BoundingBox;
  maskPath?: string; // SVG path for segmentation
  status?: 'normal' | 'warning' | 'danger';
}

export interface MicroInstruction {
  text: string;
  action: string;
  rotation?: number; // degrees
  vector?: { start: Point; end: Point }; // visualization arrow
}

export interface SurgicalEvent {
  id: string;
  timestamp: number;
  type: 'risk' | 'milestone' | 'decision' | 'fault';
  description: string;
  severity: RiskLevel;
  confidence: number;
  verified: boolean | null; // null = pending, true = verified, false = dismissed
  microInstruction?: MicroInstruction;
  
  // New fields for Fault Analysis
  complicationPrediction?: string; // e.g., "Internal bleeding, Sepsis"
  correctiveAction?: string; // e.g., "Suture using 4-0 Prolene immediately"
  
  evidenceFrameUrl?: string;
  explanation?: string;
}

export interface GeminiAnalysisResult {
  explain: string;
  confidence: number;
  suggestion: string;
  severity: RiskLevel;
  complication?: string;
  correction?: string;
}

export interface VideoMetadata {
  id: string;
  title: string;
  duration: number;
  url: string;
  type: 'demo' | 'live' | 'upload';
}

export interface PreOpScan {
  id: string;
  name: string;
  url: string;
  opacity: number;
}
import { GoogleGenAI, Type } from "@google/genai";
import { Detection, GeminiAnalysisResult } from '../types';
import { GEMINI_SYSTEM_INSTRUCTION } from '../constants';

const apiKey = process.env.API_KEY || ''; 
const ai = new GoogleGenAI({ apiKey });

export const analyzeSurgicalFrame = async (
  detections: Detection[],
  timestamp: number,
  imageBase64?: string
): Promise<GeminiAnalysisResult> => {
  
  if (!apiKey) {
    console.warn("No API Key found. Returning mock analysis.");
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          explain: "Simulation (No API Key): High-risk movement detected.",
          confidence: 0.88,
          suggestion: "STOP. Retract instrument immediately.",
          severity: "critical",
          complication: "Vascular injury risk.",
          correction: "Withdraw 5mm and reassess."
        });
      }, 1500);
    });
  }

  // Use the latest model capable of vision
  const modelId = "gemini-2.5-flash"; 
  
  // Explicitly handle the "Raw Upload" case where detections are empty
  const isRawUpload = detections.length === 0;
  
  const cvContext = isRawUpload
    ? "NO PRE-COMPUTED CV DATA. You are the sole observer. Rely 100% on the image."
    : `CV Tags: ${detections.map(d => `${d.type} '${d.label}'`).join(', ')}`;

  const promptText = `
    Timestamp: ${timestamp.toFixed(1)}s.
    Context: ${cvContext}
    
    INSTRUCTIONS:
    1. ANALYZE THE IMAGE. Identify instruments (scalpels, forceps, trocars) and tissues (liver, gallbladder, intestine, vessels).
    2. IF IMAGE IS BLURRY/DARK: Use context to infer "Laparoscopic view obstructed" or "Smoke". Do NOT say "No anatomy" if ANY surgical color (red/pink/yellow) is visible.
    3. DETECT FAULTS: Look for unsafe trajectories, bleeding, or burns.
    4. OUTPUT:
       - If normal: Describe the surgical step (e.g., "Dissection of Calot's triangle").
       - If risky: Explain the risk (e.g., "Instrument too close to hepatic artery").
       
    FORCE RESPONSE: Even if unsure, provide your best estimation of the surgical scene.
  `;

  const contents = [
    { text: promptText }
  ];

  if (imageBase64) {
    contents.unshift({
        inlineData: {
            mimeType: "image/jpeg",
            data: imageBase64.split(',')[1] // Remove 'data:image/jpeg;base64,' prefix
        }
    } as any);
  }

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: contents as any,
      config: {
        systemInstruction: GEMINI_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                explain: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                suggestion: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ['low', 'medium', 'high', 'critical'] },
                complication: { type: Type.STRING },
                correction: { type: Type.STRING }
            },
            required: ['explain', 'confidence', 'suggestion', 'severity']
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from Gemini");
    
    return JSON.parse(text) as GeminiAnalysisResult;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      explain: "Analysis interrupted. Please verify video feed.",
      confidence: 0,
      suggestion: "Monitor feed.",
      severity: "low"
    };
  }
};
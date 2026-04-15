import { GoogleGenAI } from "@google/genai";
import { HeartRateReading } from "../types";

// Get API key from environment
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY;

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: API_KEY });

export const analyzeHeartHealth = async (readings: HeartRateReading[]): Promise<string> => {
  if (!API_KEY || API_KEY === 'PLACEHOLDER_API_KEY') {
    return "⚠️ Gemini API Key not configured.\n\nTo enable AI insights:\n1. Get a free API key from ai.google.dev\n2. Add to .env.local: VITE_GEMINI_API_KEY=your_key_here\n3. Rebuild the app";
  }

  if (readings.length === 0) {
    return "Not enough data to analyze. Please collect more heart rate readings.";
  }

  // Format data for the model
  const dataSummary = readings.map(r => 
    `${new Date(r.timestamp).toLocaleTimeString()}: ${r.bpm} BPM`
  ).join('\n');

  const prompt = `
    You are an intelligent heart health assistant. 
    Analyze the following heart rate data collected from a user over a short period.
    
    Data:
    ${dataSummary}

    Please provide:
    1. A brief summary of the rhythm (stable, erratic, rising, falling).
    2. Potential causes if the heart rate is unusually high or low (general advice only, not medical diagnosis).
    3. A recommendation for the user (e.g., rest, hydrate, seek medical attention if symptoms persist).
    
    Keep the tone professional, calming, and premium. 
    Limit response to under 150 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });

    return response.text || "Analysis incomplete. Please try again.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Unable to generate insights at this time. Please ensure you are connected to the internet.";
  }
};
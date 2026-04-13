
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getMotivationalQuote = async (score: number): Promise<string> => {
  if (!process.env.API_KEY) return "SHIFT YOUR VECTOR.";
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a short, 5-word maximum, synthwave-themed motivational quote for a player who just reached a score of ${score} in a high-speed neon runner game. Be edgy and futuristic.`,
      config: {
        temperature: 0.8,
        maxOutputTokens: 20,
      }
    });
    return response.text?.trim().toUpperCase() || "ASCEND THE GRID.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "STAY IN THE FLOW.";
  }
};

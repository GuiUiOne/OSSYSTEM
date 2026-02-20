import { GoogleGenAI, Type } from "@google/genai";
import { AIAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeVehicleIssue = async (description: string): Promise<AIAnalysis> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analise o seguinte relato de problema veicular feito por um motorista: "${description}".
      Identifique um título técnico curto, a categoria do problema (Motor, Pneus, Elétrica, etc.), a gravidade estimada e uma ação recomendada para a equipe de manutenção.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            technicalTitle: { type: Type.STRING, description: "Título técnico curto e preciso do problema" },
            category: { type: Type.STRING, description: "Sistema do veículo afetado (ex: Motor, Freios, Suspensão)" },
            severity: { type: Type.STRING, enum: ["BAIXA", "MÉDIA", "ALTA", "CRÍTICA"], description: "Gravidade do problema" },
            recommendedAction: { type: Type.STRING, description: "Ação imediata recomendada para o gestor da frota" }
          },
          required: ["technicalTitle", "category", "severity", "recommendedAction"]
        }
      }
    });

    const text = response.text;
    if (!text) {
        throw new Error("No response text from Gemini");
    }
    return JSON.parse(text) as AIAnalysis;
  } catch (error) {
    console.error("Erro na análise da IA:", error);
    // Fallback in case of error
    return {
      technicalTitle: "Problema Não Classificado",
      category: "Geral",
      severity: "MÉDIA",
      recommendedAction: "Inspecionar veículo manualmente."
    };
  }
};
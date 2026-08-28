import { GoogleGenerativeAI } from "@google/generative-ai";
import { getGeminiApiKey } from "./secrets";

export async function generateJournalInsights(journalEntry: string) {
  const apiKey = await getGeminiApiKey();
  const genAI = new GoogleGenerativeAI(apiKey);
  
  // Use Gemini 1.5 Flash as it's fast and cost-effective for text processing
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  
  const prompt = `
    You are an AI journaling assistant. Read the following journal entry and provide:
    1. A short, empathetic summary (max 2 sentences).
    2. The primary mood/emotion (1 word).
    3. Up to 3 relevant topics/themes discussed in the entry.
    4. One thought-provoking follow-up question for the user to reflect on.
    
    Output strictly in JSON format matching this structure:
    {
      "summary": "string",
      "mood": "string",
      "topics": ["string", "string", "string"],
      "followUpQuestion": "string"
    }
    
    Journal Entry:
    """
    ${journalEntry}
    """
  `;
  
  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    // Clean up the response to parse JSON safely
    const jsonString = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Failed to generate insights from Gemini API", error);
    throw error;
  }
}

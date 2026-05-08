const { GoogleGenAI } = require("@google/genai")

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
})

const buildFallbackResponse = (content) => {
    const sentences = content
        .split(/[.!?]+/)
        .map(sentence => sentence.trim())
        .filter(Boolean)
        .slice(0, 5);

    if (sentences.length === 0) {
        return "No response from AI";
    }

    return sentences.map(sentence => `- ${sentence}`).join('\n');
}

const callAI = async (content) => {
   try{
    const prompt = `summarize this text in short and simple points: ${content.slice(0, 1000)}`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: prompt,
    })
    return response.text || "No response from AI"
   }
   catch (error) {
        console.error("Error generating text:", error)
        return buildFallbackResponse(content)
   }
}

const summarizeText = async (content) => {
    if(!content) {
        throw new Error("Content is required for summarization")
    }

     const prompt = `you are a helpful assistant that summarizes text in simple points. Summarize the following text: ${content.slice(0, 1000)}`;

     return await callAI(prompt)

}

const generateNotes = async (content) => {
    if(!content) {
        throw new Error("Content is required for note generation")
    }
    const prompt = `convert the following content into notes with short and simple points: ${content.slice(0, 1000)}`;

    return await callAI(prompt)
}

const generateAnswer = async (content) => {
    if(!content) {
        throw new Error("Content is required for answer generation")
    }
    const prompt = `you are a helpful assistant that answers questions based on the provided content. Answer the following question: ${content.slice(0, 1000)}`;

    return await callAI(prompt)
}
module.exports = {
    summarizeText,
    generateNotes,
    generateAnswer
}
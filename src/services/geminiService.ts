import { GoogleGenAI, Type } from "@google/genai";

const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY");
  }
  return new GoogleGenAI({ apiKey });
};

export type AnalysisMode = "general" | "legal" | "student";

export interface AnalysisResult {
  summary: string;
  details: any;
}

export const analyzeDocument = async (
  fileBase64: string,
  mimeType: string,
  mode: AnalysisMode
) => {
  const ai = getAI();
  const model = "gemini-3-pro-preview";

  let systemInstruction = "";
  let prompt = "";

  if (mode === "legal") {
    systemInstruction = `คุณคือผู้ช่วยนักกฎหมายอาวุโส หน้าที่ของคุณคือวิเคราะห์สัญญาหรือเอกสารทางกฎหมาย 
    ระบุจุดเสี่ยง (Risks), ข้อสัญญาที่สำคัญ (Key Clauses), และสิ่งที่อาจจะขาดหายไป (Missing Provisions) 
    ตอบเป็นภาษาไทยในรูปแบบ Markdown ที่ชัดเจน`;
    prompt = "โปรดวิเคราะห์เอกสารนี้ในมุมมองของนักกฎหมาย ระบุจุดเสี่ยงและประเด็นสำคัญ";
  } else if (mode === "student") {
    systemInstruction = `คุณคือติวเตอร์อัจฉริยะ หน้าที่ของคุณคือสรุปเนื้อหาการเรียนให้นักเรียนเข้าใจง่าย 
    สร้างประเด็นสำคัญ (Key Concepts) และสร้างข้อสอบปรนัย 3 ข้อพร้อมเฉลยจากเนื้อหาในเอกสาร 
    ตอบเป็นภาษาไทยในรูปแบบ Markdown`;
    prompt = "สรุปเนื้อหาในเอกสารนี้สำหรับนักเรียน และสร้างข้อสอบ 3 ข้อพร้อมเฉลย";
  } else {
    systemInstruction = `คุณคือผู้เชี่ยวชาญด้านการวิเคราะห์เอกสาร สรุปประเด็นสำคัญ (Key Takeaways) 
    และรายการสิ่งที่ต้องทำ (Action Items) จากเอกสารนี้ 
    ตอบเป็นภาษาไทยในรูปแบบ Markdown`;
    prompt = "สรุปประเด็นสำคัญและสิ่งที่ต้องทำจากเอกสารนี้";
  }

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: fileBase64.split(",")[1] || fileBase64,
              mimeType: mimeType,
            },
          },
          { text: prompt },
        ],
      },
    ],
    config: {
      systemInstruction,
    },
  });

  return response.text;
};

export interface ChatMessage {
  role: "user" | "model";
  text: string;
}

export const chatWithDocument = async (
  fileBase64: string,
  mimeType: string,
  userMessage: string,
  history: ChatMessage[],
  mode: AnalysisMode
) => {
  const ai = getAI();
  const model = "gemini-3-pro-preview";

  let systemInstruction = `คุณคือผู้ช่วยอัจฉริยะที่เชี่ยวชาญการวิเคราะห์เอกสาร หน้าที่ของคุณคือตอบคำถามเกี่ยวกับเอกสารที่แนบมานี้เท่านั้น 
  โปรดตอบเป็นภาษาไทยที่สุภาพและเข้าใจง่าย หากข้อมูลไม่ได้อยู่ในเอกสาร ให้แจ้งผู้ใช้ว่าไม่พบข้อมูลนั้นในเอกสาร`;
  
  if (mode === "legal") {
    systemInstruction += "\nตอบคำถามในมุมมองของนักกฎหมาย ให้ความสำคัญกับข้อเท็จจริงและข้อสัญญา";
  } else if (mode === "student") {
    systemInstruction += "\nตอบคำถามในมุมมองของติวเตอร์ อธิบายให้เข้าใจง่ายและยกตัวอย่างประกอบหากจำเป็น";
  }

  const contents = [
    {
      role: "user",
      parts: [
        {
          inlineData: {
            data: fileBase64.split(",")[1] || fileBase64,
            mimeType: mimeType,
          },
        },
        { text: "นี่คือเอกสารที่ฉันต้องการให้คุณช่วยวิเคราะห์และตอบคำถาม" }
      ],
    },
    ...history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    })),
    {
      role: "user",
      parts: [{ text: userMessage }]
    }
  ];

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
    },
  });

  return response.text;
};

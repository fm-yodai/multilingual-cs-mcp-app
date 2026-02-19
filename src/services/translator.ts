import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface TranslationResult {
  original: string;
  originalLanguage: string;
  translated: string;
  targetLanguage: string;
  backTranslation: string;
}

const LANG_NAMES: Record<string, string> = {
  ja: "Japanese",
  en: "English",
  es: "Spanish",
  pt: "Portuguese",
  ko: "Korean",
  zh: "Chinese",
  fr: "French",
  de: "German",
};

function langName(code: string): string {
  return LANG_NAMES[code] ?? code;
}

async function chat(systemPrompt: string, userPrompt: string): Promise<string> {
  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });
  return res.choices[0]?.message?.content?.trim() ?? "";
}

export async function translateTicket(
  ticketId: string,
  originalText: string,
  originalLanguage: string,
  targetLang: string = "ja"
): Promise<TranslationResult> {
  const [translated, backTranslation] = await Promise.all([
    chat(
      `You are a professional translator. Translate the following customer support ticket from ${langName(originalLanguage)} to ${langName(targetLang)}. Preserve the tone and nuance. Return ONLY the translation, nothing else.`,
      originalText
    ),
    chat(
      `You are a professional translator. Translate the following customer support ticket from ${langName(originalLanguage)} to English. Return ONLY the translation, nothing else.`,
      originalText
    ),
  ]);

  return {
    original: originalText,
    originalLanguage,
    translated,
    targetLanguage: targetLang,
    backTranslation: originalLanguage === "en" ? originalText : backTranslation,
  };
}

export async function translateReply(
  ticketBody: string,
  ticketLanguage: string,
  customerName: string,
  instruction?: string
): Promise<{ translated: string; backTranslation: string }> {
  const replyPrompt = `You are a professional customer support agent. Write a reply to the following customer ticket.

Customer name: ${customerName}
Ticket language: ${langName(ticketLanguage)}
Ticket content:
${ticketBody}

${instruction ? `Additional instruction: ${instruction}` : ""}

Write the reply in ${langName(ticketLanguage)}. Be polite, empathetic, and professional. Offer a concrete solution. Return ONLY the reply text, nothing else.`;

  const translated = await chat(
    "You are a multilingual customer support agent. Write professional, empathetic replies.",
    replyPrompt
  );

  let backTranslation: string;
  if (ticketLanguage === "ja") {
    backTranslation = translated;
  } else {
    backTranslation = await chat(
      `You are a professional translator. Translate the following customer support reply from ${langName(ticketLanguage)} to Japanese. Return ONLY the translation, nothing else.`,
      translated
    );
  }

  return { translated, backTranslation };
}

import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import type { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";

const PORT = Number(process.env.PORT) || 3000;
const MEDIA_DIR = path.join(os.tmpdir(), "sada-ruya-media");
fs.mkdirSync(MEDIA_DIR, { recursive: true });

// Standard client for text enhancement (gemini-helium)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for TTS (gemini-3.8-flash-lite-tts / gemini-3.8-flash-tts)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    timeout: 120_000,
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Video Generation (gemini-omni-1.2-flash)
const mediaBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    timeout: 300_000,
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_VOICES = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);
const SAFE_MEDIA_NAME = /^[a-f0-9-]{36}\.(wav|mp4)$/;
const ALLOWED_ASPECT_RATIOS = new Set(["16:9", "9:16"]);
const ALLOWED_DURATIONS = new Set(["5s", "8s", "10s", "15s"]);
const ALLOWED_RESOLUTIONS = new Set(["360p", "720p", "1080p"]);

interface DialogueLineInput {
  speaker?: string;
  voice?: string;
  style?: string;
  text?: string;
}

function getErrorInfo(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const errObj = err as { status?: number; code?: string | number } | undefined;
  const numericStatus =
    typeof errObj?.status === "number"
      ? errObj.status
      : statusMatch
        ? Number(statusMatch[1])
        : 500;

  const lower = raw.toLowerCase();
  if (lower.includes("api_key_invalid") || (lower.includes("api key") && lower.includes("not found"))) {
    return {
      status: 400,
      code: "API_KEY_INVALID",
      message: "يرجى التحقق من مفتاح API في لوحة الإعدادات (Settings > Secrets).",
    };
  }
  if (
    numericStatus === 403 ||
    lower.includes("permission_denied") ||
    lower.includes("billing") ||
    lower.includes("paid")
  ) {
    return {
      status: 403,
      code: "PAID_KEY_REQUIRED",
      message:
        "تتطلب هذه الخدمة مفتاح API مدفوع ومفعّل الفوترة. يمكنك تحديث المفتاح في لوحة الإعدادات (Settings > Secrets).",
    };
  }
  if (numericStatus === 429 || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      code: "QUOTA_EXCEEDED",
      message:
        "تم تجاوز الحصة المتاحة للمفتاح الحالي. للنماذج المتقدمة مثل توليد الفيديو، يمكنك استخدام مفتاح مدفوع في لوحة الإعدادات (Settings > Secrets).",
    };
  }
  if (numericStatus === 404 || lower.includes("not_found")) {
    return {
      status: 404,
      code: "MODEL_NOT_FOUND",
      message: "النموذج المطلوب غير متاح حالياً لهذا المفتاح.",
    };
  }

  return {
    status: numericStatus >= 400 && numericStatus < 600 ? numericStatus : 500,
    code: "GENERATION_FAILED",
    message: raw.slice(0, 320) || "حدث خطأ غير متوقع أثناء المعالجة.",
  };
}

function estimateWavDurationSeconds(wavBuffer: Buffer): number {
  if (wavBuffer.length < 44) return 0;
  // Standard RIFF WAV header: byteRate is uint32 LE at offset 28, data size at offset 40 (or total - 44)
  const byteRate = wavBuffer.readUInt32LE(28);
  const dataSize = Math.max(0, wavBuffer.length - 44);
  if (!byteRate || byteRate <= 0) {
    return Math.round((dataSize / 48_000) * 10) / 10;
  }
  return Math.round((dataSize / byteRate) * 10) / 10;
}

function extractWavPcm(wavBuffer: Buffer): { sampleRate: number; channels: number; bitsPerSample: number; pcm: Buffer } {
  if (wavBuffer.length < 44 || wavBuffer.toString("ascii", 0, 4) !== "RIFF" || wavBuffer.toString("ascii", 8, 12) !== "WAVE") {
    return { sampleRate: 24000, channels: 1, bitsPerSample: 16, pcm: wavBuffer };
  }
  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let offset = 12;
  let pcm = wavBuffer.subarray(44);
  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString("ascii", offset, offset + 4);
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = Math.min(wavBuffer.length, dataStart + chunkSize);
    if (chunkId === "fmt " && chunkSize >= 16) {
      channels = wavBuffer.readUInt16LE(dataStart + 2);
      sampleRate = wavBuffer.readUInt32LE(dataStart + 4);
      bitsPerSample = wavBuffer.readUInt16LE(dataStart + 14);
    } else if (chunkId === "data") {
      pcm = wavBuffer.subarray(dataStart, dataEnd);
      break;
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }
  return { sampleRate, channels, bitsPerSample, pcm };
}

function stitchWavBuffers(wavBuffers: Buffer[], pauseMs = 220): Buffer {
  if (wavBuffers.length === 1) return wavBuffers[0];
  const parsed = wavBuffers.map(extractWavPcm);
  const { sampleRate, channels, bitsPerSample } = parsed[0];
  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const blockAlign = channels * bytesPerSample;
  const pauseBytes = Math.floor((sampleRate * (pauseMs / 1000)) * blockAlign);
  const pauseBuf = Buffer.alloc(pauseBytes);

  const parts: Buffer[] = [];
  parsed.forEach((item, idx) => {
    parts.push(item.pcm);
    if (idx < parsed.length - 1) parts.push(pauseBuf);
  });
  const totalPcm = Buffer.concat(parts);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + totalPcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * blockAlign, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(totalPcm.length, 40);
  return Buffer.concat([header, totalPcm]);
}

const app = express();
app.use(express.json({ limit: "2mb" }));

// Text-to-Speech endpoint (supports fast single-speaker, expressive character Voice Design, and dual-speaker dialogue)
app.post("/api/tts/generate", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(400).json({
        code: "API_KEY_INVALID",
        error: "مفتاح API غير مضبوط. يرجى إضافته في لوحة الإعدادات (Settings > Secrets).",
      });
      return;
    }

    const mode = req.body?.mode === "dialogue" ? "dialogue" : req.body?.mode === "expressive" ? "expressive" : "fast";
    const language = typeof req.body?.language === "string" && req.body.language !== "auto" && req.body.language !== "ar"
      ? req.body.language.trim()
      : "";

    if (mode === "dialogue") {
      const rawLines: DialogueLineInput[] = Array.isArray(req.body?.lines) ? req.body.lines : [];
      const validLines = rawLines
        .map((line) => ({
          speaker: typeof line?.speaker === "string" ? line.speaker.trim().slice(0, 40) : "",
          voice: typeof line?.voice === "string" && ALLOWED_VOICES.has(line.voice) ? line.voice : "Kore",
          style: typeof line?.style === "string" ? line.style.trim().slice(0, 600) : "Natural conversational tone",
          text: typeof line?.text === "string" ? line.text.trim().slice(0, 1200) : "",
        }))
        .filter((line) => line.speaker && line.text);

      if (validLines.length < 1) {
        res.status(400).json({ error: "يرجى إضافة جملة واحدة على الأقل مع اسم المتحدث." });
        return;
      }

      if (validLines.length > 20) {
        res.status(400).json({ error: "الحد الأقصى هو 20 سطراً في الحوار الواحد." });
        return;
      }

      // Synthesize each speaker line reliably with gemini-3.8-flash-lite-tts + speech_metadata.style and stitch into one seamless WAV
      const lineWavBuffers: Buffer[] = [];
      for (const line of validLines) {
        const lineInteraction = await audioAi.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "text",
              text: line.text,
              annotations: [
                {
                  type: "speech_metadata" as const,
                  style: line.style,
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice: line.voice }],
          },
          store: false,
        });
        const lineAudio = lineInteraction.output_audio;
        if (!lineAudio?.data) {
          res.status(502).json({ error: `لم يتم إرجاع صوت للسطر الخاص بـ ${line.speaker}.` });
          return;
        }
        lineWavBuffers.push(Buffer.from(lineAudio.data, "base64"));
      }

      const wavBuffer = stitchWavBuffers(lineWavBuffers, 220);
      const filename = `${crypto.randomUUID()}.wav`;
      await fs.promises.writeFile(path.join(MEDIA_DIR, filename), wavBuffer);

      res.json({
        id: filename.replace(/\.wav$/, ""),
        filename,
        url: `/api/media/${filename}`,
        mimeType: "audio/wav",
        model: "gemini-3.8-flash-lite-tts",
        mode: "dialogue",
        durationSec: estimateWavDurationSeconds(wavBuffer),
        byteLength: wavBuffer.byteLength,
      });
      return;
    }

    // Single speaker: uses gemini-3.8-flash-lite-tts with speech_metadata.style for fast, quota-friendly expressive Voice Design
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      res.status(400).json({ error: "يرجى كتابة النص المطلوب تحويله إلى كلام." });
      return;
    }
    if (text.length > 4000) {
      res.status(400).json({ error: "الحد الأقصى للنص هو 4000 حرف في المرة الواحدة." });
      return;
    }

    const voice = typeof req.body?.voice === "string" && ALLOWED_VOICES.has(req.body.voice) ? req.body.voice : "Kore";
    const baseStyle = typeof req.body?.style === "string" ? req.body.style.trim().slice(0, 500) : "";
    const targetDuration = typeof req.body?.targetDuration === "string" ? req.body.targetDuration.trim() : "auto";
    const durationHintMap: Record<string, string> = {
      "5s": "concise brisk pacing targeting roughly 5 seconds total",
      "10s": "steady balanced pacing targeting roughly 10 seconds total",
      "20s": "measured expressive pacing with natural breathing pauses targeting roughly 20 seconds total",
      "35s": "unhurried cinematic pacing with rich dramatic pauses targeting roughly 35 seconds total",
    };
    const durationHint = durationHintMap[targetDuration] || "";
    const style = [baseStyle, durationHint].filter(Boolean).join(", ").slice(0, 600);
    const modelName = "gemini-3.8-flash-lite-tts";

    const speechConfigEntry: { voice: string; language?: string } = { voice };
    if (language) {
      speechConfigEntry.language = language;
    }

    const interaction = await audioAi.interactions.create({
      model: modelName,
      input: [
        {
          type: "text",
          text,
          ...(style
            ? {
                annotations: [
                  {
                    type: "speech_metadata" as const,
                    style,
                  },
                ],
              }
            : {}),
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [speechConfigEntry],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: "لم يتم إرجاع أي بيانات صوتية من النموذج." });
      return;
    }

    const wavBuffer = Buffer.from(audio.data, "base64");
    const filename = `${crypto.randomUUID()}.wav`;
    await fs.promises.writeFile(path.join(MEDIA_DIR, filename), wavBuffer);

    res.json({
      id: filename.replace(/\.wav$/, ""),
      filename,
      url: `/api/media/${filename}`,
      mimeType: "audio/wav",
      model: modelName,
      mode,
      voice,
      durationSec: estimateWavDurationSeconds(wavBuffer),
      byteLength: wavBuffer.byteLength,
    });
  } catch (err) {
    const info = getErrorInfo(err);
    console.error("TTS generation error:", info.code, err instanceof Error ? err.message : err);
    res.status(info.status).json({ code: info.code, error: info.message });
  }
});

// Video Generation endpoint (gemini-omni-1.2-flash via Interactions API on v1beta)
app.post("/api/video/generate", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(400).json({
        code: "API_KEY_INVALID",
        error: "مفتاح API غير مضبوط. يرجى إضافته في لوحة الإعدادات (Settings > Secrets).",
      });
      return;
    }

    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!prompt) {
      res.status(400).json({ error: "يرجى كتابة وصف المشهد المطلوب توليده." });
      return;
    }
    if (prompt.length > 2000) {
      res.status(400).json({ error: "وصف المشهد طويل جداً. الحد الأقصى 2000 حرف." });
      return;
    }

    const aspectRatio = ALLOWED_ASPECT_RATIOS.has(req.body?.aspectRatio) ? req.body.aspectRatio : "16:9";
    const duration = ALLOWED_DURATIONS.has(req.body?.duration) ? req.body.duration : "8s";
    const resolution = ALLOWED_RESOLUTIONS.has(req.body?.resolution) ? req.body.resolution : "720p";

    const interaction = await mediaBetaAi.interactions.create(
      {
        model: "gemini-omni-1.2-flash",
        input: prompt,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: "video",
          aspect_ratio: aspectRatio as "16:9" | "9:16",
          duration,
          resolution,
        },
      },
      { timeout: 300_000 },
    );

    const videoPart = interaction.output_video;
    if (!videoPart?.data) {
      res.status(502).json({
        code: "NO_VIDEO_RETURNED",
        error: "لم يُرجع النموذج مقطع فيديو. حاول تعديل الوصف والمحاولة مرة أخرى.",
      });
      return;
    }

    const videoBuffer = Buffer.from(videoPart.data, "base64");
    const filename = `${crypto.randomUUID()}.mp4`;
    await fs.promises.writeFile(path.join(MEDIA_DIR, filename), videoBuffer);

    res.json({
      id: filename.replace(/\.mp4$/, ""),
      filename,
      url: `/api/media/${filename}`,
      mimeType: videoPart.mime_type || "video/mp4",
      aspectRatio,
      duration,
      resolution,
      model: "gemini-omni-1.2-flash",
      byteLength: videoBuffer.byteLength,
    });
  } catch (err) {
    const info = getErrorInfo(err);
    console.error("Video generation error:", info.code, err instanceof Error ? err.message : err);
    res.status(info.status).json({ code: info.code, error: info.message });
  }
});

// Prompt, Voice Design & Script helper endpoint (uses gemini-helium)
app.post("/api/script/enhance", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(400).json({
        code: "API_KEY_INVALID",
        error: "مفتاح API غير مضبوط. يرجى إضافته في لوحة الإعدادات (Settings > Secrets).",
      });
      return;
    }

    const idea = typeof req.body?.idea === "string" ? req.body.idea.trim() : "";
    const kind =
      req.body?.kind === "video_prompt"
        ? "video_prompt"
        : req.body?.kind === "dialogue_script"
          ? "dialogue_script"
          : req.body?.kind === "voice_design"
            ? "voice_design"
            : req.body?.kind === "diacritics"
              ? "diacritics"
              : req.body?.kind === "fit_duration"
                ? "fit_duration"
                : "narration_script";

    if (!idea) {
      res.status(400).json({ error: "يرجى كتابة فكرة أو نص أولي لتحسينه." });
      return;
    }

    if (kind === "fit_duration") {
      const targetSecRaw = Number(req.body?.targetSeconds);
      const targetSeconds = Number.isFinite(targetSecRaw)
        ? Math.max(4, Math.min(60, Math.round(targetSecRaw)))
        : 10;
      const targetWords = Math.max(8, Math.round(targetSeconds * 2.1));
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: idea,
        system_instruction: `أنت كاتب نصوص صوتية ودبلجة عربية محترف. أعد صياغة النص التالي (بتوسيعه أو اختصاره بذكاء) ليصبح مناسباً تماماً لإلقاء صوتي مدته نحو ${targetSeconds} ثانية (حوالي ${targetWords} كلمة عربية، بفارق لا يتجاوز كلمتين أو ثلاث). حافظ على الفكرة والشخصية الأصلية وأضف علامات ترقيم دقيقة تضبط الإيقاع مع الحفاظ على أي إشارات أداء مثل <breath> أو <laugh>. أعد النص النهائي فقط دون أي مقدمات أو شروحات.`,
        generation_config: { thinking_level: "low" },
        store: false,
      });

      res.json({ kind, text: interaction.output_text?.trim() || "" });
      return;
    }

    if (kind === "voice_design") {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: idea,
        system_instruction:
          "You are a professional casting director for Gemini 3.8 TTS Voice Design. Given an Arabic or English description of a desired character voice, return strictly JSON matching the schema: pick the best baseVoice from [Kore, Puck, Charon, Fenrir, Zephyr], write a vivid concise Arabic nameAr (2-4 words), a short Arabic toneAr (2-3 words), a short Arabic sampleText suitable for the character (with optional <breath> or <laugh> tags), and a rich precise English stylePrompt (35-65 words describing timbre, pitch, age, energy, pacing, and acting feel for studio voice acting).",
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              baseVoice: { type: "string", enum: ["Kore", "Puck", "Charon", "Fenrir", "Zephyr"] },
              nameAr: { type: "string" },
              toneAr: { type: "string" },
              stylePrompt: { type: "string" },
              sampleText: { type: "string" },
            },
            required: ["baseVoice", "nameAr", "toneAr", "stylePrompt", "sampleText"],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);
      res.json({ kind, voiceDesign: parsed });
      return;
    }

    if (kind === "diacritics") {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: idea,
        system_instruction:
          "أنت مدقق لغوي وخبير تشكيل للإلقاء الصوتي العربي. اضبط النص بالتشكيل العربي الدقيق (الفتحة، الضمة، الكسرة، السكون، الشدة، التنوين) وعلامات الترقيم الدقيقة لتسهيل النطق السليم في تحويل النص إلى كلام. حافظ على المعنى والكلمات الأصلية ولا تغيّر أسلوب الكاتب، واحتفظ بأي علامات مثل <breath> أو <laugh> أو <gasp> كما هي. أعد النص المشكول فقط دون أي مقدمات.",
        generation_config: { thinking_level: "low" },
        store: false,
      });

      res.json({ kind, text: interaction.output_text?.trim() || "" });
      return;
    }

    if (kind === "dialogue_script") {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: idea,
        system_instruction:
          "أنت كاتب نصوص حوارية عربية وبودكاست ودبلجة أنمي محترف. حوّل فكرة المستخدم إلى حوار طبيعي وجذاب بين متحدثَين اثنين (4 إلى 6 تبادلات حية ومعبّرة) باللغة العربية الفصيحة السلسة مع تشكيل خفيف للكلمات الصعبة عند الحاجة. أضف علامات تنفس أو ضحك أو شهيق خفيف طبيعي مثل <breath> أو <laugh> أو <gasp> في مواضعها المناسبة. أعد النتيجة كـ JSON فقط وفق المخطط المطلوب.",
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                speaker: { type: "string" },
                text: { type: "string" },
                style: { type: "string" },
              },
              required: ["speaker", "text", "style"],
            },
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || "[]";
      const parsed = JSON.parse(raw);
      res.json({ kind, lines: parsed });
      return;
    }

    if (kind === "video_prompt") {
      const aspectRatio = ALLOWED_ASPECT_RATIOS.has(req.body?.aspectRatio) ? req.body.aspectRatio : "16:9";
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `حوّل هذه الفكرة إلى وصف سينمائي دقيق لتوليد فيديو بنسبة عرض ${aspectRatio}: ${idea}`,
        system_instruction:
          "أنت مخرج سينمائي محترف. حوّل الفكرة إلى وصف فيديو بصري غني وواضح باللغة الإنجليزية (لتعطي نماذج الفيديو أدق نتيجة) مع وصف حركة الكاميرا والإضاءة والعدسة والألوان والمزاج في فقرة واحدة مركزة دون أي مقدمات أو تنسيق.",
        generation_config: { thinking_level: "low" },
        store: false,
      });

      res.json({ kind, text: interaction.output_text?.trim() || "" });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: idea,
      system_instruction:
        "أنت كاتب تعليق صوتي ومخرج دبلجة عربية محترف. أعد صياغة النص بأسلوب عربي بليغ وحيوي ومناسب تماماً للإلقاء الصوتي مع تشكيل واضح للكلمات المهمة وعلامات ترقيم دقيقة تضبط الإيقاع والوقفات، ويمكنك إضافة علامة <breath> أو <laugh> إن ناسبت المعنى. أعد النص المصاغ فقط دون أي مقدمات أو شروحات.",
      generation_config: { thinking_level: "low" },
      store: false,
    });

    res.json({ kind, text: interaction.output_text?.trim() || "" });
  } catch (err) {
    const info = getErrorInfo(err);
    console.error("Script enhance error:", info.code, err instanceof Error ? err.message : err);
    res.status(info.status).json({ code: info.code, error: info.message });
  }
});

// Serve generated media files with byte-range support for video/audio scrubbing
app.get("/api/media/:filename", async (req: Request, res: Response) => {
  const filename = req.params.filename;
  if (!SAFE_MEDIA_NAME.test(filename)) {
    res.status(400).json({ error: "اسم ملف غير صالح." });
    return;
  }

  const fullPath = path.join(MEDIA_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: "الملف غير موجود أو انتهت صلاحية الجلسة." });
    return;
  }

  const stat = await fs.promises.stat(fullPath);
  const contentType = filename.endsWith(".wav") ? "audio/wav" : "video/mp4";

  res.setHeader("Content-Type", contentType);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, max-age=3600");

  if (req.query.download === "1") {
    res.setHeader("Content-Disposition", `attachment; filename="sada-ruya-${filename}"`);
  }

  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = Number.parseInt(parts[0], 10);
    const end = parts[1] ? Number.parseInt(parts[1], 10) : stat.size - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= stat.size) {
      res.status(416).setHeader("Content-Range", `bytes */${stat.size}`).end();
      return;
    }
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
    res.setHeader("Content-Length", chunkSize);
    fs.createReadStream(fullPath, { start, end }).pipe(res);
    return;
  }

  res.setHeader("Content-Length", stat.size);
  fs.createReadStream(fullPath).pipe(res);
});

app.delete("/api/media/:filename", async (req: Request, res: Response) => {
  const filename = req.params.filename;
  if (!SAFE_MEDIA_NAME.test(filename)) {
    res.status(400).json({ error: "اسم ملف غير صالح." });
    return;
  }
  const fullPath = path.join(MEDIA_DIR, filename);
  try {
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
    res.json({ deleted: true });
  } catch {
    res.status(500).json({ error: "تعذر حذف الملف." });
  }
});

// Mount Vite in development or static dist in production
async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sada & Ru'ya Studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

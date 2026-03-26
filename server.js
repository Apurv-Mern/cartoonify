import "dotenv/config";
import express from "express";
import cors from "cors";
import {
  GoogleGenAI,
  createPartFromBase64,
  createPartFromText,
  createUserContent,
} from "@google/genai";
import OpenAI from "openai";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true }));
app.use(express.json({ limit: "15mb" }));

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

const gemini = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const VISION_PROMPT =
  "Analyze this person's physical features (hair, face shape, glasses, unique traits, and expression) for a caricature. Provide a concise 2-sentence physical description.";

function buildDallePrompt(description) {
  return `A flat texture type cartoon caricature portrait of ${description.trim()}, rendered in a vibrant animated movie style. Exaggerated facial features, slightly enlarged head, smooth stylized skin, realistic but cartoonified eyes and nose. Clean cel-shaded look with warm lighting.`;
}

function toVisionImageUrl(image, mimeType = "image/jpeg") {
  if (typeof image !== "string") return null;
  if (image.startsWith("data:")) return image;
  const clean = image
    .replace(/^data:image\/\w+;base64,/, "")
    .replace(/\s/g, "");
  return `data:${mimeType};base64,${clean}`;
}

/** @returns {{ mimeType: string, base64: string } | null} */
function parseDataUrl(dataUrl) {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/s);
  if (!m) return null;
  return { mimeType: m[1].trim(), base64: m[2].replace(/\s/g, "") };
}

app.post("/api/cartoonify", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY || !gemini) {
      return res.status(500).json({
        error: "Server misconfiguration",
        message: "GEMINI_API_KEY is not set. Add it to your .env file.",
      });
    }
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "Server misconfiguration",
        message: "OPENAI_API_KEY is not set (required for DALL-E). Add it to your .env file.",
      });
    }

    const { image, mimeType } = req.body;
    if (!image || typeof image !== "string") {
      return res.status(400).json({
        error: "Bad request",
        message:
          "Missing or invalid image. Send JSON { image: base64String, mimeType?: string }.",
      });
    }

    const dataUrl = toVisionImageUrl(image, mimeType || "image/jpeg");
    if (!dataUrl) {
      return res.status(400).json({
        error: "Bad request",
        message: "Could not build image URL for vision.",
      });
    }

    const imageParts = parseDataUrl(dataUrl);
    if (!imageParts) {
      return res.status(400).json({
        error: "Bad request",
        message: "Invalid image data URL for vision.",
      });
    }

    let description;
    try {
      const visionResult = await gemini.models.generateContent({
        model: GEMINI_MODEL,
        contents: createUserContent([
          createPartFromText(VISION_PROMPT),
          createPartFromBase64(imageParts.base64, imageParts.mimeType),
        ]),
      });
      description = visionResult.text?.trim();
      if (!description) {
        throw new Error("Gemini returned no description");
      }
    } catch (err) {
      console.error("Gemini vision step failed:", err);
      return res.status(502).json({
        error: "Vision analysis failed",
        message:
          err?.message ||
          "Could not analyze the image. Try a clearer photo of a face.",
      });
    }

    let imageUrl;
    try {
      const dalleResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: buildDallePrompt(description),
        n: 1,
        size: "1024x1024",
      });

      imageUrl = dalleResponse.data[0]?.url;
      if (!imageUrl) {
        throw new Error("DALL-E returned no image URL");
      }
    } catch (err) {
      console.error("DALL-E step failed:", err);
      return res.status(502).json({
        error: "Image generation failed",
        message:
          err?.message ||
          "Could not generate caricature. The prompt may have been rejected; try another photo.",
      });
    }

    return res.json({
      description,
      cartoonUrl: imageUrl,
    });
  } catch (err) {
    console.error("cartoonify error:", err);
    return res.status(500).json({
      error: "Unexpected server error",
      message: err?.message || "Something went wrong.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});

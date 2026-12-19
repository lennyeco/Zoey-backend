require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();
const PORT = process.env.PORT || 3001;

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "Zoey backend (OpenAI only)",
    hasOpenAI: !!OPENAI_API_KEY
  });
});

// Chat endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array is required" });
    }

    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: messages,
        temperature: 0.75,
        max_tokens: 320
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenAI chat error:", errText);
      return res.status(response.status).json({ error: "Chat request failed" });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content?.trim() || "I’m here with you.";

    res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Text-to-speech using OpenAI
app.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "text is required" });
    }

    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: "tts-1",
        input: text.slice(0, 4000),
        voice: "nova",          // warm female voice (options: alloy, echo, fable, onyx, nova, shimmer)
        response_format: "mp3"
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenAI TTS error:", errText);
      return res.status(response.status).json({ error: "TTS request failed" });
    }

    res.set({
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-cache"
    });

    response.body.pipe(res);
  } catch (err) {
    console.error("TTS error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Zoey backend running on http://localhost:${PORT}`);
  console.log(`OpenAI key loaded: ${!!OPENAI_API_KEY}`);
});

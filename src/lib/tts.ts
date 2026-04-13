import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

export async function speak(text: string) {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. TTS disabled.");
      return;
    }
    ai = new GoogleGenAI({ apiKey });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      const binary = atob(base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      playPcm(bytes.buffer);
    }
  } catch (error) {
    console.error("TTS Error:", error);
  }
}

let audioCtx: AudioContext | null = null;

function playPcm(buffer: ArrayBuffer) {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  const view = new DataView(buffer);
  const length = buffer.byteLength / 2;
  const audioBuffer = audioCtx.createBuffer(1, length, 24000);
  const channelData = audioBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const int16 = view.getInt16(i * 2, true);
    channelData[i] = int16 / 32768;
  }
  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioCtx.destination);
  source.start();
}

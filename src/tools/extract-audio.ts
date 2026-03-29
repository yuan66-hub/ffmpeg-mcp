/**
 * Tool: extract_audio - Extract audio track from video
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const extractAudioSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output audio file path (default: input_audio.mp3)"),
  format: z.enum(["mp3", "aac", "wav", "flac", "ogg"]).default("mp3").describe("Output audio format"),
  bitrate: z.string().default("192k").describe("Audio bitrate (e.g., 128k, 192k, 320k)"),
});

export async function extractAudio(args: z.infer<typeof extractAudioSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, "_audio", `.${args.format}`);

  const ffArgs = [
    "-i", args.input,
    "-vn",
    "-b:a", args.bitrate,
    "-y",
    output,
  ];

  await runFFmpeg(ffArgs);

  return {
    content: [
      {
        type: "text" as const,
        text: `Audio extracted: ${args.input} → ${output}\nFormat: ${args.format}, Bitrate: ${args.bitrate}`,
      },
    ],
  };
}

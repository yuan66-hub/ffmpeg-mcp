/**
 * Tool: compress - Compress video to reduce file size
 * Uses CRF-based encoding for quality-controlled compression
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const compressSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output file path (default: input_compressed.mp4)"),
  crf: z.number().min(0).max(51).default(23).describe("CRF value (0=lossless, 23=default, 51=worst). Lower = better quality, bigger file"),
  preset: z.enum(["ultrafast", "superfast", "veryfast", "faster", "fast", "medium", "slow", "slower", "veryslow"])
    .default("medium")
    .describe("Encoding speed preset. Slower = better compression"),
  codec: z.enum(["libx264", "libx265"]).default("libx264").describe("Video codec"),
});

export async function compress(args: z.infer<typeof compressSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, "_compressed", ".mp4");

  const ffArgs = [
    "-i", args.input,
    "-c:v", args.codec,
    "-crf", args.crf.toString(),
    "-preset", args.preset,
    "-c:a", "aac",
    "-b:a", "128k",
    "-y",
    output,
  ];

  await runFFmpeg(ffArgs);

  return {
    content: [
      {
        type: "text" as const,
        text: `Compressed successfully: ${args.input} → ${output}\nCRF: ${args.crf}, Preset: ${args.preset}, Codec: ${args.codec}`,
      },
    ],
  };
}

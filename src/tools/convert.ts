/**
 * Tool: convert - Convert media between formats
 * Common uses: MP4→MKV, AVI→MP4, WAV→MP3, FLAC→AAC, etc.
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const convertSchema = z.object({
  input: z.string().describe("Input file path"),
  output: z.string().describe("Output file path (determines format by extension)"),
  video_codec: z.string().optional().describe("Video codec (e.g., libx264, libx265, copy)"),
  audio_codec: z.string().optional().describe("Audio codec (e.g., aac, libmp3lame, copy)"),
  extra_args: z.array(z.string()).optional().describe("Additional FFmpeg arguments"),
});

export async function convert(args: z.infer<typeof convertSchema>) {
  await ensureFileExists(args.input);

  const ffArgs = ["-i", args.input, "-y"];

  if (args.video_codec) ffArgs.push("-c:v", args.video_codec);
  if (args.audio_codec) ffArgs.push("-c:a", args.audio_codec);
  if (args.extra_args) ffArgs.push(...args.extra_args);

  ffArgs.push(args.output);

  const result = await runFFmpeg(ffArgs);

  return {
    content: [
      {
        type: "text" as const,
        text: `Converted successfully: ${args.input} → ${args.output}\n${result.stderr}`,
      },
    ],
  };
}

/**
 * Tool: thumbnail - Generate thumbnail(s) from video
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const thumbnailSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output image path (default: input_thumb.jpg). Use %03d for sequences"),
  time: z.string().default("00:00:01").describe("Timestamp to capture (HH:MM:SS or seconds)"),
  count: z.number().optional().describe("Number of thumbnails to generate (evenly spaced). Overrides time parameter"),
  width: z.number().optional().describe("Output width in pixels (-1 for auto aspect ratio)"),
  height: z.number().optional().describe("Output height in pixels (-1 for auto aspect ratio)"),
});

export async function thumbnail(args: z.infer<typeof thumbnailSchema>) {
  await ensureFileExists(args.input);

  const ffArgs = ["-i", args.input];

  if (args.count && args.count > 1) {
    const output = resolveOutputPath(args.input, args.output, "_thumb_%03d", ".jpg");
    const vf: string[] = [];
    vf.push(`fps=1/${args.count}`);
    if (args.width || args.height) {
      vf.push(`scale=${args.width || -1}:${args.height || -1}`);
    }
    ffArgs.push("-vf", vf.join(","), "-y", output);
    await runFFmpeg(ffArgs);
    return {
      content: [{ type: "text" as const, text: `Generated ${args.count} thumbnails: ${output}` }],
    };
  }

  const output = resolveOutputPath(args.input, args.output, "_thumb", ".jpg");
  ffArgs.push("-ss", args.time, "-frames:v", "1");

  if (args.width || args.height) {
    ffArgs.push("-vf", `scale=${args.width || -1}:${args.height || -1}`);
  }

  ffArgs.push("-y", output);
  await runFFmpeg(ffArgs);

  return {
    content: [{ type: "text" as const, text: `Thumbnail generated: ${output}` }],
  };
}

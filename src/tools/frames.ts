/**
 * Tool: frames - Extract frames from video as images
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists } from "../ffmpeg.js";
import path from "node:path";

export const framesSchema = z.object({
  input: z.string().describe("Input video file path"),
  output_dir: z.string().describe("Output directory for extracted frames"),
  fps: z.number().default(1).describe("Frames per second to extract (e.g., 1=one per second, 0.2=one per 5 seconds)"),
  format: z.enum(["jpg", "png", "bmp"]).default("jpg").describe("Output image format"),
  start: z.string().optional().describe("Start time (HH:MM:SS)"),
  duration: z.string().optional().describe("Duration (HH:MM:SS or seconds)"),
});

export async function frames(args: z.infer<typeof framesSchema>) {
  await ensureFileExists(args.input);

  const ffArgs: string[] = [];
  if (args.start) ffArgs.push("-ss", args.start);
  if (args.duration) ffArgs.push("-t", args.duration);
  ffArgs.push("-i", args.input);
  ffArgs.push("-vf", `fps=${args.fps}`);
  ffArgs.push("-y", path.join(args.output_dir, `frame_%05d.${args.format}`));

  await runFFmpeg(ffArgs);

  return {
    content: [
      {
        type: "text" as const,
        text: `Frames extracted to: ${args.output_dir}\nFPS: ${args.fps}, Format: ${args.format}`,
      },
    ],
  };
}

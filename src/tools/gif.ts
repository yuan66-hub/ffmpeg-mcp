/**
 * Tool: gif - Convert video segment to high-quality GIF
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";

export const gifSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output GIF file path"),
  start: z.string().optional().describe("Start time (HH:MM:SS or seconds)"),
  duration: z.string().default("5").describe("Duration in seconds"),
  width: z.number().default(480).describe("Output width (-1 for auto)"),
  fps: z.number().default(15).describe("Frames per second"),
});

export async function gif(args: z.infer<typeof gifSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, "", ".gif");

  // Two-pass approach for high quality GIFs
  const palettePath = path.join(os.tmpdir(), `palette_${Date.now()}.png`);

  const inputArgs: string[] = [];
  if (args.start) inputArgs.push("-ss", args.start);
  inputArgs.push("-t", args.duration, "-i", args.input);

  const filters = `fps=${args.fps},scale=${args.width}:-1:flags=lanczos`;

  try {
    // Pass 1: generate palette
    await runFFmpeg([
      ...inputArgs,
      "-vf", `${filters},palettegen=stats_mode=diff`,
      "-y", palettePath,
    ]);

    // Pass 2: use palette for high quality output
    const inputArgs2: string[] = [];
    if (args.start) inputArgs2.push("-ss", args.start);
    inputArgs2.push("-t", args.duration, "-i", args.input, "-i", palettePath);

    await runFFmpeg([
      ...inputArgs2,
      "-lavfi", `${filters}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5`,
      "-y", output,
    ]);
  } finally {
    await fs.unlink(palettePath).catch(() => {});
  }

  return {
    content: [
      {
        type: "text" as const,
        text: `GIF created: ${output}\nSize: ${args.width}px, FPS: ${args.fps}, Duration: ${args.duration}s`,
      },
    ],
  };
}

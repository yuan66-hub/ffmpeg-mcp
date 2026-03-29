/**
 * Tool: crop - Crop video to specific region
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const cropSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output file path"),
  width: z.number().describe("Crop width in pixels"),
  height: z.number().describe("Crop height in pixels"),
  x: z.number().default(0).describe("X offset from top-left (default: 0, use -1 for center)"),
  y: z.number().default(0).describe("Y offset from top-left (default: 0, use -1 for center)"),
});

export async function crop(args: z.infer<typeof cropSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, "_cropped");

  const x = args.x === -1 ? "(in_w-out_w)/2" : args.x.toString();
  const y = args.y === -1 ? "(in_h-out_h)/2" : args.y.toString();

  await runFFmpeg([
    "-i", args.input,
    "-vf", `crop=${args.width}:${args.height}:${x}:${y}`,
    "-c:a", "copy",
    "-y",
    output,
  ]);

  return {
    content: [
      {
        type: "text" as const,
        text: `Cropped: ${args.input} → ${output}\nRegion: ${args.width}x${args.height} at (${args.x}, ${args.y})`,
      },
    ],
  };
}

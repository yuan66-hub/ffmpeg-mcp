/**
 * Tool: rotate - Rotate or flip video
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const rotateSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output file path"),
  angle: z.enum(["90", "180", "270", "hflip", "vflip"]).describe(
    "Rotation: 90/180/270 degrees clockwise, or hflip/vflip for mirror"
  ),
});

const FILTER_MAP: Record<string, string> = {
  "90": "transpose=1",
  "180": "transpose=1,transpose=1",
  "270": "transpose=2",
  "hflip": "hflip",
  "vflip": "vflip",
};

export async function rotate(args: z.infer<typeof rotateSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, `_rot${args.angle}`);

  await runFFmpeg([
    "-i", args.input,
    "-vf", FILTER_MAP[args.angle],
    "-c:a", "copy",
    "-y",
    output,
  ]);

  return {
    content: [
      {
        type: "text" as const,
        text: `Rotated: ${args.input} → ${output}\nAngle: ${args.angle}`,
      },
    ],
  };
}

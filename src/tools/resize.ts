/**
 * Tool: resize - Change video resolution/scale
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const resizeSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output file path"),
  width: z.number().describe("Target width (-1 for auto based on height)"),
  height: z.number().describe("Target height (-1 for auto based on width)"),
  codec: z.string().default("libx264").describe("Video codec"),
});

export async function resize(args: z.infer<typeof resizeSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, `_${args.width}x${args.height}`);

  // Ensure even dimensions (required by most codecs)
  const w = args.width === -1 ? -2 : args.width;
  const h = args.height === -1 ? -2 : args.height;

  await runFFmpeg([
    "-i", args.input,
    "-vf", `scale=${w}:${h}`,
    "-c:v", args.codec,
    "-c:a", "copy",
    "-y",
    output,
  ]);

  return {
    content: [
      {
        type: "text" as const,
        text: `Resized: ${args.input} → ${output}\nResolution: ${args.width}x${args.height}`,
      },
    ],
  };
}

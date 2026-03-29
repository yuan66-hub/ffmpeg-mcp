/**
 * Tool: volume - Adjust audio volume or normalize audio
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const volumeSchema = z.object({
  input: z.string().describe("Input media file path"),
  output: z.string().optional().describe("Output file path"),
  level: z.string().optional().describe("Volume level: number (1.5 = 150%), dB value (e.g., '3dB', '-5dB')"),
  normalize: z.boolean().default(false).describe("Auto-normalize audio loudness (EBU R128)"),
});

export async function volume(args: z.infer<typeof volumeSchema>) {
  await ensureFileExists(args.input);

  if (!args.level && !args.normalize) {
    throw new Error("Either 'level' or 'normalize' must be specified");
  }

  const output = resolveOutputPath(args.input, args.output, args.normalize ? "_normalized" : "_vol");

  if (args.normalize) {
    await runFFmpeg([
      "-i", args.input,
      "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-y",
      output,
    ]);
  } else {
    await runFFmpeg([
      "-i", args.input,
      "-af", `volume=${args.level}`,
      "-y",
      output,
    ]);
  }

  return {
    content: [
      {
        type: "text" as const,
        text: `Volume adjusted: ${args.input} → ${output}\n${args.normalize ? "Normalized (EBU R128)" : `Level: ${args.level}`}`,
      },
    ],
  };
}

/**
 * Tool: trim - Cut/trim a segment from media file
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const trimSchema = z.object({
  input: z.string().describe("Input media file path"),
  output: z.string().optional().describe("Output file path"),
  start: z.string().describe("Start time (HH:MM:SS or seconds, e.g., '00:01:30' or '90')"),
  end: z.string().optional().describe("End time (HH:MM:SS or seconds)"),
  duration: z.string().optional().describe("Duration (HH:MM:SS or seconds). Alternative to end"),
});

export async function trim(args: z.infer<typeof trimSchema>) {
  await ensureFileExists(args.input);
  const output = resolveOutputPath(args.input, args.output, "_trimmed");

  const ffArgs = ["-i", args.input, "-ss", args.start];

  if (args.end) {
    ffArgs.push("-to", args.end);
  } else if (args.duration) {
    ffArgs.push("-t", args.duration);
  }

  ffArgs.push("-c", "copy", "-y", output);

  await runFFmpeg(ffArgs);

  return {
    content: [
      {
        type: "text" as const,
        text: `Trimmed: ${args.input} → ${output}\nFrom ${args.start}${args.end ? ` to ${args.end}` : ""}${args.duration ? ` duration ${args.duration}` : ""}`,
      },
    ],
  };
}

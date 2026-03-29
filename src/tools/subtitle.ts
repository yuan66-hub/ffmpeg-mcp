/**
 * Tool: subtitle - Add subtitles to video (burn-in or soft)
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const subtitleSchema = z.object({
  input: z.string().describe("Input video file path"),
  subtitle: z.string().describe("Subtitle file path (.srt, .ass, .vtt)"),
  output: z.string().optional().describe("Output file path"),
  mode: z.enum(["burn", "soft"]).default("burn").describe("burn: hardcode into video; soft: add as selectable track"),
  font_size: z.number().default(24).describe("Font size for burn-in subtitles"),
});

export async function subtitle(args: z.infer<typeof subtitleSchema>) {
  await ensureFileExists(args.input);
  await ensureFileExists(args.subtitle);
  const output = resolveOutputPath(args.input, args.output, "_subtitled");

  if (args.mode === "burn") {
    // Burn subtitles into video
    const subPath = args.subtitle.replace(/\\/g, "/").replace(/:/g, "\\:");
    await runFFmpeg([
      "-i", args.input,
      "-vf", `subtitles='${subPath}':force_style='FontSize=${args.font_size}'`,
      "-c:a", "copy",
      "-y",
      output,
    ]);
  } else {
    // Soft subtitles (selectable track)
    await runFFmpeg([
      "-i", args.input,
      "-i", args.subtitle,
      "-c", "copy",
      "-c:s", "mov_text",
      "-y",
      output,
    ]);
  }

  return {
    content: [
      {
        type: "text" as const,
        text: `Subtitles added (${args.mode}): ${args.input} → ${output}`,
      },
    ],
  };
}

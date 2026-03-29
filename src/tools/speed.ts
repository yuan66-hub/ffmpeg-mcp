/**
 * Tool: speed - Change playback speed of video/audio
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const speedSchema = z.object({
  input: z.string().describe("Input media file path"),
  output: z.string().optional().describe("Output file path"),
  factor: z.number().min(0.25).max(4).describe("Speed factor (0.5=half speed, 2=double speed)"),
});

export async function speed(args: z.infer<typeof speedSchema>) {
  await ensureFileExists(args.input);
  const label = args.factor > 1 ? "fast" : "slow";
  const output = resolveOutputPath(args.input, args.output, `_${label}_${args.factor}x`);

  // Video: setpts, Audio: atempo (atempo only supports 0.5-2x, chain for wider range)
  const videoPts = (1 / args.factor).toFixed(4);
  const audioFilters: string[] = [];

  let remaining = args.factor;
  while (remaining > 2) {
    audioFilters.push("atempo=2.0");
    remaining /= 2;
  }
  while (remaining < 0.5) {
    audioFilters.push("atempo=0.5");
    remaining /= 0.5;
  }
  audioFilters.push(`atempo=${remaining.toFixed(4)}`);

  await runFFmpeg([
    "-i", args.input,
    "-filter_complex",
    `[0:v]setpts=${videoPts}*PTS[v];[0:a]${audioFilters.join(",")}[a]`,
    "-map", "[v]",
    "-map", "[a]",
    "-y",
    output,
  ]);

  return {
    content: [
      {
        type: "text" as const,
        text: `Speed changed: ${args.input} → ${output}\nFactor: ${args.factor}x`,
      },
    ],
  };
}

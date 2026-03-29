/**
 * Tool: probe - Get detailed media file information
 */
import { z } from "zod";
import { runFFprobe, ensureFileExists } from "../ffmpeg.js";

export const probeSchema = z.object({
  input: z.string().describe("Path to the media file to analyze"),
});

export async function probe(args: z.infer<typeof probeSchema>) {
  await ensureFileExists(args.input);

  const result = await runFFprobe([
    "-v", "quiet",
    "-print_format", "json",
    "-show_format",
    "-show_streams",
    args.input,
  ]);

  const info = JSON.parse(result.stdout);
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(info, null, 2),
      },
    ],
  };
}

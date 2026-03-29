/**
 * Tool: merge - Concatenate multiple media files
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists } from "../ffmpeg.js";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";

export const mergeSchema = z.object({
  inputs: z.array(z.string()).min(2).describe("Array of input file paths to concatenate"),
  output: z.string().describe("Output file path"),
  method: z.enum(["concat_demuxer", "concat_filter"]).default("concat_demuxer")
    .describe("concat_demuxer: same codec, fast. concat_filter: different codecs, re-encodes"),
});

export async function merge(args: z.infer<typeof mergeSchema>) {
  for (const input of args.inputs) {
    await ensureFileExists(input);
  }

  if (args.method === "concat_demuxer") {
    // Create temp file list
    const listFile = path.join(os.tmpdir(), `ffmpeg_concat_${Date.now()}.txt`);
    const content = args.inputs.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n");
    await fs.writeFile(listFile, content, "utf-8");

    try {
      await runFFmpeg([
        "-f", "concat",
        "-safe", "0",
        "-i", listFile,
        "-c", "copy",
        "-y",
        args.output,
      ]);
    } finally {
      await fs.unlink(listFile).catch(() => {});
    }
  } else {
    // concat filter - re-encodes, works with different codecs
    const ffArgs: string[] = [];
    for (const input of args.inputs) {
      ffArgs.push("-i", input);
    }

    const filterInputs = args.inputs.map((_, i) => `[${i}:v][${i}:a]`).join("");
    ffArgs.push(
      "-filter_complex",
      `${filterInputs}concat=n=${args.inputs.length}:v=1:a=1[outv][outa]`,
      "-map", "[outv]",
      "-map", "[outa]",
      "-y",
      args.output
    );

    await runFFmpeg(ffArgs);
  }

  return {
    content: [
      {
        type: "text" as const,
        text: `Merged ${args.inputs.length} files → ${args.output}\nMethod: ${args.method}`,
      },
    ],
  };
}

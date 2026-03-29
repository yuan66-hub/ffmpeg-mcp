/**
 * Tool: watermark - Add image or text watermark to video
 */
import { z } from "zod";
import { runFFmpeg, ensureFileExists, resolveOutputPath } from "../ffmpeg.js";

export const watermarkSchema = z.object({
  input: z.string().describe("Input video file path"),
  output: z.string().optional().describe("Output file path"),
  image: z.string().optional().describe("Watermark image file path (PNG with transparency recommended)"),
  text: z.string().optional().describe("Text watermark content (used if no image provided)"),
  position: z.enum(["top-left", "top-right", "bottom-left", "bottom-right", "center"])
    .default("bottom-right")
    .describe("Watermark position"),
  opacity: z.number().min(0).max(1).default(0.7).describe("Watermark opacity (0-1)"),
  font_size: z.number().default(24).describe("Font size for text watermark"),
});

const POSITION_MAP = {
  "top-left": { overlay: "10:10", drawtext: "x=10:y=10" },
  "top-right": { overlay: "W-w-10:10", drawtext: "x=w-tw-10:y=10" },
  "bottom-left": { overlay: "10:H-h-10", drawtext: "x=10:y=h-th-10" },
  "bottom-right": { overlay: "W-w-10:H-h-10", drawtext: "x=w-tw-10:y=h-th-10" },
  "center": { overlay: "(W-w)/2:(H-h)/2", drawtext: "x=(w-tw)/2:y=(h-th)/2" },
};

export async function watermark(args: z.infer<typeof watermarkSchema>) {
  await ensureFileExists(args.input);
  if (!args.image && !args.text) {
    throw new Error("Either 'image' or 'text' must be provided for watermark");
  }

  const output = resolveOutputPath(args.input, args.output, "_watermarked");
  const pos = POSITION_MAP[args.position];

  if (args.image) {
    await ensureFileExists(args.image);
    const ffArgs = [
      "-i", args.input,
      "-i", args.image,
      "-filter_complex",
      `[1:v]format=rgba,colorchannelmixer=aa=${args.opacity}[wm];[0:v][wm]overlay=${pos.overlay}`,
      "-c:a", "copy",
      "-y",
      output,
    ];
    await runFFmpeg(ffArgs);
  } else {
    const ffArgs = [
      "-i", args.input,
      "-vf",
      `drawtext=text='${args.text}':fontsize=${args.font_size}:fontcolor=white@${args.opacity}:${pos.drawtext}`,
      "-c:a", "copy",
      "-y",
      output,
    ];
    await runFFmpeg(ffArgs);
  }

  return {
    content: [
      {
        type: "text" as const,
        text: `Watermark added: ${args.input} → ${output}\nType: ${args.image ? "image" : "text"}, Position: ${args.position}`,
      },
    ],
  };
}

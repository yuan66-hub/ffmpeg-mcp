/**
 * FFmpeg MCP Server - Tool registration and server setup
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { probe, probeSchema } from "./tools/probe.js";
import { convert, convertSchema } from "./tools/convert.js";
import { compress, compressSchema } from "./tools/compress.js";
import { extractAudio, extractAudioSchema } from "./tools/extract-audio.js";
import { thumbnail, thumbnailSchema } from "./tools/thumbnail.js";
import { trim, trimSchema } from "./tools/trim.js";
import { merge, mergeSchema } from "./tools/merge.js";
import { watermark, watermarkSchema } from "./tools/watermark.js";
import { gif, gifSchema } from "./tools/gif.js";
import { resize, resizeSchema } from "./tools/resize.js";
import { speed, speedSchema } from "./tools/speed.js";
import { rotate, rotateSchema } from "./tools/rotate.js";
import { addAudio, addAudioSchema } from "./tools/add-audio.js";
import { subtitle, subtitleSchema } from "./tools/subtitle.js";
import { volume, volumeSchema } from "./tools/volume.js";
import { crop, cropSchema } from "./tools/crop.js";
import { frames, framesSchema } from "./tools/frames.js";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "ffmpeg-mcp",
    version: "1.0.0",
  });

  // ===== Media Analysis =====
  server.tool(
    "probe",
    "Get detailed media file information (format, streams, duration, codecs, resolution, bitrate, etc.)",
    probeSchema.shape,
    probe
  );

  // ===== Format Conversion =====
  server.tool(
    "convert",
    "Convert media between formats (e.g., MP4→MKV, AVI→MP4, WAV→MP3, MOV→MP4). Supports custom codecs.",
    convertSchema.shape,
    convert
  );

  // ===== Video Compression =====
  server.tool(
    "compress",
    "Compress video to reduce file size using CRF-based H.264/H.265 encoding. Control quality vs size trade-off.",
    compressSchema.shape,
    compress
  );

  // ===== Audio Extraction =====
  server.tool(
    "extract_audio",
    "Extract audio track from video file. Supports MP3, AAC, WAV, FLAC, OGG output formats.",
    extractAudioSchema.shape,
    extractAudio
  );

  // ===== Thumbnails =====
  server.tool(
    "thumbnail",
    "Generate thumbnail image(s) from video at a specific time or evenly spaced throughout.",
    thumbnailSchema.shape,
    thumbnail
  );

  // ===== Trim/Cut =====
  server.tool(
    "trim",
    "Cut/trim a segment from media file by specifying start time and end time or duration. Uses stream copy (fast, no re-encoding).",
    trimSchema.shape,
    trim
  );

  // ===== Merge/Concatenate =====
  server.tool(
    "merge",
    "Concatenate multiple media files into one. Supports same-codec fast concat or cross-codec re-encoding.",
    mergeSchema.shape,
    merge
  );

  // ===== Watermark =====
  server.tool(
    "watermark",
    "Add image or text watermark to video. Supports position control (corners/center) and opacity.",
    watermarkSchema.shape,
    watermark
  );

  // ===== GIF =====
  server.tool(
    "gif",
    "Convert video segment to high-quality GIF with two-pass palette optimization. Control size, FPS, and duration.",
    gifSchema.shape,
    gif
  );

  // ===== Resize =====
  server.tool(
    "resize",
    "Change video resolution/scale. Specify width and height (-1 for auto aspect ratio).",
    resizeSchema.shape,
    resize
  );

  // ===== Speed =====
  server.tool(
    "speed",
    "Change playback speed of video and audio (0.25x slow-mo to 4x fast forward).",
    speedSchema.shape,
    speed
  );

  // ===== Rotate =====
  server.tool(
    "rotate",
    "Rotate video (90°/180°/270°) or flip (horizontal/vertical mirror).",
    rotateSchema.shape,
    rotate
  );

  // ===== Add Audio =====
  server.tool(
    "add_audio",
    "Add or replace audio track in video. Mix with original audio or replace entirely.",
    addAudioSchema.shape,
    addAudio
  );

  // ===== Subtitles =====
  server.tool(
    "subtitle",
    "Add subtitles to video - burn into video (hardcode) or add as selectable soft track. Supports SRT, ASS, VTT.",
    subtitleSchema.shape,
    subtitle
  );

  // ===== Volume =====
  server.tool(
    "volume",
    "Adjust audio volume level or normalize audio loudness (EBU R128 standard).",
    volumeSchema.shape,
    volume
  );

  // ===== Crop =====
  server.tool(
    "crop",
    "Crop video to a specific region. Specify width, height, and position offset.",
    cropSchema.shape,
    crop
  );

  // ===== Frame Extraction =====
  server.tool(
    "frames",
    "Extract frames from video as image sequence (JPG/PNG/BMP). Control extraction rate with FPS parameter.",
    framesSchema.shape,
    frames
  );

  return server;
}

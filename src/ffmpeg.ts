/**
 * FFmpeg/FFprobe command execution utilities
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);

const MAX_BUFFER = 50 * 1024 * 1024; // 50MB

export interface ExecResult {
  stdout: string;
  stderr: string;
}

export async function runFFmpeg(args: string[]): Promise<ExecResult> {
  try {
    const result = await execFileAsync("ffmpeg", args, {
      maxBuffer: MAX_BUFFER,
      timeout: 600_000, // 10 minutes
    });
    return { stdout: result.stdout, stderr: result.stderr };
  } catch (err: any) {
    if (err.stdout || err.stderr) {
      throw new Error(
        `FFmpeg error: ${err.stderr || err.stdout || err.message}`
      );
    }
    throw new Error(`FFmpeg execution failed: ${err.message}`);
  }
}

export async function runFFprobe(args: string[]): Promise<ExecResult> {
  try {
    const result = await execFileAsync("ffprobe", args, {
      maxBuffer: MAX_BUFFER,
      timeout: 60_000,
    });
    return { stdout: result.stdout, stderr: result.stderr };
  } catch (err: any) {
    if (err.stdout || err.stderr) {
      throw new Error(
        `FFprobe error: ${err.stderr || err.stdout || err.message}`
      );
    }
    throw new Error(`FFprobe execution failed: ${err.message}`);
  }
}

export async function ensureFileExists(filePath: string): Promise<void> {
  try {
    await fs.access(filePath);
  } catch {
    throw new Error(`File not found: ${filePath}`);
  }
}

export function resolveOutputPath(
  input: string,
  output: string | undefined,
  suffix: string,
  ext?: string
): string {
  if (output) return output;
  const parsed = path.parse(input);
  return path.join(parsed.dir, `${parsed.name}${suffix}${ext || parsed.ext}`);
}

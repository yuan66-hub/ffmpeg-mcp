/**
 * Tool: add_audio - Add/replace audio track in video
 */
import { z } from 'zod'
import { runFFmpeg, ensureFileExists, resolveOutputPath } from '../ffmpeg.js'

export const addAudioSchema = z.object({
  video: z.string().describe('Input video file path'),
  audio: z.string().describe('Audio file to add/overlay'),
  output: z.string().optional().describe('Output file path'),
  mode: z
    .enum(['replace', 'mix'])
    .default('replace')
    .describe('replace: remove original audio; mix: overlay with original'),
  volume: z
    .number()
    .min(0)
    .max(2)
    .default(1)
    .describe('Volume of the added audio (0-2)')
})

export async function addAudio(args: z.infer<typeof addAudioSchema>) {
  await ensureFileExists(args.video)
  await ensureFileExists(args.audio)
  const output = resolveOutputPath(args.video, args.output, '_with_audio')

  if (args.mode === 'replace') {
    await runFFmpeg([
      '-i',
      args.video,
      '-i',
      args.audio,
      '-c:v',
      'copy',
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-shortest',
      '-y',
      output
    ])
  } else {
    await runFFmpeg([
      '-i',
      args.video,
      '-i',
      args.audio,
      '-filter_complex',
      `[1:a]volume=${args.volume}[a1];[0:a][a1]amix=inputs=2:duration=first`,
      '-c:v',
      'copy',
      '-y',
      output
    ])
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: `Audio ${args.mode === 'replace' ? 'replaced' : 'mixed'}: ${
          args.video
        } + ${args.audio} → ${output}`
      }
    ]
  }
}

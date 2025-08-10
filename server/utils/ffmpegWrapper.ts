import { execSync, spawn } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import type { Chapter, Metadata } from '~/shared/types';
import { Job } from '../jobManager';

function hasStderr(err: any): err is { stderr: Buffer } {
    return !!err.stderr;
}

function runCommand(command: string, args: string[]): string {
    try {
        const result = execSync(`${command} ${args.join(' ')}`);
        return result.toString().trim();
    } catch (e: unknown) {
        if (hasStderr(e)) {
            console.error(e.stderr.toString());
            throw new Error(e.stderr.toString());
        }
        throw new Error(`Unknown error: ${e}`);
    }
}

export function getDurationSeconds(filePath: string): number {
    const args = [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1',
        filePath
    ];
    const duration = parseInt(runCommand('ffprobe', args));
    if (isNaN(duration)) {
        throw new Error('Failed to parse duration');
    }
    return duration
}

export function getChapters(filePath: string): Chapter[] {
    const args = [
        '-v', 'error',
        '-print_format', 'json',
        '-show_chapters',
        filePath
    ];
    try {
        const result = execSync(`ffprobe ${args.join(' ')}`);
        const chaptersData = JSON.parse(result.toString());
        return chaptersData.chapters.map((chapter: any) => ({
            timebaseTop: parseInt(chapter.time_base.split('/')[0]),
            timebaseBottom: parseInt(chapter.time_base.split('/')[1]),
            start: chapter.start,
            end: chapter.end,
            title: chapter.tags?.title || ''
        }));
    } catch (e: unknown) {
        if (hasStderr(e)) {
            console.error(e.stderr.toString());
            throw new Error(e.stderr.toString());
        }
        throw new Error(`Unknown error: ${e}`);
    }
}

export function writeMetadataFile(outputFilePath: string, metadata: Metadata) {
    const headers = [
        ';FFMETADATA1',
        `album=${metadata.album}`
    ];
    if (metadata.episode_id) {
        headers.push(`title=${metadata.episode_id} ${metadata.title}`);
        headers.push(`episode_id=${metadata.episode_id}`);
    }
    else {
        headers.push(`title=${metadata.title}`);
    }
    const content = [
        headers,
        ...metadata.chapters.map(chapter => {
            return [
                '[CHAPTER]',
                `TIMEBASE=${chapter.timebaseTop}/${chapter.timebaseBottom}`,
                `START=${chapter.start}`,
                `END=${chapter.end}`,
                `title=${chapter.title}`
            ];
        })
    ].flat().join('\n');
    writeFileSync(outputFilePath, content + '\n', 'utf8');
}

export async function convertToMp4(job: Job, inputFilePath: string, outputFilePath: string, metadataFilePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
        try {
            const duration = getDurationSeconds('/data/mkv/750-6-20250221-1930-211.mkv');
            const args = [
                '-v', 'quiet',
                '-stats',
                '-y',
                '-c:v', 'mpeg2_cuvid',
                '-deint', '2',
                '-drop_second_field', '1',
                '-i', inputFilePath,
                '-i', metadataFilePath,
                '-map_metadata', '1',
                '-vf', 'fps=30000/1001,scale=1280:720',
                '-async', '1',
                '-aspect', '16:9',
                '-c:v', 'h264_nvenc',
                '-profile:v', 'high',
                '-g', '150',
                '-b:v', '0',
                '-cq', '30',
                '-c:a', 'aac',
                '-ac', '2',
                '-b:a', '128k',
                '-brand', 'mp42',
                outputFilePath
            ]

            const ffmpeg = spawn('ffmpeg', args);

            ffmpeg.on('exit', (code) => {
                if (code === 0) {
                    job.progress = 95;
                    job.message = 'Convert to MP4 completed';
                    resolve();
                } else {
                    job.progress = 0;
                    job.message = `Convert to MP4 failed with exit code ${code}`;
                    reject(new Error(job.message));
                }
            });

            ffmpeg.on('error', (err) => {
                job.progress = 0;
                job.message = `Convert to MP4 failed with error: ${err.message}`;
                reject(new Error(job.message));
            });


            ffmpeg.stdout.on("data", (data) => {
                // job.message = data.toString();
            });
            ffmpeg.stderr.on("data", (data) => {
                job.message = data.toString();
                const match = job.message.match(/time=(?<hour>\d\d):(?<minute>\d\d):(?<sec>\d\d)/)
                if (match?.groups) {
                    const { hour, minute, sec } = match.groups;
                    job.progress = Math.floor((parseInt(hour) * 3600 + parseInt(minute) * 60 + parseInt(sec)) * 95 / duration);
                }
            });
        } catch (err: any) {
            job.progress = 0;
            job.message = `Convert to MP4 failed with error: ${err.message}`;
            reject(new Error(job.message));
        }
    })
}

export function exportMedadataFile(mp4FilePath: string, metadataFilePath: string) {
    const args = [
        '-v', 'quiet',
        '-i', mp4FilePath,
        '-f', 'ffmetadata',
        metadataFilePath
    ];
    runCommand('ffmpeg', args);
}

export function fixChapterOrder(inputMetadataFilePath: string, outputMetadataFilePath: string, chapters: Chapter[]) {
    const originalLines = readFileSync(inputMetadataFilePath, 'utf8').split('\n');
    let titleIndex = -1
    const lines = originalLines.map((line, index) => {
        if (line.startsWith('title=') && titleIndex >= 0) {
            // Fix title using the chapter title
            return `title=${chapters[titleIndex].title}`;
        }
        else if (line.startsWith('[CHAPTER]')) {
            // Increment titleIndex for each chapter
            titleIndex++;
        }
        return line; // Keep other lines unchanged
    });
    // Write the modified lines back to the file
    writeFileSync(outputMetadataFilePath, lines.join('\n'), 'utf8');
}

export function importMetadataFile(tmpMp4FilePath: string, outputFilePath: string, metadataFilePath: string) {
    const args = [
        '-y',
        '-v', 'quiet',
        '-i', tmpMp4FilePath,
        '-i', metadataFilePath,
        '-map_chapters', '1',
        '-codec', 'copy',
        outputFilePath
    ];
    runCommand('ffmpeg', args);
}

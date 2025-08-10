import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { Metadata } from '~/shared/types';
import { Job, registerJob, unregisterJob } from '../jobManager';
import { convertToMp4, exportMedadataFile, fixChapterOrder, importMetadataFile, writeMetadataFile } from '../utils/ffmpegWrapper';

const processJob = async (job: Job, inputFilePath: string, outputFilePath: string, metadata: Metadata) => {
    let tmpDir;
    try {
        tmpDir = mkdtempSync(join(tmpdir(), 'hoge'));
        const metadata1FilePath = join(tmpDir, 'metadata1.txt');
        const medatadat2FilePath = join(tmpDir, 'metadata2.txt');
        const medatadat3FilePath = join(tmpDir, 'metadata3.txt');
        const tmpMp4FilePath = join(tmpDir, 'tmp.mp4');

        writeMetadataFile(metadata1FilePath, metadata);
        await convertToMp4(job, inputFilePath, tmpMp4FilePath, metadata1FilePath);
        exportMedadataFile(tmpMp4FilePath, medatadat2FilePath);
        job.progress = 96;
        job.message = 'Export metadata completed';
        fixChapterOrder(medatadat2FilePath, medatadat3FilePath, metadata.chapters);
        job.progress = 98;
        job.message = 'Fix chapter order completed';
        importMetadataFile(tmpMp4FilePath, outputFilePath, medatadat3FilePath);
        job.progress = 100;
        job.message = 'Job finished successfully';
        unregisterJob(job.jobId);
    }
    catch (err: any) {
        console.error('Error processing job:', err.message);
        throw createError({
            statusCode: 500,
            message: 'Internal Server Error'
        });
    }
    finally {
        try {
            if (tmpDir) {
                rmSync(tmpDir, { recursive: true });
            }
        }
        catch (e) {
            console.error(`An error has occurred while removing the temp folder at ${tmpDir}. Please remove it manually. Error: ${e}`);
        }
    }
}

export default defineEventHandler((event) => {
    // 入力パラメータ
    // tid: string; "750-6-20250221-1930-211" のような形式
    const tid = "750-6-20250221-1930-211"

    const inputFilePath = `/data/mkv/${tid}.mkv`;
    const outputFilePath = `/data/mp4/${tid}.mp4`;

    // Validataion1: 入力ファイルが存在するか
    if (existsSync(inputFilePath) === false) {
        return createError({
            statusCode: 404,
            message: `File not found: /data/mkv/${tid}.mkv`
        });
    }

    // Validataion2: 出力ファイルが存在しないか
    if (existsSync(outputFilePath) === true) {
        return createError({
            statusCode: 409,
            message: `File already exists: /data/mp4/${tid}.mp4`
        });
    }

    const chapters = getChapters(inputFilePath);

    // Validataion3: DB から、タイトルや Chapter 情報が取得できるか
    const metadata: Metadata = {
        album: '機動戦士ガンダムW',
        title: 'テスト回 OP のみ',
        episode_id: '06',
        chapters
    }

    if (!metadata) {
        return createError({
            statusCode: 404,
            message: `Metadata not found for tid: ${tid}`
        });
    }

    // jobId の生成
    const job = registerJob()

    processJob(job, inputFilePath, outputFilePath, metadata)

    return job
})


import { describe, expect, it } from 'vitest'
import { getChapters, getDurationSeconds } from './ffmpegWrapper'

describe('getDurationSeconds', () => {
    describe('success cases', () => {
        it('should return the duration in seconds for a valid video file', () => {
            const filePath = '/data/mkv/750-6-20250221-1930-211.mkv';
            const duration = getDurationSeconds(filePath);
            expect(duration).toBeGreaterThan(0);
        })
    })
    describe('failure cases', () => {
        it('should throw an error for invalid file path', () => {
            const invalidFilePath = 'invalid/path/to/file.mp4';
            expect(() => getDurationSeconds(invalidFilePath)).toThrow(`${invalidFilePath}: No such file or directory`);
        })
    })
})

describe('getChapters', () => {
    describe('success cases', () => {
        it('should return an array of chapters for a valid video file', () => {
            const filePath = '/data/mkv/750-6-20250221-1930-211.mkv';
            const chapters = getChapters(filePath);
            expect(Array.isArray(chapters)).toBe(true);
            expect(chapters.length).toBeGreaterThan(0);
            console.log(chapters);
            chapters.forEach(chapter => {
                expect(chapter).toHaveProperty('timebaseTop');
                expect(chapter).toHaveProperty('timebaseBottom');
                expect(chapter).toHaveProperty('start');
                expect(chapter).toHaveProperty('end');
                expect(chapter).toHaveProperty('title');
            });
            expect(chapters[1].title).toBe('Credits');
            expect(chapters[1].start).toBe(80013266700);
            expect(chapters[1].end).toBe(96000000000);
            expect(chapters[1].timebaseTop).toBe(1);
            expect(chapters[1].timebaseBottom).toBe(1000000000);
        })
    })
})

export type JobStatus = 'running' | 'finished' | 'error';

export interface Job {
    id: string;
    pid: number;
    command: string[];
    status: JobStatus;
    startedAt: number;
    finishedAt?: number;
    progress: string;
    error?: string;
}

export const jobs: Record<string, Job> = {};

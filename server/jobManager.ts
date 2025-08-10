export interface Job {
    jobId: number;
    type: 'FileCopy' | 'Encode'
    progress: number;
    message: string;
}

let _jobId = 0;

const _jobs: Job[] = [];

export function registerJob(): Job {
    const jobId = ++_jobId;
    const job: Job = {
        jobId,
        type: 'Encode',
        progress: 0,
        message: 'Job started'
    };
    _jobs.push(job);
    return job;
}

export function unregisterJob(jobId: number) {
    const index = _jobs.findIndex(job => job.jobId === jobId);
    if (index !== -1) {
        _jobs.splice(index, 1);
    }
}

export function clear() {
    _jobs.splice(0, _jobs.length);
}

export function getJobs(): Job[] {
    return _jobs;
}

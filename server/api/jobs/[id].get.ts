import { jobs } from '../../jobs';

export default defineEventHandler((event) => {
    const { req, res } = event.node;
    // SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const id = event.context.params!.id

    function sendProgress() {
        const job = jobs[id];
        if (!job) {
            res.write(`event: error\ndata: ${JSON.stringify({ error: 'Job not found' })}\n\n`);
            res.end();
            return;
        }
        res.write(`event: progress\ndata: ${JSON.stringify(job)}\n\n`);
        if (job.status === 'finished' || job.status === 'error') {
            res.end();
        }
    }

    // 初回送信
    sendProgress();

    // 1秒ごとに進捗送信
    const interval = setInterval(() => {
        sendProgress();
        const job = jobs[id];
        if (!job || job.status === 'finished' || job.status === 'error') {
            clearInterval(interval);
        }
    }, 1000);

    // クライアント切断時
    req.on('close', () => {
        clearInterval(interval);
        res.end();
    });
})

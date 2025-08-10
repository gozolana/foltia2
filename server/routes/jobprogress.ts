import { clear, getJobs } from '../jobManager'

export default defineEventHandler(async (event) => {
    const eventStream = createEventStream(event)

    clear()

    const interval = setInterval(async () => {
        await eventStream.push(`${JSON.stringify(getJobs())}`)
    }, 1000)

    eventStream.onClosed(async () => {
        clearInterval(interval)
        await eventStream.close()
    })

    return eventStream.send()
})
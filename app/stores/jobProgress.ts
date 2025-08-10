import { defineStore } from "pinia"
import type { JobProgress } from "~~/server/jobprogress"

export const useJobProgressStore = defineStore('jobProgress', () => {
    const message = ref<string>('')
    const eventSource = new EventSource('/jobprogress')
    eventSource.onmessage = (event) => {
        message.value = JSON.parse(event.data)
    }
    return {
        message
    }
})
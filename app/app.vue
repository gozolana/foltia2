<script setup lang="ts">
import { ref } from 'vue';
import { useJobProgressStore } from './stores/jobProgress';

const jobProgress = ref<any>(null);
const jobError = ref<string | null>(null);

const jpStore = useJobProgressStore();

const result = ref<any>(null);

const startEncoding = async () => {
  const res = await $fetch('/api/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  });[]
  result.value = res
};
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <div>{{ jpStore.message }}</div>
    <input type="button" value="Click me!" @click="startEncoding" />
    <div v-if="jobProgress">
      <pre>{{ jobProgress }}</pre>
    </div>
    <div>{{ result }}</div>
    <div v-if="jobError" style="color: red;">
      {{ jobError }}
    </div>
  </div>
</template>

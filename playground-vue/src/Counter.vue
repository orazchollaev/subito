<script setup lang="ts">
import { ref } from 'vue'

const { start } = defineProps<{ start: number }>()
const count = ref(start)
</script>

<template>
  <button @click="count++">Count: {{ count }}</button>
</template>

<style scoped>
button {
  padding: 1rem 2rem;
  border: 0;
  border-radius: 0.5rem;
  background: #18794e;
  color: white;
  font: inherit;
  font-size: 1.5rem;
  cursor: pointer;
}
</style>

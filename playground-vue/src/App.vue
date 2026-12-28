<script setup lang="ts">
import Counter from './Counter.vue'
</script>

<template>
  <h1>Subito + Vue</h1>
  <Counter :start="0" />
</template>

<style>
body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  font-family: system-ui, sans-serif;
  text-align: center;
}
</style>

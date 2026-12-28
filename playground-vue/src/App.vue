<script setup lang="ts">
import Counter from './Counter.vue'
import logo from './logo.svg'
</script>

<template>
  <img :src="logo" alt="Subito" />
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

img {
  display: block;
  margin: 0 auto 2rem;
}
</style>

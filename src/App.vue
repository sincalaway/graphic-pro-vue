<template>
  <div class="app-container">
    <Sidebar />
    <Workspace />
    <Properties />
  </div>
</template>

<script setup>
import Sidebar from './components/Sidebar.vue';
import Workspace from './components/Workspace.vue';
import Properties from './components/Properties.vue';
</script>

<style>
.app-container { display: flex; width: 100vw; height: 100vh; overflow: hidden; }
</style>
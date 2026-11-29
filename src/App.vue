<template>
  <div class="app-container" :data-tab="mobileTab">
    <Sidebar />
    <Workspace />
    <nav class="mobile-tabs" role="tablist" aria-label="面板切换">
      <button role="tab" :aria-selected="mobileTab === 'assets'" @click="mobileTab = 'assets'">
        <i class="fas fa-shapes" aria-hidden="true"></i> 素材
      </button>
      <button role="tab" :aria-selected="mobileTab === 'props'" @click="mobileTab = 'props'">
        <i class="fas fa-sliders-h" aria-hidden="true"></i> 属性
      </button>
    </nav>
    <Properties />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import Sidebar from './components/Sidebar.vue';
import Workspace from './components/Workspace.vue';
import Properties from './components/Properties.vue';

// 仅在移动端布局中生效：切换下方显示素材面板还是属性面板
const mobileTab = ref('assets');
</script>

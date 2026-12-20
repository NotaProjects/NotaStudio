<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'

const version = import.meta.env.VITE_NOTA_VERSION
const links = [
  ['NotaKit', 'https://github.com/NotaProjects/NotaKit'],
  ['Apache-2.0', '/LICENSE'],
  ['第三方许可', '/THIRD_PARTY.md'],
]
</script>

<template>
  <section class="about">
    <div class="studio-brand">
      <strong>Nota <span>Studio</span></strong>
      <sup>by <a href="https://github.com/VisoTC" target="_blank" rel="noopener noreferrer">VisoTC</a></sup>
      <small v-if="version">{{ version }}</small>
    </div>
    <p>用 Nota Studio 创作、试听和打印乐谱，随时切换简谱、五线谱或简五对照。</p>
    <p>由 NotaKit 提供制谱引擎，使用 Vue 3 构建。</p>
    <div class="links">
      <a v-for="[label, url] in links" :key="url" :href="url" target="_blank" rel="noopener noreferrer">
        {{ label }}<ArrowUpRight :size="14" aria-hidden="true" />
      </a>
    </div>
  </section>
</template>

<style scoped>
.about { padding: 20px 20px 2px }
.links { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap }
.studio-brand small { font: 400 12px ui-monospace, monospace }
p { margin: 5px 0 0; color: var(--muted); line-height: 1.6 }
p + p { margin-top: 10px; text-wrap: pretty }
.links { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 14px; justify-content: space-between }
a { display: inline-flex; align-items: center; gap: 3px; color: var(--accent); text-decoration: none }
a:hover { text-decoration: underline }
</style>

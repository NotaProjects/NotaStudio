<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, shallowRef } from 'vue'
import { voiceLevel, instruments, matchPreset } from '@notakit/audio'
import { Download, FolderOpen, HardDrive, Plus, SlidersVertical, Trash2, Volume2 } from '@lucide/vue'
import type { BankFile } from '@notakit/audio'
import { basicBank } from '../../composables/sounds'
import { useStudio } from '../../composables/workspace'

const { voices, playback } = useStudio()
const { manual, automatic, remember, defaults, beatSound, keys, setKey, choices, resources, library, refresh, assign, remove } = playback.sounds
const file = ref<HTMLInputElement>()
const folder = ref<HTMLInputElement>()
const busy = ref('')
const error = ref('')
const deleting = ref('')
const candidates = shallowRef<BankFile[]>([])
const entries = computed(() => candidates.value.filter(f => /\.sfz$/i.test(f.path)))
const solo = computed(() => [...playback.mix.values()].some(m => m.solo))
const rows = computed(() => [...voices.value.map((v, i) => ({
  instrument: v.instrument, id: v.voice, title: (i + 1) + ' · ' + (v.names.voice || v.names.staff || v.names.part || v.voiceLabel),
})), { id: 0, instrument: undefined, title: '节拍器与预备拍' }].map(({ id, title, instrument }) => {
  const choice = choices.get(id)
  const resource = resources.value.find(r => r.id === choice?.id)
  const preferred = instrument && defaults.get(instrument)
  const isDefault = preferred && preferred.id === choice?.id && preferred.preset.bank === choice.preset.bank && preferred.preset.program === choice.preset.program
  return { id, title, instrument, isDefault, name: instruments.find(item => item.id === instrument)?.name ?? instrument, mix: playback.mix.get(id), choice, resource,
    preset: resource?.presets.findIndex(p => p.bank === choice?.preset.bank && p.program === choice?.preset.program) }
}))
function selectBank(id: number, value: string) {
  const resource = resources.value.find(r => r.id === value)
  const drum = id === 0 && resource?.presets.find(p => p.bank === 128 && p.program === 0)
  const instrument = voices.value.find(v => v.voice === id)?.instrument
  const preset = instrument && resource ? matchPreset(instrument, resource.presets) : undefined
  assign(id, resource, drum || preset, value === 'clap' ? 'clap' : 'woodblock')
}
function value(e: Event) { return (e.target as HTMLInputElement).value }
async function run(text: string, action: () => Promise<void>) {
  if (busy.value) return
  error.value = ''
  busy.value = text
  try { await action() }
  catch (e) { error.value = e instanceof Error ? e.message : String(e) }
  finally { busy.value = '' }
}
onMounted(() => run('正在读取音源…', refresh))
const installed = computed(() => resources.value.some(r => r.entry === basicBank))
const transfer = shallowRef<AbortController>()
onScopeDispose(() => transfer.value?.abort())
// EdgeOne 单文件上限为 25 MiB，按顺序拼回原始的 MS Basic.sf3。
const basicParts = [
  ['./sounds/ms-basic-1.bin', 'sha256-qCB1tpKaw85E1bLZ7tSojVug8p4hHZSl8l0RgoqeOeY='],
  ['./sounds/ms-basic-2.bin', 'sha256-wg0EIVi9lzB/nxGTbX9BKvClsOiBX2ynz0cRYiUbI08='],
  ['./sounds/ms-basic-3.bin', 'sha256-069ApX1D5zqwY5sOsMHW+zza6KN/7MJ/zauyOIIsbsM='],
] as const
function installBasic() {
  return run('正在下载 MS Basic…', async () => {
    const controller = new AbortController()
    transfer.value = controller
    let data: Blob
    try {
      const chunks = await Promise.all(basicParts.map(async ([url, integrity]) => {
        const response = await fetch(url, { cache: 'no-store', signal: controller.signal, integrity })
        if (!response.ok) throw Error()
        return response.blob()
      }))
      data = new Blob(chunks)
    } catch {
      if (controller.signal.aborted) return
      controller.abort()
      throw Error('MS Basic 下载失败，请检查网络后重试。仍可使用内置音色。')
    } finally {
      transfer.value = undefined
    }
    busy.value = '正在检查并保存 MS Basic…'
    await library.add(basicBank, [{ path: basicBank, data }])
    await refresh()
  })
}
function add(entry: string, files: BankFile[]) {
  return run('正在检查并保存音源…', async () => {
    await library.add(entry, files)
    candidates.value = []
    await refresh()
  })
}
function pick(event: Event, directory = false) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [], data => ({ path: data.webkitRelativePath || data.name, data }))
  input.value = ''
  candidates.value = []
  if (!files.length) return
  if (!directory) return add(files[0].path, files)
  candidates.value = files.filter(f => /\.(sfz|wav|aiff?|flac|ogg|inc)$/i.test(f.path))
  if (entries.value.length === 1) return add(entries.value[0].path, candidates.value)
  if (!entries.value.length) error.value = '目录中没有 SFZ 文件'
}
function listen(voice: number) {
  return run('正在准备试听…', async () => {
    if (!voice) return playback.player.auditionMetronome()
    const note = playback.player.timeline.notes.find(n => n.voice === voice)
    await playback.player.audition(voice, note ?? { pitch: 60, percussion: false, note: null })
  })
}
</script>

<template>
  <section class="sounds">
    <h3><SlidersVertical />声部</h3>
    <div v-for="row in rows" :key="row.id" class="track">
      <div class="bar">
        <strong>{{ row.title }}</strong>
        <button v-if="row.id" :aria-pressed="!!row.mix?.solo" @click="playback.setVoice(row.id,'solo')">独奏</button>
        <button v-if="row.id" :aria-pressed="!!row.mix?.mute" @click="playback.setVoice(row.id,'mute')">静音</button>
        <input v-if="!row.id" type="range" min="0" max="1" step="0.05" aria-label="节拍音量" v-model.number="playback.metronomeVolume.value" />
        <input v-else type="range" min="0" max="1" step="0.05" :aria-label="row.title + ' 音量'" :value="row.mix?.volume ?? 1"
          @input="playback.setVoiceVolume(row.id, Number(value($event)))" />
        <small>{{ Math.round((row.id ? row.mix?.volume ?? 1 : playback.metronomeVolume.value) * 100) }}%</small>
        <button :disabled="!!busy || (row.id > 0 && !voiceLevel(row.mix, solo))" :aria-label="row.title + ' 试听'" :title="row.id ? '试听声部首音' : '试听强拍和弱拍'" @click="listen(row.id)"><Volume2 /></button>
      </div>
      <div v-if="row.instrument" class="bar">
        <small>{{ row.name }} · {{ manual.has(row.id) ? '手动' : row.choice ? '自动匹配' : '使用内置音色' }}</small>
        <button v-if="manual.has(row.id)" @click="automatic(row.id)">恢复自动</button>
        <button v-if="row.choice && !row.isDefault" @click="remember(row.instrument, row.choice); automatic(row.id)">设为本机默认</button>
        <button v-if="defaults.has(row.instrument)" @click="remember(row.instrument)">清除默认</button>
      </div>
      <div class="selects">
        <select :aria-label="row.title + ' 音源'" :value="row.choice?.id ?? (row.id ? '' : beatSound)" :disabled="!!busy"
          @change="selectBank(row.id, value($event))">
          <option v-if="row.id" value="">内置 · 钢琴与拍手</option>
          <template v-else>
            <option value="woodblock">内置 · 高低木鱼</option>
            <option value="clap">内置 · 拍手</option>
          </template>
          <option v-if="row.choice && !row.resource" :value="row.choice.id">音源缺失，请重新选择</option>
          <option v-for="r in resources" :key="r.id" :value="r.id">{{ r.entry }}</option>
        </select>
        <select v-if="row.resource" :aria-label="row.title + ' 预设'" :value="row.preset" :disabled="!!busy"
          @change="assign(row.id, row.resource, row.resource.presets[Number(value($event))])">
          <option v-for="(p, i) in row.resource.presets" :key="i" :value="i">{{ p.name }} · {{ p.bank }}/{{ p.program }}</option>
        </select>
      </div>
      <div v-if="!row.id && row.resource" class="bar keys">
        MIDI 键
        <label>强拍 <input type="number" min="0" max="127" :value="keys.strong" @change="setKey('strong', Number(value($event)))" /></label>
        <label>弱拍 <input type="number" min="0" max="127" :value="keys.weak" @change="setKey('weak', Number(value($event)))" /></label>
      </div>
    </div>
    <div class="bar head">
      <h3><HardDrive />本机音源</h3>
      <button title="导入 SF2、SF3 或 DLS 文件" :disabled="!!busy" @click="file?.click()"><Plus />导入音源</button>
      <button title="选择含有 SFZ 文件和采样的目录" :disabled="!!busy" @click="folder?.click()"><FolderOpen />导入 SFZ 目录</button>
    </div>
    <div v-if="!installed" class="bar resource optional">
      <span>MS Basic<small>通用 MIDI 音源 · 309 个预设 · 49 MiB</small></span>
      <button v-if="transfer" @click="transfer.abort()">取消下载</button>
      <button v-else :disabled="!!busy" aria-label="下载 MS Basic" @click="installBasic"><Download />下载</button>
    </div>
    <input ref="file" hidden type="file" accept=".sf2,.sf3,.dls" @change="pick($event)" />
    <input ref="folder" hidden type="file" webkitdirectory multiple @change="pick($event,true)" />
    <div v-if="entries.length > 1" class="bar">
      <select aria-label="SFZ 入口" :disabled="!!busy" @change="add(value($event), candidates)">
        <option value="" disabled selected>选择 SFZ 入口</option>
        <option v-for="f in entries" :key="f.path">{{ f.path }}</option>
      </select>
      <button @click="candidates = []">取消</button>
    </div>
    <p v-if="busy" role="status">{{ busy }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-for="r in resources" :key="r.id" class="bar resource">
      <span>{{ r.entry }}<small>{{ r.presets.length }} 个预设 · {{ (r.size / 1048576).toFixed(2) }} MiB</small></span>
      <template v-if="deleting === r.id">
        <button :disabled="!!busy" @click="deleting = ''">取消</button>
        <button class="danger" :disabled="!!busy" @click="run('正在移除…', () => remove(r.id))">删除并恢复内置</button>
      </template>
      <button v-else :disabled="!!busy" :aria-label="'删除 ' + r.entry" @click="deleting = r.id"><Trash2 /></button>
    </div>
  </section>
</template>

<style scoped>
.sounds { overflow-y: auto; overscroll-behavior: contain; padding: 16px 18px }
.sounds h3 { justify-content: flex-start; gap: 8px; margin: 0 auto 0 0; padding: 0; height: auto;
  font-size: 15px; background: none; border: 0 }
.sounds h3 svg { width: 17px; height: 17px; color: var(--accent); stroke-width: 1.8 }
p { margin: 8px 0 0 }
.bar, .selects { display: flex; align-items: center; gap: 6px }
.track { border-bottom: 1px solid var(--border); padding: 12px 0 }
.resource { padding-top: 12px }
.resource small { margin-top: 3px }
strong, .resource span { flex: 1; min-width: 0; overflow-wrap: anywhere }
.bar input { width: 22%; accent-color: var(--accent); padding: 0 }
.bar small { min-width: 38px; display: block; font-variant-numeric: tabular-nums }
select { flex: 1; width: 0; text-overflow: ellipsis }
.selects { margin-top: 6px }
p, small { color: var(--muted); font-size: 12px }
.keys { margin-top: 8px; gap: 12px; color: var(--muted) }
.keys input { width: 66px; padding-left: 6px }
.head { margin-top: 15px; flex-wrap: wrap }
.head button { color: var(--accent); font-size: 13px; padding: 0 4px }
.head button:enabled:hover { background: var(--control) }
.optional button { background: var(--control); color: var(--accent) }
.optional button:enabled:hover { background: var(--active) }
.danger, [role=alert] { color: #ffb9b0 }
@media(max-width: 500px) {
  .bar { flex-wrap: wrap }
  .sounds { padding: 14px }
  .head { gap: 3px }
  .bar strong { flex-basis: 100% }
  .track .bar button { padding: 0 5px }
  .bar input { flex: 1 }
  .selects { flex-direction: column }
  select { width: 100%; flex: auto }
}
</style>

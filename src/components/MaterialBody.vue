<template>
  <div v-if="blocks && blocks.length" class="space-y-3 text-[14px] leading-6 text-ink">
    <template v-for="(b, i) in blocks" :key="i">
      <dl v-if="b.t === 'email'" class="grid grid-cols-[auto_1fr] gap-x-3 rounded-control border border-line px-3 py-2">
        <template v-for="[label, value] in emailRows(b)" :key="label">
          <dt class="text-muted">{{ label }}</dt>
          <dd>{{ value }}</dd>
        </template>
      </dl>
      <p v-else-if="b.t === 'meta'" class="text-[12px] text-muted">{{ b.text }}</p>
      <p v-else-if="b.t === 'quote'" class="rounded-control bg-accentTint px-3 py-2 font-medium text-accentInk">{{ b.text }}</p>
      <h4 v-else-if="b.t === 'h'" class="pt-1 font-semibold">□ {{ b.text }}</h4>
      <p v-else-if="b.t === 'p'" class="whitespace-pre-wrap">{{ b.text }}</p>
      <component :is="b.style === 'num' ? 'ol' : 'ul'" v-else-if="b.t === 'list'" class="space-y-1 pl-5" :class="b.style === 'num' ? 'list-decimal' : 'list-disc'">
        <li v-for="(item, k) in b.items || []" :key="k">{{ item }}</li>
      </component>
      <figure v-else-if="b.t === 'table' || b.t === 'chart'" class="overflow-x-auto">
        <table class="w-full border-collapse text-[13px]">
          <caption v-if="table(b).caption" class="mb-1 text-left text-[12px] text-muted">{{ table(b).caption }}</caption>
          <thead v-if="table(b).head.length">
            <tr><th v-for="(h, k) in table(b).head" :key="k" class="border border-line px-2 py-1 text-left font-medium">{{ h }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(row, r) in table(b).rows" :key="r"><td v-for="(cell, k) in row" :key="k" class="border border-line px-2 py-1">{{ cell }}</td></tr>
          </tbody>
        </table>
      </figure>
    </template>
  </div>
  <div v-else class="whitespace-pre-wrap text-[14px] leading-6 text-ink">{{ body }}</div>
</template>

<script setup>
defineProps({
  body: { type: String, default: '' },
  blocks: { type: Array, default: null }
});

const emailRows = (b) => [['보낸사람', b.from], ['보낸날짜', b.date], ['받는사람', b.to], ['제목', b.subject]].filter(([, v]) => v);

// 그래프는 값을 정확히 읽어야 하므로 표로 보여 준다
const table = (b) => (b.t === 'table'
  ? { caption: b.caption || '', head: b.head || [], rows: b.rows || [] }
  : {
      caption: b.title ? `[그래프] ${b.title}` : '[그래프]',
      head: ['', ...(b.cats || [])],
      rows: (b.series || []).map((s) => [s.name || '', ...(s.values || [])])
    });
</script>

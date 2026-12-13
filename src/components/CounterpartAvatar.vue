<template>
  <div class="relative h-full w-full select-none overflow-hidden bg-stagePanel">
    <!-- 사무실 배경: 인물에 초점이 맞도록 흐리게 둔다 -->
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" class="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="av-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f99a8" /><stop offset="1" stop-color="#5d6675" /></linearGradient>
        <linearGradient id="av-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0ee" /><stop offset="1" stop-color="#f1ead9" /></linearGradient>
        <filter id="av-blur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect width="1600" height="900" fill="url(#av-wall)" />
      <g filter="url(#av-blur)">
        <rect x="500" y="70" width="420" height="520" fill="url(#av-sky)" />
        <g fill="#93a6ba"><rect x="520" y="380" width="70" height="210" /><rect x="600" y="300" width="84" height="290" /><rect x="700" y="420" width="60" height="170" /><rect x="772" y="340" width="76" height="250" /><rect x="856" y="400" width="52" height="190" /></g>
        <g fill="#3f4756"><rect x="488" y="58" width="444" height="16" /><rect x="488" y="584" width="444" height="20" /><rect x="488" y="58" width="16" height="546" /><rect x="916" y="58" width="16" height="546" /><rect x="703" y="70" width="10" height="520" /></g>
        <rect x="1060" y="90" width="420" height="700" fill="#4a3d33" />
        <g fill="#2f2721"><rect x="1074" y="104" width="392" height="200" /><rect x="1074" y="322" width="392" height="200" /><rect x="1074" y="540" width="392" height="236" /></g>
        <g fill="#7d8fa9"><rect x="1096" y="150" width="30" height="154" /><rect x="1130" y="168" width="24" height="136" /><rect x="1330" y="372" width="28" height="150" /><rect x="1362" y="356" width="32" height="166" /></g>
        <g fill="#a8645a"><rect x="1158" y="138" width="34" height="166" /><rect x="1398" y="388" width="26" height="134" /></g>
        <g fill="#c9b48c"><rect x="1196" y="174" width="22" height="130" /><rect x="1100" y="372" width="34" height="150" /><rect x="1138" y="392" width="28" height="130" /></g>
        <rect x="1300" y="210" width="110" height="94" rx="6" fill="#b8bec8" />
        <path d="M250 900 L268 720 L372 720 L390 900 Z" fill="#6d5548" />
        <g fill="#4f7a5c"><ellipse cx="320" cy="640" rx="52" ry="118" /><ellipse cx="262" cy="678" rx="46" ry="92" transform="rotate(-32 262 678)" /><ellipse cx="382" cy="672" rx="46" ry="98" transform="rotate(30 382 672)" /></g>
      </g>
      <rect width="1600" height="900" fill="#0f1a2e" opacity="0.18" />
    </svg>

    <!-- 인물: 영상통화처럼 화면 아래에 붙인다. 넓은 화면에서는 내 화면을 피해 살짝 왼쪽에 둔다 -->
    <svg viewBox="0 0 400 460" class="absolute bottom-0 left-1/2 h-[84%] w-auto -translate-x-1/2 lg:left-[46.5%]" role="img" :aria-label="`${name || '상대역'} 아바타`">
      <defs>
        <linearGradient id="av-jacket" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33415f" /><stop offset="1" stop-color="#1a2338" /></linearGradient>
        <linearGradient id="av-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3cdaa" /><stop offset="1" stop-color="#dca47e" /></linearGradient>
      </defs>

      <g class="breathe">
        <path d="M8 462 C14 372 60 340 130 318 L168 300 L232 300 L270 318 C340 340 386 372 392 462 Z" fill="url(#av-jacket)" />
        <path d="M162 300 L200 420 L238 300 Z" fill="#eef1f6" />
        <path d="M193 340 L207 340 L217 416 L200 444 L183 416 Z" fill="#7c2f3d" />
        <path d="M187 322 L213 322 L207 342 L193 342 Z" fill="#94394a" />
        <path d="M164 288 L200 324 L180 344 L154 306 Z M236 288 L200 324 L220 344 L246 306 Z" fill="#fff" />
        <path d="M156 304 L200 428 L188 462 L128 372 L150 362 L126 340 Z M244 304 L200 428 L212 462 L272 372 L250 362 L274 340 Z" fill="#26314b" />
        <path d="M284 380 h34" stroke="#121a2b" stroke-width="3" />
      </g>

      <g class="head">
        <path d="M170 244 L230 244 L232 298 C222 326 178 326 168 298 Z" fill="#d49e78" />
        <ellipse cx="130" cy="178" rx="12" ry="22" fill="#e2ae88" />
        <ellipse cx="270" cy="178" rx="12" ry="22" fill="#d9a17b" />
        <path d="M130 148 C130 90 162 66 200 66 C238 66 270 90 270 148 L267 196 C262 238 232 278 200 280 C168 278 138 238 133 196 Z" fill="url(#av-skin)" />
        <path d="M127 174 C112 92 146 46 206 46 C262 46 288 88 273 174 C268 152 266 126 256 110 C232 122 186 118 164 94 C156 110 142 118 136 130 C131 142 130 158 127 174 Z" fill="#221d1e" />
        <path d="M172 62 C196 90 224 100 256 100" stroke="#4a4144" stroke-width="4" fill="none" stroke-linecap="round" />

        <path d="M149 151 Q168 141 187 148 M213 148 Q232 141 251 151" stroke="#2a2223" stroke-width="6" fill="none" stroke-linecap="round" />
        <g class="eye-blink">
          <path d="M155 170 Q170 159 185 170 Q170 179 155 170 Z M215 170 Q230 159 245 170 Q230 179 215 170 Z" fill="#fff" />
          <g fill="#33241f"><circle cx="170" cy="169.5" r="5.6" /><circle cx="230" cy="169.5" r="5.6" /></g>
          <g fill="#fff"><circle cx="172" cy="167.5" r="1.6" /><circle cx="232" cy="167.5" r="1.6" /></g>
          <path d="M154 169 Q170 157 186 169 M214 169 Q230 157 246 169" stroke="#3a2b28" stroke-width="2.4" fill="none" stroke-linecap="round" />
        </g>
        <g fill="#fff" fill-opacity="0.08" stroke="#2b3140" stroke-width="2.6">
          <rect x="147" y="155" width="46" height="31" rx="11" />
          <rect x="207" y="155" width="46" height="31" rx="11" />
          <path d="M193 165 Q200 160 207 165 M147 165 L133 169 M253 165 L267 169" fill="none" />
        </g>
        <path d="M199 176 C198 196 193 206 189 214 Q200 222 212 214" stroke="#bd855f" stroke-width="2.6" fill="none" stroke-linecap="round" />

        <g v-if="speaking" data-testid="mouth-talking">
          <path class="viseme v1" d="M181 240 Q200 245 219 240" stroke="#9d5248" stroke-width="4" fill="none" stroke-linecap="round" />
          <g class="viseme v2"><ellipse cx="200" cy="242" rx="17" ry="6" fill="#6e2226" /><path d="M186 239 Q200 236 214 239 L212 242 Q200 240 188 242 Z" fill="#f6f1ea" /></g>
          <g class="viseme v3"><ellipse cx="200" cy="244" rx="16" ry="11" fill="#6e2226" /><path d="M187 238 Q200 234 213 238 L210 243 Q200 240 190 243 Z" fill="#f6f1ea" /><ellipse cx="200" cy="250" rx="9" ry="4" fill="#d96f70" /></g>
          <ellipse class="viseme v4" cx="200" cy="243" rx="9" ry="8" fill="#6e2226" />
        </g>
        <g v-else>
          <path d="M180 239 Q200 249 220 239" stroke="#9d5248" stroke-width="4" fill="none" stroke-linecap="round" />
          <path d="M190 252 Q200 256 210 252" stroke="#cf9372" stroke-width="2.5" fill="none" stroke-linecap="round" />
        </g>
      </g>
    </svg>

    <div class="absolute bottom-3 left-1/2 lg:left-[46.5%] -translate-x-1/2 whitespace-nowrap max-sm:group-[.chat-open]:hidden rounded-control bg-black/60 px-3 py-1.5 text-white">
      <p class="text-[14px] font-medium leading-tight">{{ name || '상대역' }}</p>
      <p v-if="position" class="text-[12px] leading-tight text-white/80">{{ position }}</p>
    </div>

    <div v-if="thinking" class="absolute max-sm:group-[.chat-open]:hidden left-1/2 lg:left-[46.5%] top-14 -translate-x-1/2 flex items-center gap-1.5 rounded-chip bg-black/60 px-3 py-1 text-[12px] text-white">
      <span class="dot"></span><span class="dot"></span><span class="dot"></span>
      <span class="ml-1">생각 중</span>
    </div>
    <div v-else-if="speaking" class="absolute max-sm:group-[.chat-open]:hidden left-1/2 lg:left-[46.5%] top-14 -translate-x-1/2 flex items-center gap-1.5 rounded-chip bg-black/60 px-3 py-1 text-[12px] text-white">
      <span class="h-1.5 w-1.5 rounded-full bg-stageOk"></span>말하는 중
    </div>
  </div>
</template>

<script setup>
defineProps({
  name: { type: String, default: '' },
  position: { type: String, default: '' },
  speaking: { type: Boolean, default: false },
  thinking: { type: Boolean, default: false }
})
</script>

<style scoped>
.eye-blink { transform-origin: 200px 170px; animation: blink 4.5s infinite; }
@keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.08); } }
.head { transform-origin: 200px 300px; animation: idle 7s ease-in-out infinite; }
@keyframes idle { 0%, 100% { transform: rotate(0deg); } 35% { transform: rotate(0.9deg); } 70% { transform: rotate(-0.7deg); } }
.breathe { transform-origin: 200px 460px; animation: breathe 4s ease-in-out infinite; }
@keyframes breathe { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(1.012); } }
/* 입 모양 네 가지를 번갈아 보여 말하는 것처럼 보이게 한다 */
.viseme { opacity: 0; animation: viseme 0.64s steps(1) infinite; }
.v2 { animation-delay: -0.48s; }
.v3 { animation-delay: -0.32s; }
.v4 { animation-delay: -0.16s; }
@keyframes viseme { 0% { opacity: 1; } 25%, 100% { opacity: 0; } }
.dot { width: 6px; height: 6px; border-radius: 9999px; background: #fff; animation: bounce 1s infinite; }
.dot:nth-child(2) { animation-delay: 0.15s; }
.dot:nth-child(3) { animation-delay: 0.3s; }
@keyframes bounce { 0%, 80%, 100% { opacity: 0.3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
@media (prefers-reduced-motion: reduce) { .head, .breathe, .eye-blink { animation: none; } }
</style>

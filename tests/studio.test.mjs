import { test } from 'node:test'
import assert from 'node:assert/strict'
import PptxGenJS from 'pptxgenjs'
import JSZip from 'jszip'
import { parseComps, compsToText } from '../src/studio/comps.js'
import { blocksToText } from '../src/studio/blocks.js'
import { runChecks } from '../src/studio/checks.js'
import { buildDeck } from '../src/studio/deck.js'
import { deckData, patternContext } from '../src/studio/context.js'
import { guideSections } from '../src/studio/guide.js'
import { fillTemplate } from '../src/studio/template.js'
import { blankProfile, blankTask } from '../src/studio/models.js'
import { applySpec, applyBlocks, bodyInput, preExportReview, solutionTaskCandidates, specInput } from '../src/studio/workflow.js'

const profile = () => ({ ...blankProfile(), name: '가상시', competencies: parseComps('정책기획 | 방향을 세운다\n  - 문제 진단: 원인을 본다') })

function sampleTask(p) {
  const task = blankTask(p.id)
  task.request.topic = '골목상권'
  applySpec(task, {
    title: '골목상권 과제',
    situation: { org: '가상시', role: '과장', constraints: ['예산'] },
    problems: [{ id: 'A', title: '안건', deadline: '오늘' }],
    materials: [{ id: '1', name: '자료 1', type: '신문기사', links: ['정책기획/문제 진단'] }],
  })
  applyBlocks(task.materials[0], [{ t: 'h', text: '현황' }, { t: 'table', head: ['연도', '수'], rows: [['2029', '10']] }])
  return task
}

test('역량 사전 글 ↔ 구조가 왕복된다', () => {
  const comps = parseComps('정책기획 | 정의\n  - 문제 진단: 원인을 본다 / 대안을 낸다')
  assert.equal(comps[0].sub[0].indicators.length, 2)
  assert.deepEqual(parseComps(compsToText(comps)), comps)
})

test('블록을 글로 바꾼다', () => {
  assert.equal(blocksToText([{ t: 'h', text: '현황' }, { t: 'list', style: 'num', items: ['가'] }]), '□ 현황\n\n1. 가')
})

test('검증은 실명과 연결 안 된 하위요소를 잡는다', () => {
  const p = profile()
  const task = sampleTask(p)
  task.materials[0].links = []
  task.materials[0].body += ' 조선일보'
  const titles = runChecks(task, p).filter((f) => f.level === 'crit').map((f) => f.title)
  assert.ok(titles.includes('역량 커버리지 미달'))
  assert.ok(titles.includes('실재 기관명 잔존'))
})

test('생성 입력에는 문자열만 담기고 지시문이 없다', () => {
  const p = profile()
  const task = sampleTask(p)
  const samples = [{ id: 's', profileId: p.id, method: '서류함', text: '원문', style: { materialCount: 1, materialList: [{ title: '자료', hasTable: true }] } }]
  assert.match(specInput(samples, task, p).leadRules, /자료 수를 1건/)
  assert.match(bodyInput(samples, task, p, task.materials[0]).leadMaterial, /표 블록/)
  assert.match(patternContext(samples, p.id, '서류함'), /샘플 1/)
})

test('해결과제는 명세, 답안지 묶음, 안건 순으로 찾는다', () => {
  assert.equal(solutionTaskCandidates({ solution_tasks: [{ title: '가' }] })[0].title, '가')
  assert.deepEqual(solutionTaskCandidates({ answer_sections: ['[해결과제 1] 대응: 작성', '[해결과제 1] 일정'] }).map((t) => t.title), ['대응'])
  assert.deepEqual(solutionTaskCandidates({ problems: [{ id: 'A', title: '안건' }, { id: 'B', title: '곁', distractor: true }] }), [{ title: '안건', problemIds: ['A'] }])
})

test('교정은 블록 구조가 달라진 응답을 버린다', async () => {
  const p = profile()
  const task = sampleTask(p)
  task.spec.reviewed = true
  const before = task.materials[0].body
  const fixes = await preExportReview(task, async () => ({ blocks: [{ t: 'p', text: '다른 것' }], fixes: ['x'] }))
  assert.deepEqual(fixes, [])
  assert.equal(task.materials[0].body, before)
})

test('pptx 초안과 샘플 틀 내보내기가 동작한다', async () => {
  const p = profile()
  const task = sampleTask(p)
  const deck = buildDeck(PptxGenJS, deckData([], task, p))
  const bytes = await deck.write({ outputType: 'nodebuffer' })
  assert.ok(bytes.length > 10000)

  const sent = []
  const { file, report } = await fillTemplate(bytes, task, p, {
    outType: 'nodebuffer',
    rewrite: async (data) => {
      sent.push(data)
      return { texts: JSON.parse(data.units).map((u) => `${u.text}!`) }
    },
  })
  assert.ok(report.changed > 0 && report.failed.length === 0)
  assert.ok(sent[0].digest.includes('골목상권'))
  assert.ok((await JSZip.loadAsync(file)).file('ppt/slides/slide1.xml'))
})

test('FT 가이드 구역을 만든다', () => {
  const sections = guideSections({ request: {}, title: 't' }, null, { materials: [{ id: '1', name: 'n' }], feedbackMode: 'three' })
  assert.equal(sections.length, 6)
})

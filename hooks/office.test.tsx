import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'agent-office',
  component: 'Pane',
  requestId: 'agent-office',
  props: {
    title: 'Claude Office',
    isFocused: false,
    bodyColumns: 100,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

test('도구 호출이 그 방에서 일하는 것으로 보이고, 이미 떠 있는 사무실을 같이 씀', async ($, on) => {
  on('clock.now', () => ({ value: 1_000 }))
  on('clock.every', () => ({ value: undefined }))
  mock.env(on, {}) // 내 컴퓨터 세션
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  // 다른 세션이 띄운 office.py 가 이미 응답함 → 새로 띄우지 않음
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: '{}' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Read', file_path: '/repo/src/app.ts' })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /3D 사무실 열려 있음/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /자료실/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Read · app\.ts/ })).toBeDefined()
    await ui.unmount()
  }
})

test('클라우드 세션은 office.py 를 띄우지 않고 상태를 중계로 올림', async ($, on) => {
  const clock = mock.clock(on)
  mock.env(on, {
    CLAUDE_CODE_REMOTE: 'true',
    CLAUDE_CODE_REMOTE_SESSION_ID: 'cse_test',
    OFFICE_RELAY: 'https://example-rtdb.firebasedatabase.app/KEY_abcdefghijklmnopqrstuvwxyz/',
  })
  const sent: { url: string; method?: string; body?: string }[] = []
  on('http.fetch', (_, e) => {
    sent.push({ url: e.url, method: e.init?.method, body: typeof e.init?.body === 'string' ? e.init.body : undefined })
    return { value: { status: 200, ok: true, headers: {}, text: '{}' } }
  })
  let spawned = 0
  on('process.spawn', async function* () { spawned += 1; return { value: { code: 0, signal: null } } })
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/work/citiesCraftlines/.claude/worktrees/agent-x', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'npm test', description: '테스트 실행' })
  await clock.advance(1_500)

  expect(spawned).toBe(0)
  const put = sent.filter(s => s.method === 'PUT').at(-1)
  expect(put?.url).toBe('https://example-rtdb.firebasedatabase.app/KEY_abcdefghijklmnopqrstuvwxyz/sessions/cse_test.json')
  const body = JSON.parse(put?.body ?? '{}')
  expect(body.project).toBe('citiesCraftlines')
  expect(body.workers[0].room).toBe('server')
  expect(body.workers[0].detail).toBe('Bash · 테스트 실행')

  // 클라우드에선 내 컴퓨터 브라우저를 못 여니, /office 와 패널이 웹 사무실 링크(중계 주소는 # 뒤)를 줌
  const link = 'https://menonng.github.io/claudeOffice/#relay=' + encodeURIComponent('https://example-rtdb.firebasedatabase.app/KEY_abcdefghijklmnopqrstuvwxyz')
  const res = await $.command.run({ command: 'office', args: '' })
  expect(res.text).toContain(link)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /클라우드 → 3D 사무실 보내는 중/ })).toBeDefined()
  expect(await ui.find({ type: 'Link', href: link })).toBeDefined()
  await ui.unmount()
})

test('일을 맡기면 지시로, 서브에이전트가 끝나면 보고로 보임', async ($, on) => {
  on('clock.now', () => ({ value: 1_000 }))
  on('clock.every', () => ({ value: undefined }))
  on('clock.after', () => ({ value: undefined }))
  mock.env(on, {})
  on('command.register', () => ({ value: { command: 'office' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: '{}' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('turn.start', () => ({ turnId: 't1' }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/srv/biomes', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Agent', description: '해안선 엔진', prompt: '해안선 엔진을 구현해 주세요', subagent_type: 'general-purpose' })
  await $.turn.start({ agentId: 'a1', turnId: 't1', text: '해안선 엔진을 구현해 주세요' })
  await $.turn.complete({ agentId: 'a1', turnId: 't1', durationMs: 0, reason: 'answer', answer: '해안선 엔진 완성', isAborted: false })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /📋 지시 · 해안선 엔진/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /📨 보고 · 해안선 엔진 완성/ })).toBeDefined()
  await ui.unmount()
})

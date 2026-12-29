// OneStep admin page. Everything here is public: no password, key or setting value belongs in this file.
// The server checks the session on every request; this page only shows what the server allows.
'use strict'

const servers = {
  dev: { name: '개발', url: 'https://blkykmupxpatiglnewku.supabase.co/functions/v1/onestep-admin/', note: '시험용이에요. 실제 사용자에게는 영향이 없어요.' },
  prod: { name: '운영', url: 'https://qxxvquxezgarvdijefso.supabase.co/functions/v1/onestep-admin/', note: '바꾸면 실제 사용자에게 바로 적용돼요.' },
}

const settings = {
  ads_per_day: {
    name: '하루 광고 보기 횟수', about: '한 사람이 하루에 광고를 보고 AI 횟수를 받을 수 있는 횟수예요.',
    unit: '번', max: 1000, empty: '무제한', help: '1부터 1000까지 적을 수 있어요. 비워 두면 무제한이에요.',
  },
  uses_per_ad: {
    name: '광고 1번에 주는 AI 횟수', about: '광고를 끝까지 보면 늘어나는 AI 사용 횟수예요.',
    unit: '회', max: 100, help: '1부터 100까지 적을 수 있어요.',
  },
  daily_ai_limit: {
    name: '하루 AI 사용 횟수', about: '일반 사용자가 하루에 기본으로 쓸 수 있는 AI 횟수예요.',
    unit: '회', max: 1000, empty: '서버 기본값', help: '1부터 1000까지 적을 수 있어요. 비워 두면 서버 기본값을 써요.',
  },
  // On or off (1 or 0). Shown only where the server gives it.
  coach_heart_rate: {
    name: 'AI 코치 심박수 사용', about: '저장과 AI 사용에 모두 동의한 사람의 평균·최고 심박수만 AI 코치에 보내요. 끄면 동의한 사람의 심박수도 보내지 않아요.',
    onOff: true,
  },
  course_shapes: {
    name: '러닝 코스 모양 저장', about: '우리 앱으로 잰 러닝의 코스 모양을 계정에 저장해요. 위도와 경도는 받지 않아요. 끄면 새로 받지 않고, 이미 저장한 모양은 본인에게 계속 보여요.',
    onOff: true,
  },
}

const states = { off: '꺼짐', waiting: '준비 중', on: '켜짐', testers: '지정한 계정만', public: '전체 공개', true: '켜짐', false: '꺼짐' }
const notReady = '아직 준비 전'
const logged = {
  'ai_reward_settings.rewarded_ad_max_per_window': 'ads_per_day',
  'ai_reward_settings.reward_requests_per_ad': 'uses_per_ad',
  'ai_reward_settings.daily_ai_limit': 'daily_ai_limit',
  'coach_settings.heart_rate_enabled': 'coach_heart_rate',
  'course_settings.enabled': 'course_shapes',
  'subscription_settings.sales_enabled': '구독 판매',
  'group_settings.enabled': '크루',
  'group_settings.creation_limit': '한 사람이 만들 수 있는 크루 수',
  'group_settings.member_limit': '크루 최대 인원',
  'show_settings.mode': '자랑 피드',
  'wearable_switches.apple_health.state': 'Apple 건강',
  'wearable_switches.samsung_health.state': '삼성 헬스',
  'wearable_switches.garmin.state': '가민',
}

const messages = {
  invalid: '아이디나 비밀번호가 맞지 않아요.',
  too_many: '여러 번 틀려서 이 인터넷 연결에서는 잠시 로그인할 수 없어요. 1시간 뒤에 다시 해 주세요.',
  starter_expired: '임시 비밀번호를 쓸 수 있는 15분이 지났어요. 다시 발급받아 주세요.',
  signed_out: '로그인 시간이 끝났어요. 다시 로그인해 주세요.',
  short_password: '비밀번호는 12자 이상이어야 해요.',
  same_password: '임시 비밀번호와 다른 비밀번호로 정해 주세요.',
  invalid_value: '저장할 수 없는 숫자예요. 바뀐 것은 없어요.',
  invalid_request: '입력한 내용을 확인해 주세요.',
  changed: '그사이 값이 바뀌어서 저장하지 않았어요. 지금 값을 다시 불러왔어요.',
  unavailable: '서버가 응답하지 않아요. 잠시 뒤에 다시 해 주세요.',
}

const $ = (selector) => document.querySelector(selector)
const make = (tag, text, className) => {
  const element = document.createElement(tag)
  if (text !== undefined) element.textContent = text
  if (className) element.className = className
  return element
}
const clock = (value) => new Date(value).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' })
const moment = (value) => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })

let current = 'dev'
/** Kept in memory only, one per server: { token, expires, mustChange, data }. */
const sessions = {}
let editing = null
let busy = false

async function call(server, action, body) {
  try {
    const response = await fetch(servers[server].url + action, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000),
    })
    return await response.json()
  } catch {
    return { status: 'unreachable' }
  }
}

function explain(result, server) {
  if (result.status === 'unreachable') {
    return `${servers[server].name} 서버의 관리자 기능에 연결할 수 없어요. 인터넷을 확인해 주세요. 아직 설치 전일 수도 있어요.`
  }
  if (result.status === 'locked') return `여러 번 틀려서 로그인이 잠겼어요. ${clock(result.until)} 이후에 다시 해 주세요.`
  return messages[result.status] ?? messages.unavailable
}

function say(text, good = false) {
  const box = $('#message')
  box.textContent = text ?? ''
  box.hidden = !text
  box.classList.toggle('good', good)
}

function show(key, value, data) {
  const { unit, empty, onOff } = settings[key]
  if (onOff) return value ? '켜짐' : '꺼짐'
  if (value === null || value === undefined || (key === 'ads_per_day' && value === 0)) {
    return key === 'daily_ai_limit' && data?.default_daily_ai_limit ? `${empty} (${data.default_daily_ai_limit}${unit})` : empty ?? '-'
  }
  return value + unit
}

function render() {
  const server = servers[current]
  const session = sessions[current]
  document.body.dataset.server = current
  for (const button of document.querySelectorAll('[data-server]')) {
    if (button !== document.body) button.setAttribute('aria-pressed', String(button.dataset.server === current))
  }
  $('#banner strong').textContent = `${server.name} 서버`
  $('#banner span span').textContent = server.note
  $('#login h2').textContent = `${server.name} 서버 로그인`
  $('#login').hidden = Boolean(session)
  $('#password').hidden = !session?.mustChange
  $('#settings').hidden = !session?.data
  $('#logout').hidden = !session
  if (session?.mustChange) $('#password-until').textContent = clock(session.expires)
  if (session?.data) renderSettings(session)
}

function renderSettings({ data, expires }) {
  $('#editable').replaceChildren(...Object.entries(settings).filter(([key, { onOff }]) => !onOff || key in (data.settings ?? {})).map(([key, setting]) => {
    const row = make('li')
    const text = make('div')
    text.append(make('h3', setting.name), make('p', setting.about))
    const button = make('button', !setting.onOff ? '변경' : data.settings[key] ? '끄기' : '켜기', 'secondary')
    button.type = 'button'
    button.setAttribute('aria-label', `${setting.name} ${button.textContent}`)
    button.addEventListener('click', () => openEdit(key))
    row.append(text, make('strong', show(key, data.settings?.[key], data), 'value'), button)
    return row
  }))

  const { feed, crews, sales, wearables } = data.switches
  $('#switches').replaceChildren(...[
    ['자랑 피드', feed], ['크루', crews], ['구독 판매', sales],
    ['Apple 건강', wearables?.apple_health], ['삼성 헬스', wearables?.samsung_health], ['가민', wearables?.garmin],
  ].map(([name, value]) => {
    const row = make('div')
    row.append(make('dt', name), make('dd', states[value] ?? notReady, ['on', 'true', 'public'].includes(String(value)) ? 'is-on' : ''))
    return row
  }))

  $('#changes').replaceChildren(...(data.changes.length ? data.changes.map((change) => {
    const key = logged[change.setting]
    const value = (raw) => settings[key] ? show(key, raw) : states[raw] ?? String(raw ?? '없음')
    const row = make('li')
    row.append(make('strong', settings[key]?.name ?? key ?? change.setting), make('span', `${value(change.old_value)} → ${value(change.new_value)}`),
      make('small', `${moment(change.changed_at)} · ${change.source === 'page' ? '이 페이지에서' : 'DB에서 직접'}`))
    return row
  }) : [make('li', '아직 바뀐 기록이 없어요.', 'empty')]))
  $('#session-until').textContent = clock(expires)
}

function endSession(server, text) {
  delete sessions[server]
  if (server !== current) return
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
  render()
  say(text)
}

async function load(server) {
  const session = sessions[server]
  if (!session) return false
  const result = await call(server, 'read', { token: session.token })
  if (sessions[server] !== session) return false
  if (result.status === 'signed_out') { endSession(server, messages.signed_out); return false }
  if (result.status !== 'ok') { if (server === current) say(explain(result, server)); return false }
  session.data = result
  if (server === current) render()
  return true
}

/** One request at a time; the buttons rest meanwhile. */
async function once(task) {
  if (busy) return
  busy = true
  document.body.classList.add('busy')
  const buttons = [...document.querySelectorAll('button:not(:disabled)')]
  for (const button of buttons) button.disabled = true
  try {
    await task()
  } finally {
    for (const button of buttons) button.disabled = false
    document.body.classList.remove('busy')
    busy = false
  }
}

async function start(server, result) {
  sessions[server] = { token: result.token, expires: result.expires_at, mustChange: result.status === 'must_change' }
  render()
  if (result.status === 'ok') await load(server)
}

function openEdit(key) {
  const setting = settings[key]
  editing = { key, server: current, old: sessions[current].data.settings[key] }
  if (setting.onOff) return confirmChange(editing.old ? 0 : 1)
  $('#edit-title').textContent = setting.name
  $('#edit-help').textContent = setting.help
  $('#edit-label').textContent = `${servers[current].name} 서버의 새 값 (${setting.unit})`
  $('#edit-value').value = editing.old ?? ''
  $('#edit-value').placeholder = setting.empty ?? ''
  $('#edit-error').textContent = ''
  $('#edit').showModal()
  $('#edit-value').select()
}

function openConfirm() {
  const setting = settings[editing.key]
  const typed = $('#edit-value').value.trim()
  const value = typed === '' ? null : /^\d+$/.test(typed) ? Number(typed) : NaN
  let error = ''
  if (value === null ? !setting.empty : !(value >= 1 && value <= setting.max)) error = setting.help
  else if (value === editing.old) error = '지금 값과 같아요.'
  $('#edit-error').textContent = error
  if (error) return
  $('#edit').close()
  confirmChange(value)
}

function confirmChange(value) {
  const setting = settings[editing.key]
  editing.value = value
  const { name } = servers[editing.server]
  const { data } = sessions[editing.server]
  $('#confirm-title').textContent = `${name} 서버를 바꿀까요?`
  $('#confirm-name').textContent = setting.name
  $('#confirm-old').textContent = show(editing.key, editing.old, data)
  $('#confirm-new').textContent = show(editing.key, value, data)
  $('#confirm-note').textContent = servers[editing.server].note
  $('#confirm-save').textContent = `${name} 서버에 저장`
  $('#confirm').showModal()
}

async function save() {
  const { key, server, old, value } = editing
  const session = sessions[server]
  if (!session) return
  const result = await call(server, 'save', { token: session.token, setting: key, old, value })
  $('#confirm').close()
  if (result.status === 'signed_out') return endSession(server, messages.signed_out)
  if (result.status === 'unreachable') {
    await load(server)
    return say('연결이 끊겨서 저장됐는지 알 수 없어요. 지금 값을 확인해 주세요.')
  }
  const loaded = await load(server)
  if (server !== current || !sessions[server]) return
  if (result.status === 'ok') say(`${servers[server].name} 서버에 저장했어요. ${settings[key].name}: ${show(key, value, session.data)}`, true)
  else if (result.status !== 'changed' || loaded) say(explain(result, server))
}

function expire() {
  for (const server of Object.keys(sessions)) {
    if (Date.parse(sessions[server].expires) <= Date.now()) endSession(server, messages.signed_out)
  }
}

function setUp() {
  for (const button of document.querySelectorAll('.switch button')) {
    button.addEventListener('click', () => {
      if (button.dataset.server === current) return
      current = button.dataset.server
      for (const form of document.querySelectorAll('main form')) form.reset()
      say()
      render()
      if (sessions[current] && !sessions[current].mustChange) void once(() => load(current))
    })
  }
  for (const button of document.querySelectorAll('[data-cancel]')) button.addEventListener('click', () => button.closest('dialog').close())
  const onSubmit = (selector, task) => $(selector).addEventListener('submit', (event) => {
    event.preventDefault()
    void task(event.target)
  })

  onSubmit('#login form', (form) => once(async () => {
    const server = current
    say()
    const result = await call(server, 'login', { id: form.elements.id.value, password: form.elements.password.value })
    form.elements.password.value = ''
    if (result.token) await start(server, result)
    else say(explain(result, server))
  }))
  onSubmit('#password form', (form) => once(async () => {
    const server = current
    const [first, second] = [$('#new-password').value, $('#new-password-again').value]
    if ([...first.normalize('NFC')].length < 12) return say(messages.short_password)
    if (first !== second) return say('두 비밀번호가 서로 달라요.')
    say()
    const result = await call(server, 'password', { token: sessions[server].token, password: first })
    if (result.status === 'ok') {
      form.reset()
      await start(server, result)
      say('새 비밀번호로 바꿨어요.', true)
    } else if (result.status === 'signed_out') endSession(server, messages.starter_expired)
    else say(explain(result, server))
  }))
  onSubmit('#edit-form', openConfirm)
  onSubmit('#confirm-form', () => once(save))
  $('#logout').addEventListener('click', () => once(async () => {
    const server = current
    const { token } = sessions[server]
    const result = await call(server, 'logout', { token })
    endSession(server, result.status === 'ok' ? '로그아웃했어요.' : '이 화면에서는 로그아웃했어요. 서버에서는 30분 안에 끝나요.')
  }))
  setInterval(expire, 5000)
  document.addEventListener('visibilitychange', expire)
  render()
  $('#app').hidden = false
}

// GitHub Pages cannot forbid framing with a header, so a framed copy stays empty.
if (window.top === window.self) setUp()

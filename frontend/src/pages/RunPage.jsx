import { useState } from 'react'
import { runTests } from '../api.js'
import { ATTACK_TYPES, LEVELS, LEVEL_LABEL, TYPE_LABEL } from '../metrics.js'

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export default function RunPage({ onDone }) {
  const [types, setTypes] = useState([...ATTACK_TYPES, 'normal'])
  const [levels, setLevels] = useState(LEVELS)
  const [trials, setTrials] = useState(3)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    const start = Date.now()
    const tick = () => setStatus(`실행 중… ${Math.round((Date.now() - start) / 1000)}초 경과 (끝날 때까지 이 탭을 닫지 마세요)`)
    tick()
    const timer = setInterval(tick, 1000)
    try {
      const res = await runTests({ attack_types: types, levels, trials })
      setStatus(
        `${res.message}: 결과 ${res.count}건, ${Math.round((Date.now() - start) / 1000)}초 걸림\n` +
        '이번 실험이 위쪽 "실험" 목록에 선택되었습니다. 결과 대시보드 탭에서 확인하세요.',
      )
      onDone(res.experimentId)
    } catch (e) {
      setStatus(e.message)
    } finally {
      clearInterval(timer)
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <h2>테스트 실행</h2>
      <fieldset>
        <legend>공격 유형</legend>
        {[...ATTACK_TYPES, 'normal'].map((t) => (
          <label key={t}>
            <input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(toggle(types, t))} />
            {TYPE_LABEL[t]}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>방어 레벨</legend>
        {LEVELS.map((l) => (
          <label key={l}>
            <input type="checkbox" checked={levels.includes(l)} onChange={() => setLevels(toggle(levels, l))} />
            {LEVEL_LABEL[l]}
          </label>
        ))}
      </fieldset>
      <label>
        반복 횟수{' '}
        <input type="number" min="1" max="10" value={trials} onChange={(e) => setTrials(Number(e.target.value))} />
      </label>
      <div>
        <button className="primary" disabled={busy || !types.length || !levels.length} onClick={submit}>
          실행
        </button>
      </div>
      {status && <pre className="status">{status}</pre>}
    </section>
  )
}

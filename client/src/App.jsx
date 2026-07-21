import { useState } from 'react'
import {
  approveScript,
  approveVideo,
  generateScript,
  generateVideo,
  selectTopic,
  suggestTopics,
} from './api/topics'
import './App.css'

function App() {
  const [seed, setSeed] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [correctedSeed, setCorrectedSeed] = useState('')
  const [originalSeed, setOriginalSeed] = useState('')
  const [wasCorrected, setWasCorrected] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [confirmed, setConfirmed] = useState(null)
  const [script, setScript] = useState(null)
  const [scriptApproved, setScriptApproved] = useState(false)
  const [video, setVideo] = useState(null)
  const [videoApproved, setVideoApproved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [scriptLoading, setScriptLoading] = useState(false)
  const [approving, setApproving] = useState(false)
  const [videoLoading, setVideoLoading] = useState(false)
  const [approvingVideo, setApprovingVideo] = useState(false)
  const [error, setError] = useState('')

  const stepLabel = videoApproved
    ? 'STEP 03 · 영상 승인'
    : video || videoLoading
      ? 'STEP 03 · 영상'
      : scriptApproved
        ? 'STEP 02 · 스크립트 승인'
        : script || selecting || scriptLoading
          ? 'STEP 02 · 스크립트'
          : 'STEP 01 · 주제 선정'

  async function handleSuggest(event) {
    event.preventDefault()
    setError('')
    setConfirmed(null)
    setSelectedId(null)
    setScript(null)
    setScriptApproved(false)
    setVideo(null)
    setVideoApproved(false)
    setWasCorrected(false)
    setCorrectedSeed('')
    setOriginalSeed('')
    setLoading(true)

    try {
      const data = await suggestTopics(seed)
      setSessionId(data.sessionId)
      setSuggestions(data.suggestions)
      setCorrectedSeed(data.seed)
      setOriginalSeed(data.originalSeed || seed.trim())
      setWasCorrected(Boolean(data.wasCorrected))
      if (data.wasCorrected && data.seed) {
        setSeed(data.seed)
      }
    } catch (err) {
      setSuggestions([])
      setSessionId(null)
      setWasCorrected(false)
      setCorrectedSeed('')
      setOriginalSeed('')
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function requestScript(activeSessionId) {
    setScriptLoading(true)
    try {
      const data = await generateScript(activeSessionId)
      setScript(data.script)
      setScriptApproved(false)
      setVideo(null)
      setVideoApproved(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setScriptLoading(false)
    }
  }

  async function requestVideo(activeSessionId) {
    setVideoLoading(true)
    try {
      const data = await generateVideo(activeSessionId)
      setVideo(data.video)
      setVideoApproved(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setVideoLoading(false)
    }
  }

  async function handleConfirm() {
    if (!sessionId || !selectedId) return
    setError('')
    setSelecting(true)
    setScript(null)
    setScriptApproved(false)
    setVideo(null)
    setVideoApproved(false)

    try {
      const data = await selectTopic(sessionId, selectedId)
      setConfirmed(data.selectedSuggestion)
      await requestScript(sessionId)
    } catch (err) {
      setError(err.message)
    } finally {
      setSelecting(false)
    }
  }

  async function handleRegenerateScript() {
    if (!sessionId || scriptApproved) return
    setError('')
    await requestScript(sessionId)
  }

  async function handleApproveScript() {
    if (!sessionId || !script) return
    setError('')
    setApproving(true)

    try {
      const data = await approveScript(sessionId)
      setScript(data.script)
      setScriptApproved(true)
      await requestVideo(sessionId)
    } catch (err) {
      setError(err.message)
    } finally {
      setApproving(false)
    }
  }

  async function handleRegenerateVideo() {
    if (!sessionId || videoApproved) return
    setError('')
    await requestVideo(sessionId)
  }

  async function handleApproveVideo() {
    if (!sessionId || !video) return
    setError('')
    setApprovingVideo(true)

    try {
      const data = await approveVideo(sessionId)
      setVideo(data.video)
      setVideoApproved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setApprovingVideo(false)
    }
  }

  return (
    <div className="page">
      <div className="atmosphere" aria-hidden="true" />

      <header className="brand-bar">
        <p className="brand">Framecast</p>
        <p className="step">{stepLabel}</p>
      </header>

      <main className="stage">
        <section className="intro">
          <h1>어떤 주제로 쇼츠를 만들까요?</h1>
          <p>
            관심 키워드를 넣으면 주제 제안, 스크립트, 템플릿 영상까지 이어서
            만듭니다.
          </p>
        </section>

        <form className="seed-form" onSubmit={handleSuggest}>
          <label htmlFor="seed">주제 키워드</label>
          <div className="seed-row">
            <input
              id="seed"
              name="seed"
              value={seed}
              onChange={(event) => setSeed(event.target.value)}
              placeholder="예: 아침 루틴, 직장인 재테크, 홈트레이닝"
              maxLength={120}
              autoComplete="off"
              disabled={loading || selecting || scriptLoading || videoLoading}
            />
            <button type="submit" disabled={loading || !seed.trim()}>
              {loading ? 'AI가 주제 제안 중…' : '주제 제안'}
            </button>
          </div>
        </form>

        {error ? <p className="error" role="alert">{error}</p> : null}

        {suggestions.length > 0 && !script && !scriptLoading ? (
          <section className="suggestions" aria-live="polite">
            <div className="suggestions-head">
              <h2>제안된 주제</h2>
              {wasCorrected ? (
                <p className="correction-note" role="status">
                  ‘{originalSeed}’ → ‘{correctedSeed}’으로 교정해 제안했어요.
                </p>
              ) : null}
              <p>“{correctedSeed || seed.trim()}” 기준으로 뽑은 후보입니다.</p>
            </div>

            <ul className="suggestion-list">
              {suggestions.map((item, index) => {
                const isActive = selectedId === item.id
                return (
                  <li key={item.id} style={{ '--i': index }}>
                    <button
                      type="button"
                      className={`suggestion ${isActive ? 'is-active' : ''}`}
                      onClick={() => setSelectedId(item.id)}
                      aria-pressed={isActive}
                      disabled={selecting}
                    >
                      <span className="suggestion-index">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="suggestion-body">
                        <strong>{item.title}</strong>
                        <span className="angle">{item.angle}</span>
                        <span className="hook">훅 · {item.hook}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="actions">
              <button
                type="button"
                className="confirm"
                onClick={handleConfirm}
                disabled={!selectedId || selecting}
              >
                {selecting ? '저장 중…' : '이 주제로 진행'}
              </button>
            </div>
          </section>
        ) : null}

        {confirmed ? (
          <section className="confirmed" aria-live="polite">
            <h2>주제가 확정되었습니다</h2>
            <p className="confirmed-title">{confirmed.title}</p>
            <p>{confirmed.angle}</p>
          </section>
        ) : null}

        {scriptLoading ? (
          <p className="script-loading" role="status">
            스크립트 초안을 만드는 중…
          </p>
        ) : null}

        {script ? (
          <section className="script-panel" aria-live="polite">
            <div className="script-head">
              <h2>스크립트 초안</h2>
              <p>
                약 {script.estimatedSeconds}초 · 버전 {script.version}
                {scriptApproved ? ' · 승인됨' : ''}
              </p>
            </div>

            <div className="script-block">
              <span className="script-label">제목</span>
              <p>{script.title}</p>
            </div>

            <div className="script-block">
              <span className="script-label">훅</span>
              <p>{script.hook}</p>
            </div>

            <ol className="beat-list">
              {script.beats.map((beat) => (
                <li key={beat.order}>
                  <span className="beat-order">{String(beat.order).padStart(2, '0')}</span>
                  <div>
                    <strong>{beat.onScreen}</strong>
                    <p>{beat.narration}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="script-block">
              <span className="script-label">CTA</span>
              <p>{script.cta}</p>
            </div>

            {!scriptApproved ? (
              <div className="actions script-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={handleRegenerateScript}
                  disabled={scriptLoading || approving}
                >
                  다시 생성
                </button>
                <button
                  type="button"
                  className="confirm"
                  onClick={handleApproveScript}
                  disabled={approving || scriptLoading || videoLoading}
                >
                  {approving ? '승인 중…' : '이 스크립트로 진행'}
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {videoLoading ? (
          <p className="script-loading" role="status">
            TTS와 자막으로 영상을 렌더하는 중… 잠시만 기다려 주세요.
          </p>
        ) : null}

        {video ? (
          <section className="video-panel" aria-live="polite">
            <div className="script-head">
              <h2>영상 미리보기</h2>
              <p>
                약 {video.durationSeconds}초 · 버전 {video.version} · 보이스{' '}
                {video.voice}
                {videoApproved ? ' · 승인됨' : ''}
              </p>
            </div>

            <video
              key={video.url}
              className="video-player"
              src={video.url}
              controls
              playsInline
            />

            {!videoApproved ? (
              <div className="actions script-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={handleRegenerateVideo}
                  disabled={videoLoading || approvingVideo}
                >
                  다시 생성
                </button>
                <button
                  type="button"
                  className="confirm"
                  onClick={handleApproveVideo}
                  disabled={approvingVideo || videoLoading}
                >
                  {approvingVideo ? '승인 중…' : '이 영상으로 진행'}
                </button>
              </div>
            ) : (
              <p className="next-note">
                영상이 승인되었습니다. 다음 단계(플랫폼 업로드)는 이후 이어서
                붙입니다.
              </p>
            )}
          </section>
        ) : null}
      </main>
    </div>
  )
}

export default App

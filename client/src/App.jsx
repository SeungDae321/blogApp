import { useEffect, useState } from 'react'
import {
  approveScript,
  approveVideo,
  generateScript,
  generateVideo,
  searchAssets,
  selectAsset,
  selectTopic,
  suggestTopics,
  updateScript,
  uploadAsset,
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
  const [scriptDraft, setScriptDraft] = useState(null)
  const [scriptApproved, setScriptApproved] = useState(false)
  const [asset, setAsset] = useState(null)
  const [assetQuery, setAssetQuery] = useState('')
  const [assetResults, setAssetResults] = useState([])
  const [selectedAssetId, setSelectedAssetId] = useState(null)
  const [video, setVideo] = useState(null)
  const [videoApproved, setVideoApproved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [scriptLoading, setScriptLoading] = useState(false)
  const [savingScript, setSavingScript] = useState(false)
  const [approving, setApproving] = useState(false)
  const [assetSearching, setAssetSearching] = useState(false)
  const [assetUploading, setAssetUploading] = useState(false)
  const [videoLoading, setVideoLoading] = useState(false)
  const [approvingVideo, setApprovingVideo] = useState(false)
  const [error, setError] = useState('')

  const inAssetStep = scriptApproved && !video && !videoLoading
  const stepLabel = videoApproved
    ? 'STEP 03 · 영상 승인'
    : video || videoLoading
      ? 'STEP 03 · 영상'
      : inAssetStep
        ? 'STEP 02.5 · 에셋'
        : script || selecting || scriptLoading
          ? 'STEP 02 · 스크립트'
          : 'STEP 01 · 주제 선정'

  useEffect(() => {
    if (script && !scriptApproved) {
      setScriptDraft({
        title: script.title,
        hook: script.hook,
        cta: script.cta,
        beats: script.beats.map((beat) => ({ ...beat })),
      })
    }
  }, [script, scriptApproved])

  async function handleSuggest(event) {
    event.preventDefault()
    setError('')
    setConfirmed(null)
    setSelectedId(null)
    setScript(null)
    setScriptDraft(null)
    setScriptApproved(false)
    setAsset(null)
    setAssetResults([])
    setSelectedAssetId(null)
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
      setAssetQuery(data.seed || seed.trim())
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
      setAsset(null)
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
    setScriptDraft(null)
    setScriptApproved(false)
    setAsset(null)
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

  async function handleSaveScript() {
    if (!sessionId || !scriptDraft || scriptApproved) return
    setError('')
    setSavingScript(true)
    try {
      const data = await updateScript(sessionId, scriptDraft)
      setScript(data.script)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingScript(false)
    }
  }

  async function handleApproveScript() {
    if (!sessionId || !script) return
    setError('')
    setApproving(true)

    try {
      if (scriptDraft) {
        const saved = await updateScript(sessionId, scriptDraft)
        setScript(saved.script)
      }
      const data = await approveScript(sessionId)
      setScript(data.script)
      setScriptApproved(true)
      setAssetQuery((prev) => prev || seed || correctedSeed)
      await handleAssetSearch(sessionId, assetQuery || seed || correctedSeed)
    } catch (err) {
      setError(err.message)
    } finally {
      setApproving(false)
    }
  }

  async function handleAssetSearch(activeSessionId = sessionId, query = assetQuery) {
    if (!activeSessionId) return
    setAssetSearching(true)
    setError('')
    try {
      const data = await searchAssets(activeSessionId, query)
      setAssetResults(data.results || [])
      setAssetQuery(data.query || query)
    } catch (err) {
      setAssetResults([])
      setError(err.message)
    } finally {
      setAssetSearching(false)
    }
  }

  async function handleSelectPexelsAsset(item) {
    if (!sessionId) return
    setError('')
    try {
      const data = await selectAsset(sessionId, {
        source: 'pexels',
        externalId: item.id,
        fileUrl: item.fileUrl,
        previewUrl: item.previewUrl,
        mediaType: item.mediaType,
        query: assetQuery,
      })
      setAsset(data.asset)
      setSelectedAssetId(item.id)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleUploadAsset(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !sessionId) return
    setAssetUploading(true)
    setError('')
    try {
      const data = await uploadAsset(sessionId, file)
      setAsset(data.asset)
      setSelectedAssetId(`upload:${data.asset.fileName}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setAssetUploading(false)
    }
  }

  async function handleRenderFromAsset() {
    if (!sessionId || !asset) return
    setError('')
    await requestVideo(sessionId)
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

  function updateBeat(index, field, value) {
    setScriptDraft((prev) => {
      if (!prev) return prev
      const beats = prev.beats.map((beat, i) =>
        i === index ? { ...beat, [field]: value } : beat
      )
      return { ...prev, beats }
    })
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
          <h1>팁형 숏폼을 반자동으로 만듭니다</h1>
          <p>
            AI가 전부 그리는 영상이 아니라, 대본을 다듬고 배경(B-roll)을 고른 뒤
            TTS+자막 템플릿으로 합성합니다. 품질은 좋은 배경과 훅 문구에서
            나옵니다.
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

        {script && scriptDraft ? (
          <section className="script-panel" aria-live="polite">
            <div className="script-head">
              <h2>스크립트 {scriptApproved ? '확정' : '편집'}</h2>
              <p>
                버전 {script.version}
                {scriptApproved ? ' · 승인됨' : ' · 원하는 문장으로 수정하세요'}
              </p>
            </div>

            <label className="field">
              <span className="script-label">제목</span>
              <input
                value={scriptDraft.title}
                disabled={scriptApproved}
                onChange={(e) =>
                  setScriptDraft((prev) => ({ ...prev, title: e.target.value }))
                }
              />
            </label>

            <label className="field">
              <span className="script-label">훅</span>
              <textarea
                rows={2}
                value={scriptDraft.hook}
                disabled={scriptApproved}
                onChange={(e) =>
                  setScriptDraft((prev) => ({ ...prev, hook: e.target.value }))
                }
              />
            </label>

            <ol className="beat-edit-list">
              {scriptDraft.beats.map((beat, index) => (
                <li key={beat.order || index}>
                  <span className="beat-order">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="beat-fields">
                    <label>
                      <span>화면 문구</span>
                      <input
                        value={beat.onScreen}
                        disabled={scriptApproved}
                        onChange={(e) =>
                          updateBeat(index, 'onScreen', e.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>나레이션</span>
                      <textarea
                        rows={2}
                        value={beat.narration}
                        disabled={scriptApproved}
                        onChange={(e) =>
                          updateBeat(index, 'narration', e.target.value)
                        }
                      />
                    </label>
                  </div>
                </li>
              ))}
            </ol>

            <label className="field">
              <span className="script-label">CTA</span>
              <textarea
                rows={2}
                value={scriptDraft.cta}
                disabled={scriptApproved}
                onChange={(e) =>
                  setScriptDraft((prev) => ({ ...prev, cta: e.target.value }))
                }
              />
            </label>

            {!scriptApproved ? (
              <div className="actions script-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={handleRegenerateScript}
                  disabled={scriptLoading || approving || savingScript}
                >
                  다시 생성
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={handleSaveScript}
                  disabled={savingScript || approving}
                >
                  {savingScript ? '저장 중…' : '수정 저장'}
                </button>
                <button
                  type="button"
                  className="confirm"
                  onClick={handleApproveScript}
                  disabled={approving || scriptLoading || savingScript}
                >
                  {approving ? '승인 중…' : '스크립트 승인 후 배경 고르기'}
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {inAssetStep ? (
          <section className="asset-panel" aria-live="polite">
            <div className="script-head">
              <h2>배경 에셋 선택</h2>
              <p>
                Pexels에서 검색하거나, 원하는 동영상/이미지를 직접 업로드하세요.
              </p>
            </div>

            <form
              className="asset-search"
              onSubmit={(event) => {
                event.preventDefault()
                handleAssetSearch()
              }}
            >
              <input
                value={assetQuery}
                onChange={(e) => setAssetQuery(e.target.value)}
                placeholder="예: home workout, morning routine"
              />
              <button type="submit" disabled={assetSearching}>
                {assetSearching ? '검색 중…' : '검색'}
              </button>
              <label className="upload-btn">
                {assetUploading ? '업로드 중…' : '내 파일 업로드'}
                <input
                  type="file"
                  accept="video/*,image/*"
                  hidden
                  onChange={handleUploadAsset}
                  disabled={assetUploading}
                />
              </label>
            </form>

            {assetResults.length > 0 ? (
              <ul className="asset-grid">
                {assetResults.map((item) => {
                  const active = selectedAssetId === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`asset-card ${active ? 'is-active' : ''}`}
                        onClick={() => handleSelectPexelsAsset(item)}
                      >
                        <img src={item.previewUrl} alt="" />
                        <span>{item.photographer || 'Pexels'}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="muted-note">
                검색 결과가 없어도 업로드로 바로 진행할 수 있습니다.
              </p>
            )}

            {asset ? (
              <div className="selected-asset">
                <p>
                  선택됨 · {asset.source} · {asset.mediaType}
                </p>
                {asset.previewUrl ? (
                  asset.source === 'upload' && asset.mediaType === 'video' ? (
                    <video
                      src={asset.fileUrl || asset.previewUrl}
                      muted
                      playsInline
                      controls
                    />
                  ) : (
                    <img src={asset.previewUrl} alt="선택된 배경" />
                  )
                ) : null}
                <button
                  type="button"
                  className="confirm"
                  onClick={handleRenderFromAsset}
                  disabled={videoLoading}
                >
                  이 배경으로 영상 만들기
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {videoLoading ? (
          <p className="script-loading" role="status">
            B-roll 위에 TTS와 자막을 합성하는 중… 잠시만 기다려 주세요.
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

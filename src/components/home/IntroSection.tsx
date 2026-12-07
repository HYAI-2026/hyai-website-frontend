import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import AppLink from '../common/AppLink'
import { fetchVideoUrl } from '../../data/home'
import styles from '../../assets/styles/IntroSection.module.css'

export default function IntroSection() {
  const contentRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const [secret, setSecret] = useState(false)
  const [opening, setOpening] = useState(false)
  const [doorError, setDoorError] = useState('')
  const openingRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const content = contentRef.current
    if (!content) return
    // Observe the container as Elements may replace the entire heading node.
    const checkTitle = () => setSecret(content.querySelector('h2')?.textContent?.trim() === 'Secret')
    const observer = new MutationObserver(checkTitle)
    observer.observe(content, { childList: true, characterData: true, subtree: true })
    checkTitle()
    return () => observer.disconnect()
  }, [])

  const openDoor = async () => {
    if (openingRef.current || contentRef.current?.querySelector('h2')?.textContent?.trim() !== 'Secret') return
    openingRef.current = true
    setOpening(true); setDoorError('')
    try {
      await api('/api/secret/unlock', { method: 'POST', body: JSON.stringify({ key: 'Secret' }) })
      navigate('/secret')
    } catch (error) {
      setDoorError(error instanceof Error ? error.message : '문을 열지 못했습니다. 다시 시도해 주세요.')
    } finally {
      openingRef.current = false
      setOpening(false)
    }
  }

  useEffect(() => {
    if (!videoUrl || !videoRef.current) return
    const video = videoRef.current
    video.muted = true
    video.volume = 0
    void video.play().catch(() => {
      // Autoplay may still be blocked in some browsers; user can use controls.
    })
  }, [videoUrl, secret])

  const handlePlay = () => {
    if (loading || videoUrl) return

    setLoading(true)
    fetchVideoUrl('nypc')
      .then((url) => {
        if (!url) {
          console.error('nypc video url is empty')
          return
        }
        setVideoUrl(url)
      })
      .catch((err) => {
        console.error('Failed to load nypc video', err)
      })
      .finally(() => {
        setLoading(false)
      })
  }

  return (
    <section id="about" className={styles.section} data-secret-state={secret ? 'unlocked' : 'locked'}>
      <div ref={contentRef} className="container">
        <span className={styles.eyebrow}>Artificial Intelligence Association</span>
        <h2 className={styles.title}>HYAI</h2>
        <p className={styles.desc} aria-live="polite">
          {secret ? '신비의 공간으로 환영합니다.' : <>
          에리카 학생 누구라면 학과 상관없이 참여할수 있는 학회입니다. 
          자율을 학회 방향성으로 잡고있고, 원하는 만큼 학회에서 가져가게 하려고 합니다. 
          인공지능 시대에 필요한 인재가 될수 있도록 다같이 성장하겠습니다. 
          밑에 영상은 2025년 HYAI에서 팀을 이뤄 Nexon에서 운영한 NYPC 대회 참여 영상입니다. 
          </>}
        </p>

        {secret ? <div className={styles.secretDoor}>
          <span className={styles.secretStatus}>unlocked</span>
          <button type="button" className={styles.doorButton} onClick={openDoor} disabled={opening}>
            {opening ? '문을 여는 중…' : '비밀의 문'} <span aria-hidden="true">↗</span>
          </button>
          {doorError && <p role="alert">{doorError}</p>}
        </div> : <div className={styles.visual}>
          {videoUrl ? (
            <video
              ref={videoRef}
              className={styles.video}
              src={videoUrl}
              autoPlay
              loop
              muted
              playsInline
            />
          ) : (
            <button
              type="button"
              className={styles.playButton}
              onClick={handlePlay}
              disabled={loading}
              aria-label={loading ? '영상 불러오는 중' : 'NYPC 영상 재생'}
            >
              {loading ? (
                <span className={styles.playLabel}>불러오는 중…</span>
              ) : (
                <>
                  <PlayIcon />
                  <span className={styles.playLabel}>영상 재생</span>
                </>
              )}
            </button>
          )}
          <AppLink href="/introduction" className={styles.cta}>
            <span className={styles.ctaIcon} aria-hidden="true">
              <PlusGrid />
            </span>
            <span className={styles.ctaLabel}>학회소개</span>
            <span className={styles.ctaArrow} aria-hidden="true">
              ↗
            </span>
          </AppLink>
        </div>}
      </div>
    </section>
  )
}

function PlayIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

function PlusGrid() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="13" height="13" stroke="#fff" strokeWidth="2" />
      <rect x="16" y="1" width="13" height="13" stroke="#fff" strokeWidth="2" />
      <rect x="1" y="16" width="13" height="13" stroke="#fff" strokeWidth="2" />
      <rect x="16" y="16" width="13" height="13" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}

import { useRef, useState, type FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Hamburger from 'hamburger-react'
import { useAuth } from '../../auth/AuthContext'
import { api, ApiError } from '../../lib/api'
import { useMemberCohorts, cohortLabel, cohortPath, defaultCohort, type MemberCohort } from '../../data/memberCohorts'
import type { PageRecord } from '../../data/editablePages'
import layoutStyles from '../../assets/styles/IntroductionLayout.module.css'
import styles from './MemberCohorts.module.css'

export default function MembersLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { canEdit, refresh: refreshAuth } = useAuth()
  const { cohorts, loading, error, refresh, remember, forget } = useMemberCohorts()
  const [adding, setAdding] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [deleting, setDeleting] = useState<MemberCohort | null>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const path = pathname.replace(/\/+$/, '')
  const selected = path === '/members' ? defaultCohort(cohorts) : path === '/members/view' ? params.get('cohort') : path.split('/').pop()

  const failed = async (e: unknown) => {
    setActionError(e instanceof Error ? e.message : '기수 변경을 처리하지 못했습니다.')
    if (e instanceof ApiError && [401, 403].includes(e.status)) await refreshAuth()
    if (e instanceof ApiError && [404, 409].includes(e.status)) { setDeleting(null); await refresh() }
  }
  const add = async (event: FormEvent) => {
    event.preventDefault()
    if (pending.current) return
    const cohort = code.trim()
    if (!/^[1-9][0-9]{0,2}(-[1-9][0-9]?)?$/.test(cohort)) { setActionError('기수를 6 또는 6-1 형식으로 입력해 주세요.'); return }
    pending.current = true; setBusy(true); setActionError(''); setMessage('')
    try {
      const item = await api<MemberCohort>('/api/member-cohorts', { method: 'POST', body: JSON.stringify({ cohort }) })
      remember(item); setAdding(false); setCode(''); setMenuOpen(false)
      setMessage(`${cohortLabel(item.cohort)}을 추가했습니다. 내용 수정에서 임원진을 등록해 주세요.`)
      navigate(cohortPath(item.cohort))
    } catch (e) { await failed(e) }
    finally { pending.current = false; setBusy(false) }
  }
  const prepareDelete = async (item: MemberCohort) => {
    if (pending.current) return
    pending.current = true; setBusy(true); setActionError(''); setMessage(''); setDeleting(null)
    try {
      // Read the current revision so edits made since opening the menu are included in the confirmation.
      const page = await api<PageRecord>(`/api/pages/${encodeURIComponent(item.id)}`)
      setDeleting({ ...item, revision: page.revision })
      setAdding(false)
    } catch (e) { await failed(e) }
    finally { pending.current = false; setBusy(false) }
  }
  const remove = async () => {
    if (!deleting || pending.current) return
    pending.current = true; setBusy(true); setActionError(''); setMessage('')
    try {
      const result = await api<{ cleanup_pending: boolean }>(`/api/member-cohorts/${encodeURIComponent(deleting.cohort)}?revision=${deleting.revision}`, { method: 'DELETE' })
      forget(deleting.cohort)
      setMessage(`${cohortLabel(deleting.cohort)}을 삭제했습니다.${result.cleanup_pending ? ' 첨부 사진 정리는 서버에서 재시도합니다.' : ''}`)
      if (selected === deleting.cohort) navigate('/members', { replace: true })
      setDeleting(null)
    } catch (e) { await failed(e) }
    finally { pending.current = false; setBusy(false) }
  }

  return <div className={layoutStyles.page}>
    <div className={layoutStyles.inner}>
      <div className={layoutStyles.pageHead}>
        <span className={layoutStyles.eyebrow}>Members</span>
        <h1 className={layoutStyles.title}>구성원</h1>
      </div>
      <div className={layoutStyles.layout}>
        <aside className={layoutStyles.sidebar}>
          <div className={layoutStyles.sidebarHead}>
            <span className={layoutStyles.sidebarTitle}>목록</span>
            <Hamburger toggled={menuOpen} toggle={setMenuOpen} size={22} color="#7C3AED" rounded />
          </div>
          <nav className={`${layoutStyles.nav} ${menuOpen ? layoutStyles.navOpen : ''}`} aria-label="구성원 하위 메뉴">
            {loading ? <p role="status">기수 목록을 불러오는 중…</p> : error ? <div role="alert"><p>{error}</p><button type="button" onClick={() => void refresh()}>목록 다시 불러오기</button></div> : <>
              {cohorts.map(item => <div key={item.id} className={styles.row}>
                <Link to={cohortPath(item.cohort)} aria-current={selected === item.cohort ? 'page' : undefined}
                  className={`${layoutStyles.navLink} ${styles.link} ${selected === item.cohort ? layoutStyles.navLinkActive : ''}`}
                  onClick={() => setMenuOpen(false)}>{cohortLabel(item.cohort)}</Link>
                {canEdit && <button type="button" className={styles.delete} disabled={busy} onClick={() => void prepareDelete(item)} aria-label={`${cohortLabel(item.cohort)} 기수 삭제`}>삭제</button>}
              </div>)}
              {!cohorts.length && <p>등록된 기수가 없습니다.</p>}
            </>}
          </nav>
          {canEdit && <div className={styles.management}>
            {!adding && <button type="button" className={styles.add} disabled={busy || loading || !!error} onClick={() => { setAdding(true); setDeleting(null); setActionError(''); setMessage('') }}>기수 추가</button>}
            {adding && <form onSubmit={add} className={styles.form}>
              <label>새 기수<input autoFocus required maxLength={6} value={code} onChange={e => setCode(e.target.value)} placeholder="예: 6 또는 6-1" disabled={busy} /></label>
              <p>숫자 또는 숫자-학기 형식으로 입력해 주세요.</p>
              <div className={styles.actions}><button type="submit" disabled={busy}>{busy ? '추가 중…' : '추가하기'}</button><button type="button" disabled={busy} onClick={() => setAdding(false)}>취소</button></div>
            </form>}
            {deleting && <div role="alertdialog" aria-label="기수 삭제 확인" className={styles.confirmation}>
              <strong>{cohortLabel(deleting.cohort)} 삭제</strong>
              <p>이 기수의 임원진 내용과 업로드한 사진도 함께 삭제됩니다. 삭제 후 복구할 수 없습니다.</p>
              <div className={styles.actions}><button type="button" className={styles.delete} disabled={busy} onClick={() => void remove()}>{busy ? '삭제 중…' : '삭제 확인'}</button><button type="button" disabled={busy} onClick={() => setDeleting(null)}>취소</button></div>
            </div>}
          </div>}
          {actionError && <p className={styles.error} role="alert">{actionError}</p>}
          {message && <p className={styles.message} role="status">{message}</p>}
        </aside>
        <div className={layoutStyles.content}><Outlet /></div>
      </div>
    </div>
  </div>
}

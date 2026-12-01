import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth, type Member } from '../../auth/AuthContext'
import { api } from '../../lib/api'
import Seo from '../common/Seo'
import styles from '../../assets/styles/Auth.module.css'
import local from './MemberManagement.module.css'

type Status = Member['status']
interface ManagedMember extends Member { isActive: boolean; version: number; pendingStatus: Status | null }
interface MemberList { items: ManagedMember[]; total: number }
interface RoleRequest { id: string; requesterName: string; toStatus: Status; createdAt: string }
const roles: Status[] = ['학회원', '임원진', '관리자']

export function RoleRequests({ onResolved }: { onResolved: (message: string) => void }) {
  const { refresh } = useAuth()
  const location = useLocation()
  const [requests, setRequests] = useState<RoleRequest[]>([])
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    api<RoleRequest[]>('/api/auth/role-requests').then(data => { if (!cancelled) { setRequests(data); setError('') } })
      .catch(e => { if (!cancelled) setError(e.message) })
    const onFocus = () => setAttempt(n => n + 1)
    window.addEventListener('focus', onFocus)
    return () => { cancelled = true; window.removeEventListener('focus', onFocus) }
  }, [attempt, location.key])
  const respond = async (request: RoleRequest, accept: boolean) => {
    if (busy) return
    setBusy(true); setError('')
    try {
      await api(`/api/auth/role-requests/${request.id}`, { method: 'POST', body: JSON.stringify({ accept }) })
      setRequests(current => current.filter(item => item.id !== request.id))
      onResolved(accept ? `상태가 ${request.toStatus}(으)로 변경되었습니다.` : '상태 변경 요청을 거절했습니다.')
      await refresh()
    } catch (e) { setError(e instanceof Error ? e.message : '요청을 처리하지 못했습니다.'); await refresh() }
    finally { setBusy(false) }
  }
  return <div>
    {error && <div role="alert"><p className={styles.error}>{error}</p><button disabled={busy} onClick={() => setAttempt(n => n + 1)}>요청 다시 확인</button></div>}
    {requests.map(request => <section key={request.id} className={local.request} aria-label="관리자 상태 변경 요청">
      <h2>상태 변경 요청</h2>
      <p>{request.requesterName} 관리자가 회원님의 상태를 <strong>{request.toStatus}</strong>(으)로 변경하려고 합니다.</p>
      <p>확인을 누르면 관리자 권한이 해제됩니다.</p>
      <div className={styles.toolbar}>
        <button className={styles.primary} disabled={busy} onClick={() => void respond(request, true)}>확인</button>
        <button className={styles.secondary} disabled={busy} onClick={() => void respond(request, false)}>거절</button>
      </div>
    </section>)}
  </div>
}

function MemberCard({ member, self, busy, change, expel }: {
  member: ManagedMember; self: boolean; busy: boolean;
  change: (member: ManagedMember, status: Status, password: string) => Promise<void>;
  expel: (member: ManagedMember) => Promise<void>
}) {
  const [status, setStatus] = useState<Status>(member.status), [password, setPassword] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault(); const supplied = password; setPassword(''); void change(member, status, supplied)
  }
  return <article className={local.member} aria-label={`${member.name || member.email} 회원`}>
    <h2>{member.name || '가입 정보 미입력'} {self && <small>(나)</small>}</h2>
    <p>{member.studentId || '학번 미입력'} · {member.department || '학과 미입력'}</p>
    <p className={local.email}>{member.email}</p>
    <span className={styles.badge}>{member.isActive ? member.status : '제명'}</span>
    {member.pendingStatus && member.isActive && <p role="status">{member.pendingStatus} 변경 요청 · 본인 확인 대기 중</p>}
    {member.isActive && !self && <>
      <form className={styles.form} onSubmit={submit}>
        <label>상태<select value={status} disabled={busy || !member.profileComplete} onChange={e => { setStatus(e.target.value as Status); setPassword('') }}>
          {roles.map(role => <option key={role}>{role}</option>)}
        </select></label>
        {status === '관리자' && member.status !== '관리자' && <label>관리자 임명 비밀번호<input type="password" required maxLength={200} autoComplete="new-password" disabled={busy} value={password} onChange={e => setPassword(e.target.value)} /></label>}
        <button className={styles.primary} disabled={busy || !member.profileComplete || status === member.status}>{member.status === '관리자' ? '상태 변경 요청' : '상태 변경'}</button>
      </form>
      {member.status === '관리자' ? <p>관리자 제명은 본인이 상태 변경을 확인한 후 가능합니다.</p>
        : <button className={styles.danger} disabled={busy} onClick={() => {
          if (window.confirm(`${member.name || member.email} 회원을 제명하시겠습니까? 기존 로그인은 해제되고 재로그인이 차단됩니다.`)) void expel(member)
        }}>제명</button>}
    </>}
  </article>
}

export default function MemberManagement() {
  const { user, loading: authLoading, canEdit, refresh } = useAuth()
  const [query, setQuery] = useState(''), [search, setSearch] = useState(''), [offset, setOffset] = useState(0)
  const [data, setData] = useState<MemberList | null>(null), [loading, setLoading] = useState(true)
  const [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!canEdit) return
    let cancelled = false; setLoading(true); setError('')
    api<MemberList>(`/api/admin/members?${new URLSearchParams({ search, offset: String(offset), limit: '50' })}`)
      .then(result => { if (!cancelled) setData(result) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [canEdit, search, offset, attempt])
  if (authLoading) return <p role="status">로그인 확인 중…</p>
  if (!user) return <Navigate to="/auth/login" replace />
  if (!canEdit) return <section className={styles.card}><h1>관리자만 이용할 수 있습니다</h1><Link to="/auth/account">내 정보로</Link></section>
  const perform = async (member: ManagedMember, action: 'status' | 'expel', payload: object) => {
    if (busy) return
    setBusy(true); setError(''); setMessage('')
    try {
      const result = await api<{ result: string }>(`/api/admin/members/${member.id}/${action}`, { method: 'POST', body: JSON.stringify({ version: member.version, ...payload }) })
      setMessage(result.result === 'pending' ? '변경 요청을 보냈습니다. 상대 관리자가 내 정보에서 확인하면 적용됩니다.' : result.result === 'expelled' ? '회원을 제명했습니다.' : '회원 상태를 변경했습니다.')
      setAttempt(n => n + 1)
    } catch (e) { setError(e instanceof Error ? e.message : '회원 정보를 변경하지 못했습니다.'); await refresh() }
    finally { setBusy(false) }
  }
  return <section className={local.page}>
    <Seo title="학회원 관리" description="관리자 전용 학회원 관리" path="/auth/members" noindex />
    <Link to="/auth/account">← 내 정보</Link><h1>학회원 관리</h1>
    <form className={local.search} onSubmit={e => { e.preventDefault(); setSearch(query.trim()); setOffset(0); setAttempt(n => n + 1) }}>
      <label>회원 검색<input value={query} maxLength={100} onChange={e => setQuery(e.target.value)} placeholder="이름, 학번, 학과, 이메일" /></label>
      <button className={styles.primary} disabled={busy}>검색</button>
      <button type="button" className={styles.secondary} disabled={busy || loading} onClick={() => setAttempt(n => n + 1)}>새로고침</button>
    </form>
    {message && <p role="status">{message}</p>}{error && <p role="alert" className={styles.error}>{error}</p>}
    {loading ? <p role="status">학회원을 불러오는 중…</p> : data && <>
      <p>총 {data.total}명</p>
      {data.items.length ? <div className={local.grid}>{data.items.map(member => <MemberCard key={`${member.id}:${member.version}:${member.pendingStatus}`} member={member} self={member.id === user.id} busy={busy}
        change={(member, status, password) => perform(member, 'status', { status, ...(status === '관리자' ? { password } : {}) })}
        expel={member => perform(member, 'expel', {})} />)}</div> : <p>검색된 회원이 없습니다.</p>}
      <div className={styles.toolbar}>
        <button className={styles.secondary} disabled={busy || offset === 0} onClick={() => setOffset(n => Math.max(0, n - 50))}>이전</button>
        <span>{Math.floor(offset / 50) + 1} / {Math.max(1, Math.ceil(data.total / 50))}</span>
        <button className={styles.secondary} disabled={busy || offset + 50 >= data.total} onClick={() => setOffset(n => n + 50)}>다음</button>
      </div>
    </>}
  </section>
}

import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { loginWithGoogle } from '../../lib/api'
import { RoleRequests } from '../../components/members/MemberManagement'
import Seo from '../../components/common/Seo'
import styles from '../../assets/styles/Auth.module.css'

export function LoginPage() {
  const { user, loading, error } = useAuth()
  if (!loading && user) return <Navigate to={user.profileComplete ? '/auth/account' : '/auth/onboarding'} replace />
  return <section className={styles.card}>
    <Seo title="로그인" description="HYAI Google 로그인" path="/auth/login" noindex />
    <span className={styles.eyebrow}>HYAI MEMBERS</span>
    <h1>학회원 로그인</h1>
    <p>Google 계정으로 로그인하세요.<br />처음 방문했다면 학번, 학과, 이름을 입력해 주세요.</p>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <button className={styles.primary} onClick={loginWithGoogle}>Google로 로그인</button>
  </section>
}

export function CallbackPage() {
  const { user, loading, error, refresh } = useAuth()
  const [params] = useSearchParams()
  const loginErrors: Record<string, string> = {
    membership_inactive: '제명된 계정입니다. 학회 관리자에게 문의해 주세요.',
    database_credentials: '회원정보 저장 서비스의 인증 설정에 문제가 있습니다. 운영진에게 문의해 주세요.',
    database_permissions: '회원정보를 저장할 권한이 설정되지 않았습니다. 운영진에게 문의해 주세요.',
    database_schema: '회원가입 서비스 준비가 완료되지 않았습니다. 운영진에게 문의해 주세요.',
    database_unavailable: '회원정보 저장 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
  }
  const loginError = params.get('error')
  if (loginError) return <section className={styles.card}>
    <h1>로그인을 완료하지 못했습니다</h1>
    <p role="alert">{loginErrors[loginError] ?? 'Google 로그인을 완료하지 못했습니다. 사이트에서 로그인을 다시 시작해 주세요.'}</p>
    <button className={styles.primary} onClick={loginWithGoogle}>다시 로그인</button>
  </section>
  if (loading) return <section className={styles.card} aria-live="polite">로그인 확인 중…</section>
  if (user) return <Navigate to={user.profileComplete ? '/' : '/auth/onboarding'} replace />
  return <section className={styles.card}>
    <h1>로그인 확인이 필요합니다</h1><p>{error || '로그인 쿠키를 확인하지 못했습니다. 다시 로그인해 주세요.'}</p>
    <button className={styles.primary} onClick={loginWithGoogle}>Google로 로그인</button>
    <button className={styles.secondary} onClick={() => void refresh()}>상태 다시 확인</button>
  </section>
}

export function OnboardingPage() {
  const { user, loading, completeProfile, logout } = useAuth()
  const [studentId, setStudentId] = useState('')
  const [department, setDepartment] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (loading) return <section className={styles.card}>로그인 확인 중…</section>
  if (!user) return <Navigate to="/auth/login" replace />
  if (user.profileComplete) return <Navigate to="/" replace />
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError('')
    try { await completeProfile({ studentId: studentId.trim(), department: department.trim(), name: name.trim() }) }
    catch (e) { setError(e instanceof Error ? e.message : '정보 저장에 실패했습니다.') }
    finally { setBusy(false) }
  }
  return <section className={styles.card}>
    <Seo title="회원정보 입력" description="최초 로그인 회원정보 입력" path="/auth/onboarding" noindex />
    <span className={styles.eyebrow}>WELCOME TO HYAI</span>
    <h1>회원정보를 입력해 주세요</h1>
    <p>최초 로그인 시 한 번만 입력합니다. 기본 상태는 학회원입니다.</p>
    <form onSubmit={submit} className={styles.form}>
      <label>학번<input required inputMode="numeric" pattern="[0-9]{8,12}" minLength={8} maxLength={12}
        value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="숫자 8~12자리" autoComplete="off" /></label>
      <label>학과<input required maxLength={100} value={department} onChange={e => setDepartment(e.target.value)} placeholder="인공지능학과" /></label>
      <label>이름<input required maxLength={50} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button className={styles.primary} disabled={busy}>{busy ? '저장 중…' : '가입 완료'}</button>
      <button type="button" className={styles.secondary} disabled={busy} onClick={async () => {
        setBusy(true); setError('')
        try { await logout() } catch (e) { setError(e instanceof Error ? e.message : '로그아웃에 실패했습니다.') }
        finally { setBusy(false) }
      }}>다른 계정으로 로그인</button>
    </form>
  </section>
}

export function AccountPage() {
  const { user, loading, logout, canEdit } = useAuth()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (loading) return <section className={styles.card}>로그인 확인 중…</section>
  if (!user) return <Navigate to="/auth/login" replace />
  if (!user.profileComplete) return <Navigate to="/auth/onboarding" replace />
  return <section className={styles.card}>
    <Seo title="내 정보" description="HYAI 회원정보" path="/auth/account" noindex />
    <h1>{user.name} 님</h1><span className={styles.badge}>{user.status}</span>
    {notice && <p role="status">{notice}</p>}
    {canEdit && <><RoleRequests onResolved={setNotice} /><div className={styles.toolbar}><Link className={styles.primary} to="/auth/members">학회원 관리</Link></div></>}
    <dl className={styles.details}><dt>학번</dt><dd>{user.studentId}</dd><dt>학과</dt><dd>{user.department}</dd><dt>이메일</dt><dd>{user.email}</dd></dl>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <button className={styles.secondary} disabled={busy} onClick={async () => {
      setBusy(true); setError('')
      try { await logout() } catch (e) { setError(e instanceof Error ? e.message : '로그아웃에 실패했습니다.') }
      finally { setBusy(false) }
    }}>{busy ? '로그아웃 중…' : '로그아웃'}</button>
    <Link to="/" className={styles.textLink}>홈으로</Link>
  </section>
}

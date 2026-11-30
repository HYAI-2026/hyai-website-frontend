import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import styles from '../../assets/styles/Header.module.css'

export default function AuthControls() {
  const { user, loading } = useAuth()
  if (loading) return <span className={styles.topLink} aria-label="로그인 확인 중">···</span>
  return user
    ? <Link className={styles.topLink} to={user.profileComplete ? '/auth/account' : '/auth/onboarding'}>
        {user.profileComplete ? `내 정보 · ${user.status}` : '회원정보 입력'}
      </Link>
    : <Link className={styles.topLink} to="/auth/login">로그인</Link>
}

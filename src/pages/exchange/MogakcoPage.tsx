import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import BoardList from '../../components/boards/BoardList'
import Seo from '../../components/common/Seo'
import { isMogakcoSemester, mogakcoSemesters, mogakcoSemesterPath, type MogakcoSemester } from '../../data/mogakcoSemesters'
import styles from '../../assets/styles/StudyContent.module.css'
import authStyles from '../../assets/styles/Auth.module.css'

export default function MogakcoPage() {
  const [params] = useSearchParams()
  // Static HTML has no query string; match it on the first hydration render.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const semester = params.get('semester')
  if (mounted && isMogakcoSemester(semester)) return <BoardList category="mogakco" semester={semester} />
  return <section className={styles.panel}>
    <Seo title="모각코" description="학기별 HYAI 모각코 활동입니다." path="/exchange/mogakco" />
    <h2 className={styles.heading}>모각코</h2>
    <nav className={authStyles.toolbar} aria-label="모각코 학기 선택">
      {(Object.keys(mogakcoSemesters) as MogakcoSemester[]).map(key =>
        <Link key={key} className={authStyles.primary} to={mogakcoSemesterPath(key)}>{mogakcoSemesters[key]}</Link>,
      )}
    </nav>
  </section>
}

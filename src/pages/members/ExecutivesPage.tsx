import { useLocation, useSearchParams, Link } from 'react-router-dom'
import { useMemberCohorts, defaultCohort, cohortPath } from '../../data/memberCohorts'
import StructuredData from '../../components/common/StructuredData'
import Seo from '../../components/common/Seo'
import EditablePage from '../../components/pages/EditablePage'
import { membersDefault, pageImage } from '../../data/editablePages'
import { getMembersStructuredData } from '../../data/members'
import styles from '../../assets/styles/MembersContent.module.css'

export default function ExecutivesPage({ cohort: fixedCohort }: { cohort?: string }) {
  const { cohorts, loading, error } = useMemberCohorts()
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const cohort = fixedCohort ?? (pathname.replace(/\/+$/, '') === '/members/view' ? params.get('cohort') : defaultCohort(cohorts))
  if (loading) return <p role="status">기수 목록을 불러오는 중…</p>
  if (error) return <p>기수 목록을 불러온 뒤 내용을 확인할 수 있습니다.</p>
  if (!cohorts.length) return <section className={styles.panel}><h2 className={styles.heading}>등록된 기수가 없습니다</h2><p>관리자는 왼쪽 목록에서 기수를 추가할 수 있습니다.</p></section>
  if (!cohort || !cohorts.some(item => item.cohort === cohort)) return <section className={styles.panel}><h2>존재하지 않거나 삭제된 기수입니다.</h2><Link to="/members">구성원 목록으로</Link></section>
  const path = cohortPath(cohort)
  return <EditablePage key={cohort} pageId={`members-${cohort}`} fallback={membersDefault(cohort)} requireRecord>{(content, controls) => {
    const executives = content.members.map(person => ({ ...person, image: pageImage(person.image) }))
    return <section className={styles.panel}>
      <Seo title={content.title} description={`HYAI ${content.title}을 소개합니다.`} path={path} />
      <StructuredData data={{ ...getMembersStructuredData(cohort, executives), name: `HYAI ${content.title}` }} />
      <h2 className={styles.heading}>{content.title}</h2>
      {controls}
      {executives.length === 0 && <p>등록된 임원진이 없습니다.</p>}
      <div className={styles.grid}>
        {executives.map(member => <article key={member.id} className={styles.card}>
          {member.image && <img className={styles.photo} src={member.image} alt={`${member.name} 프로필 사진`} loading="lazy" decoding="async" />}
          <div className={styles.info}>
            {member.role && <p className={styles.role}>{member.role}</p>}
            <h3 className={styles.name}>{member.name}</h3>
            {member.grade && <p className={styles.detail}><span className={styles.detailLabel}>학번</span> : {member.grade}</p>}
            {member.department && <p className={styles.detail}><span className={styles.detailLabel}>학과</span> : {member.department}</p>}
          </div>
        </article>)}
      </div>
    </section>
  }}</EditablePage>
}

import StructuredData from '../../components/common/StructuredData'
import Seo from '../../components/common/Seo'
import EditablePage from '../../components/pages/EditablePage'
import { membersDefault, pageImage } from '../../data/editablePages'
import { getExecutiveCohort, getMembersStructuredData, type ExecutiveCohort } from '../../data/members'
import styles from '../../assets/styles/MembersContent.module.css'

export default function ExecutivesPage({ cohort }: { cohort: ExecutiveCohort }) {
  const { path } = getExecutiveCohort(cohort)
  return <EditablePage key={cohort} pageId={`members-${cohort}`} fallback={membersDefault(cohort)}>{(content, controls) => {
    const executives = content.members.map(person => ({ ...person, image: pageImage(person.image) }))
    return <section className={styles.panel}>
      <Seo title={content.title} description={`HYAI ${content.title}을 소개합니다.`} path={path} />
      <StructuredData data={{ ...getMembersStructuredData(cohort, executives), name: `HYAI ${content.title}` }} />
      <h2 className={styles.heading}>{content.title}</h2>
      {controls}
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

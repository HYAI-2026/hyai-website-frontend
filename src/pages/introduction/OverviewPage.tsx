import EditablePage from '../../components/pages/EditablePage'
import { overviewDefault } from '../../data/editablePages'
import Seo from '../../components/common/Seo'
import styles from '../../assets/styles/IntroductionContent.module.css'

export default function OverviewPage() {
  return <EditablePage pageId="intro-overview" fallback={overviewDefault}>{(content, controls) => (
    <section className={styles.panel}>
      <Seo
        title={content.title}
        description="HYAI는 인공지능에 관심있는 사람들이 모인 한양대 에리카 인공지능학회입니다. 학회 방향성과 회비, 활동 규모를 소개합니다."
        path="/introduction"
      />
      <h2 className={styles.heading}>{content.title}</h2>
      {controls}
      <div className={styles.text}>
        {content.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      <div className={styles.stats}>
        {content.stats.map((stat, index) => (
          <div key={index} className={styles.statCard}>
            <span className={styles.statLabel}>{stat.label}</span>
            <strong className={styles.statValue}>{stat.value}</strong>
            {stat.note && <span className={styles.statNote}>{stat.note}</span>}
          </div>
        ))}
      </div>
    </section>
  )}</EditablePage>
}

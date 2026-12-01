import EditablePage from '../../components/pages/EditablePage'
import { historyDefault } from '../../data/editablePages'
import Seo from '../../components/common/Seo'
import styles from '../../assets/styles/IntroductionContent.module.css'

export default function HistoryPage() {
  return <EditablePage pageId="intro-history" fallback={historyDefault}>{(content, controls) => (
    <section className={styles.panel}>
      <Seo
        title={content.title}
        description="2022년 창설 이후 HYAI의 주요 연혁과 현황을 소개합니다."
        path="/introduction/history"
      />
      <h2 className={styles.heading}>{content.title}</h2>
      {controls}
      <div className={styles.timeline}>
        {content.items.map((item, index) => (
          <div key={index} className={styles.timelineItem}>
            <time className={styles.timelineDate}>{item.date}</time>
            <p className={styles.timelineTitle}>{item.title}</p>
          </div>
        ))}
      </div>
    </section>
  )}</EditablePage>
}

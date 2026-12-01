import EditablePage from '../../components/pages/EditablePage'
import ActivityInfoTooltip from '../../components/common/ActivityInfoTooltip'
import StructuredData from '../../components/common/StructuredData'
import Seo from '../../components/common/Seo'
import { activitiesDefault } from '../../data/editablePages'
import styles from '../../assets/styles/IntroductionContent.module.css'

export default function ActivitiesPage() {
  return <EditablePage pageId="intro-activities" fallback={activitiesDefault}>{(content, controls) => (
    <section className={styles.panel}>
      <Seo
        title={content.title}
        description="개강총회, HYAI N주특강, 자율그룹스터디, 하이고, 모각코, 초청강연, MT, 선배특강, 야식사업 및 세미나 등 HYAI의 주요 활동을 소개합니다."
        path="/introduction/activities"
      />
      <StructuredData data={{ '@context': 'https://schema.org', '@type': 'ItemList', name: content.title,
        itemListElement: content.items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, item: { '@type': 'Thing', name: item.name, description: item.description } })) }} />
      <h2 className={styles.heading}>{content.title}</h2>
      {controls}
      <ul className={styles.activityList}>
        {content.items.map((activity, index) => (
          <li key={index} className={styles.activityItem}>
            <span className={styles.activityName}>{activity.name}</span>
            <ActivityInfoTooltip label={activity.name} description={activity.description} />
          </li>
        ))}
      </ul>
    </section>
  )}</EditablePage>
}

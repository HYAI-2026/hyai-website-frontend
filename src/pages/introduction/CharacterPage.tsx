import EditablePage from '../../components/pages/EditablePage'
import { characterDefault, pageImage } from '../../data/editablePages'
import Seo from '../../components/common/Seo'
import styles from '../../assets/styles/IntroductionContent.module.css'

export default function CharacterPage() {
  return <EditablePage pageId="intro-character" fallback={characterDefault}>{(content, controls) => (
    <section className={styles.panel}>
      <Seo
        title={content.title}
        description={`HYAI 학회캐릭터 ${content.name}. 디자이너 ${content.designer}. ${content.description}`}
        path="/introduction/character"
        image={pageImage(content.image) || undefined}
      />
      <h2 className={styles.heading}>{content.title}</h2>
      {controls}
      {content.image && <div className={styles.characterMedia}>
        <img
          src={pageImage(content.image)}
          alt={`학회캐릭터 ${content.name}`}
          loading="lazy"
          decoding="async"
        />
      </div>}
      <dl className={styles.characterMeta}>
        <div>
          <dt>캐릭터명</dt>
          <dd>{content.name}</dd>
        </div>
        <div>
          <dt>디자이너</dt>
          <dd>{content.designer}</dd>
        </div>
        <div>
          <dt>제작 날짜</dt>
          <dd>{content.date}</dd>
        </div>
      </dl>
      <div className={styles.text}>
        <p>{content.description}</p>
      </div>
    </section>
  )}</EditablePage>
}

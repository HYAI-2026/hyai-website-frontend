import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { fetchPage, type PageId, type PageContent, type PageRecord } from '../../data/editablePages'
import PageEditor from './PageEditor'
import styles from '../../assets/styles/Auth.module.css'
import panelStyles from '../../assets/styles/IntroductionContent.module.css'

export default function EditablePage<T extends PageContent>({ pageId, fallback, children, requireRecord = false }: {
  pageId: PageId; fallback: T; children: (content: T, controls: ReactNode) => ReactNode; requireRecord?: boolean
}) {
  const { canEdit } = useAuth()
  const [record, setRecord] = useState<PageRecord<T> | null>(null)
  const [loading, setLoading] = useState(true), [error, setError] = useState('')
  const [editing, setEditing] = useState(false), [saved, setSaved] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(''); setRecord(null)
    fetchPage<T>(pageId, fallback.kind).then(value => { if (!cancelled) setRecord(value) })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [pageId, fallback.kind, attempt])
  if (requireRecord && !record) return <section className={panelStyles.panel}>
    {loading ? <p role="status">내용을 불러오는 중…</p> : <div role="alert">
      <p>{error || '페이지를 찾을 수 없습니다.'}</p>
      <button onClick={() => setAttempt(n => n + 1)}>다시 시도</button>
    </div>}
  </section>
  if (editing && record && canEdit) return <section className={panelStyles.panel}>
    <PageEditor page={record} onCancel={() => setEditing(false)} onReload={() => { setEditing(false); setAttempt(n => n + 1) }}
      onSaved={next => { setRecord(next as PageRecord<T>); setEditing(false); setSaved(true) }} />
  </section>
  const controls = <>
    {canEdit && <div className={styles.toolbar}><button className={styles.primary} disabled={loading || !record} onClick={() => { setSaved(false); setEditing(true) }}>내용 수정</button></div>}
    {error && <div role="alert"><p>{error}</p><button onClick={() => setAttempt(n => n + 1)}>다시 시도</button></div>}
    {saved && <p role="status">수정 내용을 저장했습니다.</p>}
  </>
  return <>{children(record?.content ?? fallback, controls)}</>
}

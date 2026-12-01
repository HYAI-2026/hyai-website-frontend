import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { imageSize } from '../../lib/compressImage'
import { useImageCompression, compressionCancelled } from '../../hooks/useImageCompression'
import { api, ApiError } from '../../lib/api'
import { pageImage, type PageRecord, type PageContent } from '../../data/editablePages'
import styles from '../../assets/styles/Auth.module.css'
import mediaStyles from '../boards/Boards.module.css'
import editorStyles from './PageEditor.module.css'

function Field({ label, value, change, max = 200, required = false, multiline = false }: {
  label: string; value: string; change: (value: string) => void; max?: number; required?: boolean; multiline?: boolean
}) {
  return <label>{label}{multiline
    ? <textarea aria-label={label} rows={5} value={value} maxLength={max} required={required} onChange={e => change(e.target.value)} />
    : <input aria-label={label} value={value} maxLength={max} required={required} onChange={e => change(e.target.value)} />}</label>
}
function Photo({ label, image, file, choose, remove }: { label: string; image: string; file?: File; choose: (file: File) => void; remove: () => void }) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file); setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const src = file ? preview : pageImage(image)
  return <div className={editorStyles.photo}>
    {src && !src.startsWith('upload:') && <img src={src} alt={`${label} 미리보기`} />}
    <label>{label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
      const next = e.target.files?.[0]; e.target.value = ''; if (next) choose(next)
    }} /></label>
    {file && <span>{file.name} · {imageSize(file.size)}</span>}
    {image && <button type="button" className={styles.secondary} onClick={() => {
      if (window.confirm('이 사진을 제거하시겠습니까? 저장하면 반영됩니다.')) remove()
    }}>{label} 제거</button>}
  </div>
}
function Row({ label, index, count, move, remove, children }: {
  label: string; index: number; count: number; move: (offset: number) => void; remove: () => void; children: ReactNode
}) {
  const name = `${label} ${index + 1}`
  return <fieldset className={editorStyles.group}><legend>{name}</legend>{children}
    <div className={editorStyles.actions}>
      <button type="button" className={styles.secondary} disabled={index === 0} aria-label={`${name} 위로`} onClick={() => move(-1)}>위로</button>
      <button type="button" className={styles.secondary} disabled={index === count - 1} aria-label={`${name} 아래로`} onClick={() => move(1)}>아래로</button>
      <button type="button" className={styles.danger} aria-label={`${name} 삭제`} onClick={() => {
        if (window.confirm(`${name} 항목을 삭제하시겠습니까? 저장하면 반영됩니다.`)) remove()
      }}>항목 삭제</button>
    </div>
  </fieldset>
}
function moved<T>(items: T[], index: number, offset: number) {
  const result = [...items]; const target = index + offset
  if (target < 0 || target >= items.length) return result
  ;[result[index], result[target]] = [result[target], result[index]]
  return result
}
export default function PageEditor({ page, onCancel, onSaved, onReload }: {
  page: PageRecord; onCancel: () => void; onSaved: (page: PageRecord) => void; onReload: () => void
}) {
  const [draft, setDraft] = useState<PageContent>(() => JSON.parse(JSON.stringify(page.content)))
  const [files, setFiles] = useState<Record<string, File>>({})
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [conflict, setConflict] = useState(false)
  const submitting = useRef(false)
  const { compress, compressing, progress } = useImageCompression(page.id)
  const choose = async (slot: string, file: File) => {
    if (compressing || busy) return
    setError('')
    try {
      const [compressed] = await compress([file])
      setFiles(current => ({ ...current, [slot]: compressed }))
      setDraft(current => current.kind === 'character' ? { ...current, image: `upload:${slot}` }
        : current.kind === 'members' ? { ...current, members: current.members.map(person => person.id === slot ? { ...person, image: `upload:${slot}` } : person) } : current)
    } catch (error) {
      if (!compressionCancelled(error)) setError(error instanceof Error ? error.message : '사진을 처리하지 못했습니다.')
    }
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting.current || compressing) return
    const content: PageContent = JSON.parse(JSON.stringify(draft))
    const refs = content.kind === 'character' ? [content.image] : content.kind === 'members' ? content.members.map(person => person.image) : []
    const slots = [...new Set(refs.filter(ref => ref.startsWith('upload:')).map(ref => ref.slice(7)))]
    const selected = slots.map(slot => files[slot])
    if (selected.some(file => !file)) { setError('첨부 사진을 다시 선택해 주세요.'); return }
    if (selected.length > 20 || selected.reduce((size, file) => size + file.size, 0) > 25 * 1024 * 1024) {
      setError('새 사진은 한 번에 최대 20장, 전체 25MB까지 저장할 수 있습니다.'); return
    }
    const imageRef = (ref: string) => ref.startsWith('upload:') ? `upload:${slots.indexOf(ref.slice(7))}` : ref
    if (content.kind === 'character') content.image = imageRef(content.image)
    if (content.kind === 'members') content.members = content.members.map(person => ({ ...person, image: imageRef(person.image) }))
    const form = new FormData(); form.set('page', JSON.stringify({ revision: page.revision, content }))
    selected.forEach(file => form.append('files', file))
    submitting.current = true; setBusy(true); setError(''); setConflict(false)
    try { onSaved(await api<PageRecord>(`/api/pages/${page.id}`, { method: 'PUT', body: form })) }
    catch (e) { setError(e instanceof Error ? e.message : '저장하지 못했습니다.'); setConflict(e instanceof ApiError && e.status === 409) }
    finally { submitting.current = false; setBusy(false) }
  }
  return <div className={editorStyles.editor}>
    <h2>{page.content.title} 수정</h2>
    <form className={styles.form} onSubmit={submit}>
      <fieldset className={mediaStyles.fields} disabled={busy || compressing}>
        <Field label="제목" value={draft.title} change={title => setDraft({ ...draft, title })} required />
        {draft.kind === 'overview' && <>
          {draft.paragraphs.map((paragraph, index) => <Row key={index} label="소개 문단" index={index} count={draft.paragraphs.length}
            move={offset => setDraft({ ...draft, paragraphs: moved(draft.paragraphs, index, offset) })}
            remove={() => setDraft({ ...draft, paragraphs: draft.paragraphs.filter((_, i) => i !== index) })}>
            <Field label="내용" value={paragraph} max={5000} required multiline change={value => setDraft({ ...draft, paragraphs: draft.paragraphs.map((p, i) => i === index ? value : p) })} />
          </Row>)}
          <button type="button" className={styles.secondary} disabled={draft.paragraphs.length >= 100} onClick={() => setDraft({ ...draft, paragraphs: [...draft.paragraphs, ''] })}>소개 문단 추가</button>
          {draft.stats.map((stat, index) => <Row key={index} label="통계" index={index} count={draft.stats.length}
            move={offset => setDraft({ ...draft, stats: moved(draft.stats, index, offset) })}
            remove={() => setDraft({ ...draft, stats: draft.stats.filter((_, i) => i !== index) })}>
            <Field label="항목명" value={stat.label} required change={label => setDraft({ ...draft, stats: draft.stats.map((s, i) => i === index ? { ...s, label } : s) })} />
            <Field label="값" value={stat.value} required change={value => setDraft({ ...draft, stats: draft.stats.map((s, i) => i === index ? { ...s, value } : s) })} />
            <Field label="설명" value={stat.note} max={500} change={note => setDraft({ ...draft, stats: draft.stats.map((s, i) => i === index ? { ...s, note } : s) })} />
          </Row>)}
          <button type="button" className={styles.secondary} disabled={draft.stats.length >= 100} onClick={() => setDraft({ ...draft, stats: [...draft.stats, { label: '', value: '', note: '' }] })}>통계 추가</button>
        </>}
        {draft.kind === 'history' && <>
          {draft.items.map((item, index) => <Row key={index} label="연혁" index={index} count={draft.items.length}
            move={offset => setDraft({ ...draft, items: moved(draft.items, index, offset) })}
            remove={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}>
            <Field label="날짜" value={item.date} required change={date => setDraft({ ...draft, items: draft.items.map((item, i) => i === index ? { ...item, date } : item) })} />
            <Field label="내용" value={item.title} required change={title => setDraft({ ...draft, items: draft.items.map((item, i) => i === index ? { ...item, title } : item) })} />
          </Row>)}
          <button type="button" className={styles.secondary} disabled={draft.items.length >= 100} onClick={() => setDraft({ ...draft, items: [...draft.items, { date: '', title: '' }] })}>연혁 추가</button>
        </>}
        {draft.kind === 'activities' && <>
          {draft.items.map((item, index) => <Row key={index} label="활동" index={index} count={draft.items.length}
            move={offset => setDraft({ ...draft, items: moved(draft.items, index, offset) })}
            remove={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}>
            <Field label="활동명" value={item.name} required change={name => setDraft({ ...draft, items: draft.items.map((item, i) => i === index ? { ...item, name } : item) })} />
            <Field label="설명" value={item.description} max={5000} multiline required change={description => setDraft({ ...draft, items: draft.items.map((item, i) => i === index ? { ...item, description } : item) })} />
          </Row>)}
          <button type="button" className={styles.secondary} disabled={draft.items.length >= 100} onClick={() => setDraft({ ...draft, items: [...draft.items, { name: '', description: '' }] })}>활동 추가</button>
        </>}
        {draft.kind === 'character' && <>
          <Field label="캐릭터명" value={draft.name} required change={name => setDraft({ ...draft, name })} />
          <Field label="디자이너" value={draft.designer} change={designer => setDraft({ ...draft, designer })} />
          <Field label="제작 날짜" value={draft.date} change={date => setDraft({ ...draft, date })} />
          <Field label="설명" value={draft.description} multiline max={5000} change={description => setDraft({ ...draft, description })} />
          <Photo label="캐릭터 사진" image={draft.image} file={draft.image.startsWith('upload:') ? files.character : undefined}
            choose={file => void choose('character', file)} remove={() => setDraft({ ...draft, image: '' })} />
        </>}
        {draft.kind === 'members' && <>
          {draft.members.map((person, index) => <Row key={person.id} label="구성원" index={index} count={draft.members.length}
            move={offset => setDraft({ ...draft, members: moved(draft.members, index, offset) })}
            remove={() => setDraft({ ...draft, members: draft.members.filter(item => item.id !== person.id) })}>
            <Field label="이름" value={person.name} required change={name => setDraft({ ...draft, members: draft.members.map(p => p.id === person.id ? { ...p, name } : p) })} />
            <Field label="직책" value={person.role} change={role => setDraft({ ...draft, members: draft.members.map(p => p.id === person.id ? { ...p, role } : p) })} />
            <Field label="학번" value={person.grade} change={grade => setDraft({ ...draft, members: draft.members.map(p => p.id === person.id ? { ...p, grade } : p) })} />
            <Field label="학과" value={person.department} change={department => setDraft({ ...draft, members: draft.members.map(p => p.id === person.id ? { ...p, department } : p) })} />
            <Photo label="프로필 사진" image={person.image} file={person.image.startsWith('upload:') ? files[person.id] : undefined}
              choose={file => void choose(person.id, file)}
              remove={() => setDraft({ ...draft, members: draft.members.map(p => p.id === person.id ? { ...p, image: '' } : p) })} />
          </Row>)}
          <button type="button" className={styles.secondary} disabled={draft.members.length >= 100} onClick={() => setDraft({ ...draft, members: [...draft.members, { id: `member-${crypto.randomUUID()}`, name: '', role: '', grade: '', department: '', image: 'builtin:profile' }] })}>구성원 추가</button>
        </>}
        {(draft.kind === 'character' || draft.kind === 'members') && <p>JPG · PNG · WebP 사진은 자동 압축되며, 압축 후 파일당 6MB까지 첨부할 수 있습니다. 새 사진은 한 번에 최대 20장, 전체 25MB까지 저장됩니다.</p>}
      </fieldset>
      {compressing && <p role="status">이미지 압축 중… {progress}%</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {conflict && <button type="button" className={styles.secondary} onClick={() => {
        if (window.confirm('입력한 수정 내용을 버리고 최신 내용을 불러오시겠습니까?')) onReload()
      }}>최신 내용 불러오기</button>}
      <div className={styles.toolbar}><button className={styles.primary} disabled={busy || compressing}>{busy ? '저장 중…' : '수정 저장'}</button><button type="button" className={styles.secondary} disabled={busy} onClick={onCancel}>취소</button></div>
    </form>
  </div>
}

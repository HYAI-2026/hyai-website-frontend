import BoardDetail from '../../components/boards/BoardDetail'
export default function StudyCardDetailPage({ category }: { category: 'group' | 'seminar' | 'night-seminar' }) { return <BoardDetail category={category} /> }

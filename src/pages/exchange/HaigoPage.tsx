import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import BoardList from '../../components/boards/BoardList'
import { isHaigoSemester } from '../../data/haigoSemesters'

export default function HaigoPage() {
  const [params] = useSearchParams()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const semester = params.get('semester')
  return <BoardList category="haigo" semester={mounted && isHaigoSemester(semester) ? semester : '2026-2'} />
}

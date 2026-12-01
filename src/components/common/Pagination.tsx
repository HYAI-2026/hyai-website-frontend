import ReactPaginate from 'react-paginate'
import styles from './Pagination.module.css'

export default function Pagination({ page, pageCount, onChange, href }: {
  page: number; pageCount: number; onChange: (page: number) => void; href: (page: number) => string
}) {
  if (pageCount <= 1) return null
  return <nav aria-label="게시글 페이지 이동" className={styles.wrapper}>
    <ReactPaginate pageCount={pageCount} forcePage={page - 1} disableInitialCallback
      onPageChange={({ selected }) => onChange(selected + 1)}
      previousLabel="이전" nextLabel="다음" previousAriaLabel="이전 페이지" nextAriaLabel="다음 페이지"
      breakLabel="…" breakAriaLabels={{ forward: '다음 페이지 묶음', backward: '이전 페이지 묶음' }}
      pageRangeDisplayed={3} marginPagesDisplayed={1} ariaLabelBuilder={number => `${number}페이지`}
      hrefBuilder={href} hrefAllControls
      containerClassName={styles.pages} activeClassName={styles.active} disabledClassName={styles.disabled}
      renderOnZeroPageCount={null} />
    <p className={styles.summary} aria-live="polite">{page} / {pageCount} 페이지</p>
  </nav>
}

import { clsx } from 'clsx';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** 표시할 최대 페이지 번호 개수 (기본 5) */
  maxVisible?: number;
}

const getPageNumbers = (currentPage: number, totalPages: number, maxVisible: number): number[] => {
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const half = Math.floor(maxVisible / 2);
  let start = Math.max(1, currentPage - half);
  const end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  maxVisible = 5,
}: PaginationProps) => {
  const pageNumbers = getPageNumbers(currentPage, totalPages, maxVisible);

  return (
    <nav className="flex w-full items-center justify-center gap-1" aria-label="페이지네이션">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="flex items-center justify-center w-9 h-9 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
        aria-label="이전 페이지"
      >
        <span className="text-lg font-medium leading-none">&lt;</span>
      </button>
      {pageNumbers.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          className={clsx(
            'min-w-[36px] h-9 px-2 rounded-md text-sm font-medium transition-colors',
            currentPage === page
              ? 'bg-gray-800 text-white'
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
          )}
          aria-label={`${page}페이지`}
          aria-current={currentPage === page ? 'page' : undefined}
        >
          {page}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="flex items-center justify-center w-9 h-9 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
        aria-label="다음 페이지"
      >
        <span className="text-lg font-medium leading-none">&gt;</span>
      </button>
    </nav>
  );
};

export default Pagination;

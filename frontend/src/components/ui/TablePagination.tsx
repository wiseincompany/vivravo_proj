import { clsx } from 'clsx';

interface TablePaginationProps {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** nav aria-label */
  ariaLabel?: string;
}

const TablePagination = ({
  total,
  page,
  pageSize,
  onPageChange,
  ariaLabel = '목록 페이지',
}: TablePaginationProps) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const handlePrev = () => {
    if (page > 1) onPageChange(page - 1);
  };
  const handleNext = () => {
    if (page < totalPages) onPageChange(page + 1);
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 py-3 px-4 border-t border-gray-200">
      <nav aria-label={ariaLabel} className="flex items-center gap-1">
        <button
          type="button"
          onClick={handlePrev}
          disabled={page <= 1}
          className="flex items-center justify-center w-8 h-8 text-gray-400 hover:text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-gray-400 transition-colors"
          aria-label="이전 페이지"
        >
          <span className="text-lg font-medium leading-none">&lt;</span>
        </button>
        <ul className="flex items-center gap-1 list-none p-0 m-0">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <li key={p}>
              <button
                type="button"
                onClick={() => onPageChange(p)}
                className={clsx(
                  'min-w-[2rem] h-8 px-2 text-sm font-medium rounded-md transition-colors',
                  p === page
                    ? 'bg-gray-700 text-white hover:bg-gray-800'
                    : 'bg-transparent text-gray-400 hover:text-gray-600'
                )}
                aria-label={`${p}페이지`}
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={handleNext}
          disabled={page >= totalPages}
          className="flex items-center justify-center w-8 h-8 text-gray-400 hover:text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-gray-400 transition-colors"
          aria-label="다음 페이지"
        >
          <span className="text-lg font-medium leading-none">&gt;</span>
        </button>
      </nav>
    </div>
  );
};

export default TablePagination;

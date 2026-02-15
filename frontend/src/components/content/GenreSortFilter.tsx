import { ChevronDown } from 'lucide-react';

export interface GenreOption {
  id: number | null;
  name: string;
}

interface GenreSortFilterProps {
  genres: GenreOption[];
  selectedGenreId: number | null;
  selectedSort: string;
  onGenreChange: (genreId: number | null) => void;
  onSortChange: (sort: string) => void;
}

const SORT_OPTIONS = [
  { value: 'popular', label: '인기순' },
  { value: 'latest', label: '최신순' },
];

const GenreSortFilter = ({
  genres,
  selectedGenreId,
  selectedSort,
  onGenreChange,
  onSortChange,
}: GenreSortFilterProps) => {
  const handleGenreSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onGenreChange(value === '' ? null : parseInt(value, 10));
  };

  const handleSortSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSortChange(e.target.value);
  };

  return (
    <div
      className="flex items-center bg-gray-100"
      style={{
        width: 1232,
        maxWidth: '100%',
        height: 60,
        gap: 32,
        padding: '14px 20px',
        borderRadius: 4,
      }}
    >
      {/* 장르 드롭다운 */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="genre-select"
          className="text-sm font-medium text-gray-900"
        >
          장르
        </label>
        <div className="relative">
          <select
            id="genre-select"
            value={selectedGenreId ?? ''}
            onChange={handleGenreSelect}
            className="appearance-none pl-3 pr-8 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer min-w-[100px]"
            aria-label="장르 선택"
          >
            <option value="">전체</option>
            {genres
              .filter((g) => g.id !== null)
              .map((genre) => (
                <option key={genre.id!} value={genre.id!}>
                  {genre.name}
                </option>
              ))}
          </select>
          <ChevronDown
            className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
            aria-hidden
          />
        </div>
      </div>

      {/* 정렬 드롭다운 */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="sort-select"
          className="text-sm font-medium text-gray-900"
        >
          정렬
        </label>
        <div className="relative">
          <select
            id="sort-select"
            value={selectedSort}
            onChange={handleSortSelect}
            className="appearance-none pl-3 pr-8 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer min-w-[100px]"
            aria-label="정렬 방식 선택"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
            aria-hidden
          />
        </div>
      </div>
    </div>
  );
};

export default GenreSortFilter;

import { clsx } from 'clsx';

type FilterType = 'all' | 'series' | 'romance' | 'fantasy' | 'martial';

interface FilterButtonsProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

const FilterButtons = ({ activeFilter, onFilterChange }: FilterButtonsProps) => {
  const filters: { id: FilterType; label: string }[] = [
    { id: 'all', label: '종합' },
    { id: 'series', label: '연재' },
    { id: 'romance', label: '로맨스' },
    { id: 'fantasy', label: '판타지' },
    { id: 'martial', label: '무협' },
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
      {filters.map((filter) => (
        <button
          key={filter.id}
          onClick={() => onFilterChange(filter.id)}
          className={clsx(
            'px-4 py-1.5 text-xs font-medium whitespace-nowrap rounded-full transition-colors',
            activeFilter === filter.id
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
};

export default FilterButtons;

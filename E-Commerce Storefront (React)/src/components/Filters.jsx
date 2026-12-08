export default function Filters({
  search, onSearch,
  categories, category, onCategory,
  sort, onSort,
}) {
  return (
    <div className="filters">
      <div className="filters-row">
        <div className="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            placeholder="Search products"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            aria-label="Search products by title"
          />
        </div>
        <select value={sort} onChange={(e) => onSort(e.target.value)} aria-label="Sort products">
          <option value="default">Sort: Featured</option>
          <option value="asc">Price: low to high</option>
          <option value="desc">Price: high to low</option>
        </select>
      </div>
      <div className="chips" role="group" aria-label="Filter by category">
        {["all", ...categories].map((c) => (
          <button
            key={c}
            className={`chip ${category === c ? "active" : ""}`}
            aria-pressed={category === c}
            onClick={() => onCategory(c)}
          >
            {c === "all" ? "All" : c}
          </button>
        ))}
      </div>
    </div>
  );
}
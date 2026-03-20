import { useState, useEffect, useCallback } from 'react';
import { Book, BooksResponse } from '../types/Book';

// Base URL for all API calls — update this if the backend runs on a different port
const API_BASE = 'http://localhost:5050/api';

/**
 * BookList component
 *
 * Fetches books from the ASP.NET API and displays them in a paginated,
 * sortable Bootstrap table. Supports:
 *   - 5 books per page by default
 *   - User-selectable page sizes (5 / 10 / 25)
 *   - A–Z / Z–A title sort toggle
 *   - Loading spinner while fetching
 *   - Error banner if the API is unreachable
 */
export default function BookList() {
  // ── State ──────────────────────────────────────────────────────────────────

  const [books, setBooks] = useState<Book[]>([]);         // Current page of books
  const [totalPages, setTotalPages] = useState(1);        // Total pages from the API
  const [totalCount, setTotalCount] = useState(0);        // Total books in the DB
  const [currentPage, setCurrentPage] = useState(1);      // Active page number (1-based)
  const [pageSize, setPageSize] = useState(5);            // Results per page (default 5)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc'); // Title sort direction
  const [loading, setLoading] = useState(false);          // True while awaiting the API
  const [error, setError] = useState<string | null>(null); // Error message, or null

  // ── Data Fetching ──────────────────────────────────────────────────────────

  /**
   * Fetches the current page of books from the API.
   * Wrapped in useCallback so the function reference only changes when its
   * dependencies (page, pageSize, sortOrder) actually change — this prevents
   * the useEffect below from running on every render.
   */
  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Build the query string with all pagination and sort parameters
      const res = await fetch(
        `${API_BASE}/books?page=${currentPage}&pageSize=${pageSize}&sortOrder=${sortOrder}`
      );

      // Throw for any non-2xx HTTP status (404, 500, etc.)
      if (!res.ok) throw new Error(`HTTP error: ${res.status}`);

      const data: BooksResponse = await res.json();

      // Update state with the response data
      setBooks(data.books);
      setTotalPages(data.totalPages);
      setTotalCount(data.totalCount);
    } catch (err) {
      // Show a friendly message instead of crashing the UI
      setError('Failed to load books. Make sure the API is running on http://localhost:5050.');
    } finally {
      // Always stop the spinner, even if the request failed
      setLoading(false);
    }
  }, [currentPage, pageSize, sortOrder]);

  // Re-fetch whenever the page, page size, or sort order changes
  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  // ── Event Handlers ─────────────────────────────────────────────────────────

  /**
   * Called when the user picks a new page size from the dropdown.
   * Resets to page 1 so we don't land on a now-invalid page
   * (e.g., you were on page 4 of 5-per-page, but with 25-per-page there's only 1 page).
   */
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  /**
   * Toggles the sort direction between ascending (A–Z) and descending (Z–A).
   * Also resets to page 1 because the sorted order changes which books appear first.
   */
  const toggleSort = () => {
    setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    setCurrentPage(1);
  };

  // ── Pagination Logic ───────────────────────────────────────────────────────

  /**
   * Builds the array of page numbers (and ellipsis placeholders) to render
   * in the pagination bar.
   *
   * For 7 or fewer pages: show all numbers [1, 2, 3, 4, 5, 6, 7]
   * For more pages: show first, last, and a sliding window around the current page,
   * with '...' ellipsis to indicate skipped ranges.
   *
   * Example on page 5 of 10: [1, '...', 4, 5, 6, '...', 10]
   */
  const getPageNumbers = () => {
    const pages: (number | '...')[] = [];

    if (totalPages <= 7) {
      // Small number of pages — show them all
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      // Always show page 1
      pages.push(1);

      // Leading ellipsis if the current page is far from the start
      if (currentPage > 3) pages.push('...');

      // Show the window of pages around the current page
      for (
        let i = Math.max(2, currentPage - 1);
        i <= Math.min(totalPages - 1, currentPage + 1);
        i++
      ) {
        pages.push(i);
      }

      // Trailing ellipsis if the current page is far from the end
      if (currentPage < totalPages - 2) pages.push('...');

      // Always show the last page
      pages.push(totalPages);
    }
    return pages;
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="container py-4">

      {/* ── Page Header ── */}
      <div className="d-flex align-items-center mb-4">
        <span className="me-2 fs-2">📚</span>
        <div>
          <h1 className="mb-0 fw-bold text-primary">Online Bookstore</h1>
          <p className="text-muted mb-0 small">Professor Hilton's recommended reads</p>
        </div>
      </div>

      {/* ── Controls Bar (page size + sort + total count) ── */}
      <div className="card shadow-sm mb-4">
        <div className="card-body py-3">
          <div className="row align-items-center g-3">

            {/* Results-per-page dropdown */}
            <div className="col-auto">
              <label className="form-label fw-semibold mb-0 me-2">Results per page:</label>
              <select
                className="form-select form-select-sm d-inline-block w-auto"
                value={pageSize}
                onChange={e => handlePageSizeChange(Number(e.target.value))}
              >
                {/* Render an <option> for each allowed page size */}
                {[5, 10, 25].map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            {/* Sort-by-title toggle button — ms-auto pushes it to the right */}
            <div className="col-auto ms-auto">
              <button
                className="btn btn-outline-primary btn-sm"
                onClick={toggleSort}
                title="Sort by title"
              >
                Sort by Title&nbsp;
                {/* Show the current sort direction as an arrow indicator */}
                {sortOrder === 'asc' ? <span>↑ A–Z</span> : <span>↓ Z–A</span>}
              </button>
            </div>

            {/* Total book count — always reflects the full database, not just this page */}
            <div className="col-auto text-muted small">
              {totalCount} book{totalCount !== 1 ? 's' : ''} total
            </div>

          </div>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <span className="me-2">⚠️</span>
          {error}
        </div>
      )}

      {/* ── Loading Spinner ── */}
      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading…</span>
          </div>
          <p className="mt-2 text-muted">Loading books…</p>
        </div>
      )}

      {/* ── Book Table ── Only rendered once loading is complete with no error ── */}
      {!loading && !error && (
        <div className="card shadow-sm mb-4">
          <div className="table-responsive"> {/* Adds horizontal scroll on small screens */}
            <table className="table table-hover table-striped mb-0">
              <thead className="table-primary">
                <tr>
                  <th scope="col">#</th>           {/* Row number within current results */}
                  <th scope="col">Title</th>
                  <th scope="col">Author</th>
                  <th scope="col">Publisher</th>
                  <th scope="col">ISBN</th>
                  <th scope="col">Classification</th>
                  <th scope="col">Category</th>
                  <th scope="col" className="text-end">Pages</th>
                  <th scope="col" className="text-end">Price</th>
                </tr>
              </thead>
              <tbody>
                {books.length === 0 ? (
                  // Empty state — shown if the API returned zero results
                  <tr>
                    <td colSpan={9} className="text-center text-muted py-4">
                      No books found.
                    </td>
                  </tr>
                ) : (
                  books.map((book, idx) => (
                    <tr key={book.bookID}>
                      {/* Compute absolute row number across pages, e.g. page 2 starts at 6 */}
                      <td className="text-muted small">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="fw-semibold">{book.title}</td>
                      <td>{book.author}</td>
                      <td>{book.publisher}</td>
                      {/* Monospace font makes ISBN digits easier to scan */}
                      <td><span className="font-monospace small">{book.isbn}</span></td>
                      {/* Badge colors visually distinguish Fiction vs. Non-Fiction */}
                      <td><span className="badge bg-secondary">{book.classification}</span></td>
                      <td><span className="badge bg-info text-dark">{book.category}</span></td>
                      {/* toLocaleString adds thousands separators (e.g., 1,488) */}
                      <td className="text-end">{book.pageCount.toLocaleString()}</td>
                      {/* toFixed(2) always shows two decimal places for price */}
                      <td className="text-end fw-semibold text-success">
                        ${book.price.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Pagination Controls ── Hidden when there's only one page ── */}
      {!loading && totalPages > 1 && (
        <nav aria-label="Book pagination">
          <ul className="pagination justify-content-center">

            {/* Previous button — disabled on the first page */}
            <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
              <button
                className="page-link"
                onClick={() => setCurrentPage(p => p - 1)}
                disabled={currentPage === 1}
              >
                &laquo; Prev
              </button>
            </li>

            {/* Numbered page buttons with ellipsis for large page counts */}
            {getPageNumbers().map((page, i) =>
              page === '...' ? (
                // Non-clickable ellipsis spacer
                <li key={`ellipsis-${i}`} className="page-item disabled">
                  <span className="page-link">…</span>
                </li>
              ) : (
                // Clickable page number; "active" class highlights the current page
                <li
                  key={page}
                  className={`page-item ${page === currentPage ? 'active' : ''}`}
                >
                  <button
                    className="page-link"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                </li>
              )
            )}

            {/* Next button — disabled on the last page */}
            <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
              <button
                className="page-link"
                onClick={() => setCurrentPage(p => p + 1)}
                disabled={currentPage === totalPages}
              >
                Next &raquo;
              </button>
            </li>

          </ul>
        </nav>
      )}

      {/* ── Page indicator text (e.g., "Page 2 of 4") ── */}
      {!loading && totalPages > 0 && (
        <p className="text-center text-muted small">
          Page {currentPage} of {totalPages}
        </p>
      )}

    </div>
  );
}

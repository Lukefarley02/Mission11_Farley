using BookstoreAPI.Data;
using BookstoreAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BookstoreAPI.Controllers
{
    /// <summary>
    /// REST API controller that exposes endpoints for reading book data.
    /// Base route: /api/books
    ///
    /// [ApiController] enables automatic model validation and binding conventions.
    /// [Route("api/[controller]")] resolves to "api/books" based on the class name.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class BooksController : ControllerBase
    {
        // The EF Core context injected by the DI container — our gateway to the database
        private readonly BookstoreContext _context;

        /// <summary>
        /// Constructor — ASP.NET's dependency injection automatically provides
        /// the BookstoreContext instance registered in Program.cs.
        /// </summary>
        /// <param name="context">The EF Core database context.</param>
        public BooksController(BookstoreContext context)
        {
            _context = context;
        }

        /// <summary>
        /// GET /api/books
        /// Returns a paginated, sorted list of books from the database.
        ///
        /// Query parameters:
        ///   page      - which page to return (default: 1)
        ///   pageSize  - how many books per page (default: 5)
        ///   sortOrder - "asc" for A→Z or "desc" for Z→A by title (default: "asc")
        ///
        /// Example: GET /api/books?page=2&amp;pageSize=10&amp;sortOrder=desc
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<BooksResponse>> GetBooks(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 5,
            [FromQuery] string sortOrder = "asc")
        {
            // Guard against invalid page/size values coming from the client
            if (page < 1) page = 1;
            if (pageSize < 1) pageSize = 5;

            // Start with the full Books table as an IQueryable —
            // nothing is sent to the database yet; queries are built lazily
            IQueryable<Book> query = _context.Books;

            // Apply title sort — translates to ORDER BY Title ASC/DESC in SQL
            query = sortOrder.ToLower() == "desc"
                ? query.OrderByDescending(b => b.Title)
                : query.OrderBy(b => b.Title);

            // COUNT(*) — needed to calculate total pages for the pagination UI
            int totalCount = await query.CountAsync();

            // Calculate total pages, rounding up so a partial page still shows
            // e.g., 16 books / 5 per page = 3.2 → ceiling → 4 pages
            int totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

            // SKIP and TAKE implement SQL OFFSET / LIMIT for the current page
            // e.g., page 3 with pageSize 5 → skip 10, take 5
            var books = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(); // Executes the SQL query and returns a List<Book>

            // Return the books alongside pagination metadata so the frontend
            // can render the correct number of page buttons
            return Ok(new BooksResponse
            {
                Books = books,
                TotalCount = totalCount,
                TotalPages = totalPages,
                CurrentPage = page,
                PageSize = pageSize
            });
        }

        /// <summary>
        /// GET /api/books/{id}
        /// Returns a single book by its primary key (BookID).
        /// Returns 404 Not Found if no book with that ID exists.
        /// </summary>
        /// <param name="id">The BookID primary key.</param>
        [HttpGet("{id}")]
        public async Task<ActionResult<Book>> GetBook(int id)
        {
            // FindAsync looks up by primary key — very efficient (uses PK index)
            var book = await _context.Books.FindAsync(id);

            if (book == null) return NotFound(); // 404 if the ID doesn't exist

            return book; // 200 OK with the book JSON
        }
    }

    /// <summary>
    /// Shape of the JSON response returned by GET /api/books.
    /// Wraps the book list with pagination metadata so the React
    /// frontend knows the total page count without a separate request.
    /// </summary>
    public class BooksResponse
    {
        /// <summary>The books for the current page.</summary>
        public List<Book> Books { get; set; } = new();

        /// <summary>Total number of books across all pages.</summary>
        public int TotalCount { get; set; }

        /// <summary>Total number of pages at the current page size.</summary>
        public int TotalPages { get; set; }

        /// <summary>The page number that was returned.</summary>
        public int CurrentPage { get; set; }

        /// <summary>How many books were requested per page.</summary>
        public int PageSize { get; set; }
    }
}

/**
 * Represents a single book as returned by the API.
 * Property names use camelCase to match the JSON serialization
 * that ASP.NET Core produces from the C# PascalCase model.
 */
export interface Book {
  bookID: number;         // Primary key from the database
  title: string;          // Full book title
  author: string;         // Author's full name
  publisher: string;      // Publishing company
  isbn: string;           // ISBN-13 identifier (e.g., "978-0451419439")
  classification: string; // Broad type: "Fiction" or "Non-Fiction"
  category: string;       // Sub-genre: "Biography", "Classic", "Historical", etc.
  pageCount: number;      // Total number of pages
  price: number;          // Retail price in USD
}

/**
 * Shape of the paginated response from GET /api/books.
 * The API wraps the book array with metadata so the frontend
 * can render pagination controls without a separate request.
 */
export interface BooksResponse {
  books: Book[];      // The books for the current page
  totalCount: number; // Total books across all pages
  totalPages: number; // Total number of pages at the current page size
  currentPage: number; // Which page was returned
  pageSize: number;   // How many books were requested per page
}

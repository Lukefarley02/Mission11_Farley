// App.tsx — Root component of the React application.
// All routing and top-level layout lives here.
// BookList is the primary feature component for this assignment.
import BookList from './components/BookList'

function App() {
  return (
    // min-vh-100 ensures the light background fills at least the full viewport height
    <div className="min-vh-100 bg-light">
      {/* BookList renders the paginated, sortable table of books from the API */}
      <BookList />
    </div>
  )
}

export default App

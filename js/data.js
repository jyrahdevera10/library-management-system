const STORAGE_KEY = "lis_data_v1";

const DEFAULT_DATA = {
  users: [
    { id: 1, name: "Admin User", email: "admin@library.edu", password: "123", role: "admin" },
    { id: 2, name: "Clara Reyes", email: "librarian@library.edu", password: "123", role: "librarian" },
    { id: 3, name: "Lia Santos", email: "lia@student.edu", password: "123", role: "student" }
  ],
  books: [
    { id: 101, title: "Noli Me Tangere", author: "José Rizal", category: "Literature", copies: 2, spineColor: "#7c2d36", height: 155 },
    { id: 102, title: "El Filibusterismo", author: "José Rizal", category: "Literature", copies: 3, spineColor: "#8b323b", height: 175 },
    { id: 103, title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", copies: 1, spineColor: "#334e68", height: 145 },
    { id: 104, title: "Clean Code", author: "Robert C. Martin", category: "Computing", copies: 3, spineColor: "#2d6a6a", height: 165 }
  ],
  borrowings: [
    { id: 501, userId: 3, bookId: 101, borrowedDate: "Oct 25, 2026", dueDate: "Nov 15, 2026", status: "Overdue" },
    { id: 502, userId: 3, bookId: 103, borrowedDate: "Oct 10, 2026", dueDate: "Oct 24, 2026", status: "Overdue" }
  ],
  announcements: [
    { id: 1, title: "Extended hours during exams", date: "Oct 28, 2026", body: "The library opens until 9 PM from Monday to Friday during exam week." },
    { id: 2, title: "New science titles arrived", date: "Oct 24, 2026", body: "Browse the catalogue to see this month's additions." }
  ]
};

function getData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
      return structuredClone(DEFAULT_DATA);
    }

    const parsed = JSON.parse(saved);
    const hasValidBooks = Array.isArray(parsed.books) && parsed.books.length > 0;

    return {
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : structuredClone(DEFAULT_DATA.users),
      books: hasValidBooks ? parsed.books : structuredClone(DEFAULT_DATA.books),
      borrowings: Array.isArray(parsed.borrowings) ? parsed.borrowings : structuredClone(DEFAULT_DATA.borrowings),
      announcements: Array.isArray(parsed.announcements) && parsed.announcements.length > 0
        ? parsed.announcements
        : structuredClone(DEFAULT_DATA.announcements)
    };
  } catch (err) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
    return structuredClone(DEFAULT_DATA);
  }
}

function resetData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
  return structuredClone(DEFAULT_DATA);
}

function handleResetData() {
  if (!confirm("Reset books, borrowings, and announcements back to default sample data?")) return;
  state = resetData();
  searchQuery = "";
  categoryFilter = "All";
  renderTab("Demo data restored to default.", "success");
}
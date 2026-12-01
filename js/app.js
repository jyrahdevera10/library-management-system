let state = getData();
let currentUser = null;
let currentTab = "dashboard";
let searchQuery = "";
let categoryFilter = "All";

// ==================== VIEW NAVIGATION ====================
function navigate(viewName) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");
  if (viewName === "landing") renderLanding();
}

// ==================== LANDING RENDER ====================
function renderLanding() {
  state = getData();
  const shelf = document.getElementById("hero-bookshelf");
  shelf.innerHTML = state.books.slice(0, 5).map(b => `
    <div class="book-spine" style="background:${b.spineColor}; height:${b.height}px;">
      ${b.title}
    </div>
  `).join("");

  const annContainer = document.getElementById("public-announcements");
  annContainer.innerHTML = state.announcements.map(a => `
    <div class="announcement-card">
      <h3>${a.title}</h3>
      <div class="announcement-date">${a.date}</div>
      <p>${a.body}</p>
    </div>
  `).join("");

  const totalCopies = state.books.reduce((sum, b) => sum + Number(b.copies), 0);
  document.getElementById("collection-summary").textContent =
    `${state.books.length} titles, ${totalCopies} copies available`;
}

// ==================== AUTH & DEMO FILL ====================
function fillDemo(role) {
  const user = state.users.find(u => u.role === role);
  if (!user) return;
  document.getElementById("login-email").value = user.email;
  document.getElementById("login-password").value = user.password;
}

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const user = state.users.find(u => u.email === email && u.password === password);

  if (!user) {
    document.getElementById("login-error").textContent = "Invalid email or password.";
    return;
  }

  document.getElementById("login-error").textContent = "";
  currentUser = user;
  currentTab = "dashboard";
  searchQuery = "";
  categoryFilter = "All";
  openApp();
});

function logout() {
  currentUser = null;
  navigate("landing");
}

// ==================== APP SHELL & TABS ====================
function openApp() {
  navigate("app");
  document.getElementById("sidebar-user-name").textContent = currentUser.name;
  document.getElementById("sidebar-user-role").textContent = currentUser.role;

  const navItems = currentUser.role === "student"
    ? [
        { id: "dashboard", label: "Dashboard" },
        { id: "catalogue", label: "Catalogue" },
        { id: "borrowings", label: "My borrowings" }
      ]
    : [
        { id: "dashboard", label: "Dashboard" },
        { id: "books", label: "Manage books" },
        { id: "borrowings", label: "Borrowing records" },
        { id: "announcements", label: "Announcements" }
      ];

  const nav = document.getElementById("sidebar-nav");
  nav.innerHTML = navItems.map(item => `
    <button class="nav-item ${currentTab === item.id ? "active" : ""}"
      onclick="switchTab('${item.id}')">${item.label}</button>
  `).join("");

  renderTab();
}

function switchTab(tab) {
  currentTab = tab;
  searchQuery = "";
  categoryFilter = "All";
  openApp();
}

function showFeedback(message, type = "success") {
  const box = document.getElementById("feedback-banner");
  if (!box) return;
  box.className = `feedback-banner feedback-${type}`;
  box.textContent = message;
  box.style.display = "block";
}

function renderTab(feedbackMsg = null, feedbackType = "success") {
  const container = document.getElementById("app-content");
  const firstName = currentUser.name.split(" ")[0];

  if (currentTab === "dashboard") {
    const userLoans = currentUser.role === "student"
      ? state.borrowings.filter(b => b.userId === currentUser.id)
      : state.borrowings;

    const activeLoans = userLoans.filter(b => b.status !== "Returned");
    const overdueCount = activeLoans.filter(b => b.status === "Overdue").length;
    const returnedCount = userLoans.filter(b => b.status === "Returned").length;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Hello, ${firstName}</h1>
          <p>Your library at a glance.</p>
        </div>
        <button class="btn btn-primary" onclick="switchTab('${currentUser.role === "student" ? "catalogue" : "books"}')">
          ${currentUser.role === "student" ? "Browse catalogue" : "Manage books"}
        </button>
      </div>

      <div class="stats-row">
        <div class="stat-box">
          <div class="stat-number">${activeLoans.length}</div>
          <div class="stat-label">${currentUser.role === "student" ? "Books you have" : "Active loans"}</div>
        </div>
        <div class="stat-box">
          <div class="stat-number danger">${overdueCount}</div>
          <div class="stat-label">Overdue</div>
        </div>
        <div class="stat-box">
          <div class="stat-number">${returnedCount}</div>
          <div class="stat-label">Returned so far</div>
        </div>
      </div>

      <div class="dashboard-split">
        <div>
          <h2 class="section-heading">${currentUser.role === "student" ? "Your current books" : "Recent borrowings"}</h2>
          <div class="table-card">
            <table>
              <thead>
                <tr><th>Book</th><th>Borrowed</th><th>Due</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${activeLoans.map(loan => {
                  const book = state.books.find(b => b.id === loan.bookId);
                  return `<tr>
                    <td>${book ? book.title : "Unknown"}</td>
                    <td>${loan.borrowedDate}</td>
                    <td>${loan.dueDate}</td>
                    <td><span class="badge ${loan.status === "Overdue" ? "badge-overdue" : "badge-ok"}">${loan.status}</span></td>
                  </tr>`;
                }).join("") || `<tr><td colspan="4">No active borrowings.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 class="section-heading">Announcements</h2>
          ${state.announcements.map(a => `
            <div style="margin-bottom:16px; border-bottom:1px solid var(--border); padding-bottom:12px;">
              <strong>${a.title}</strong>
              <div class="announcement-date">${a.date}</div>
              <p style="font-size:0.9rem;">${a.body}</p>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  if (currentTab === "catalogue" || currentTab === "books") {
    state = getData();
    const canManage = currentUser.role !== "student";
    const categories = ["All", ...new Set(state.books.map(b => b.category || "General"))];

    const query = searchQuery.trim().toLowerCase();
    const filteredBooks = state.books.filter(b => {
      const title = (b.title || "").toLowerCase();
      const author = (b.author || "").toLowerCase();
      const cat = b.category || "General";
      const matchesQuery = !query || title.includes(query) || author.includes(query);
      const matchesCat = categoryFilter === "All" || cat === categoryFilter;
      return matchesQuery && matchesCat;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>${canManage ? "Manage Books" : "Book Catalogue"}</h1>
          <p>Browse available titles or ${canManage ? "add and update inventory." : "borrow an available copy (14-day loan period)."}</p>
        </div>
      </div>

      <div id="feedback-banner" class="feedback-banner" style="display:none;"></div>

      ${canManage ? `
        <form class="inline-form" onsubmit="addBook(event)">
          <input type="text" id="new-title" placeholder="Book title" required />
          <input type="text" id="new-author" placeholder="Author" required />
          <input type="text" id="new-category" placeholder="Category (e.g. Science)" value="General" required />
          <input type="number" id="new-copies" placeholder="Copies" min="1" max="100" value="1" required />
          <button type="submit" class="btn btn-primary">+ Add Book</button>
        </form>
      ` : ""}

      <div class="inline-form">
        <input
          type="text"
          id="book-search"
          placeholder="Search by title or author..."
          value="${searchQuery}"
          oninput="handleSearch(this.value)"
          style="flex:1; min-width:200px;"
        />
        <select id="book-category" onchange="handleCategoryChange(this.value)" class="filter-select">
        <button type="button" class="btn-demo" onclick="handleResetData()">Reset Demo Data</button>
          ${categories.map(cat => `<option value="${cat}" ${categoryFilter === cat ? "selected" : ""}>${cat}</option>`).join("")}
        </select>
      </div>

      <div class="table-card">
        <table>
          <thead>
            <tr><th>Title</th><th>Author</th><th>Category</th><th>Available</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${filteredBooks.map(b => `
              <tr>
                <td><strong>${b.title}</strong></td>
                <td>${b.author}</td>
                <td>${b.category || "General"}</td>
                <td>${b.copies} ${b.copies === 1 ? "copy" : "copies"}</td>
                <td>
                  ${canManage
                    ? `<button class="btn-demo" onclick="deleteBook(${b.id})">Delete</button>`
                    : `<button class="btn btn-primary" ${b.copies < 1 ? "disabled" : ""} onclick="borrowBook(${b.id})">
                        ${b.copies < 1 ? "Unavailable" : "Borrow"}
                      </button>`
                  }
                </td>
              </tr>
            `).join("") || `<tr><td colspan="5">No matching books found.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    if (feedbackMsg) showFeedback(feedbackMsg, feedbackType);
  }

  if (currentTab === "borrowings") {
    const loans = currentUser.role === "student"
      ? state.borrowings.filter(b => b.userId === currentUser.id)
      : state.borrowings;

    container.innerHTML = `
      <div class="page-header">
        <div><h1>Borrowing Records</h1><p>Track borrowed and returned books.</p></div>
      </div>
      <div id="feedback-banner" class="feedback-banner" style="display:none;"></div>
      <div class="table-card">
        <table>
          <thead>
            <tr><th>Ref #</th><th>Book</th><th>Borrowed</th><th>Due</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${loans.map(l => {
              const book = state.books.find(b => b.id === l.bookId);
              return `<tr>
                <td>#${l.id}</td>
                <td>${book ? book.title : "Unknown"}</td>
                <td>${l.borrowedDate}</td>
                <td>${l.dueDate}</td>
                <td><span class="badge ${l.status === "Overdue" ? "badge-overdue" : "badge-ok"}">${l.status}</span></td>
                <td>${l.status !== "Returned" ? `<button class="btn-demo" onclick="returnBook(${l.id})">Return</button>` : "—"}</td>
              </tr>`;
            }).join("") || `<tr><td colspan="6">No borrowing records yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    if (feedbackMsg) showFeedback(feedbackMsg, feedbackType);
  }

  if (currentTab === "announcements") {
    container.innerHTML = `
      <div class="page-header">
        <div><h1>Announcements</h1><p>Post updates visible on the homepage and dashboards.</p></div>
      </div>
      <form class="inline-form" onsubmit="addAnnouncement(event)">
        <input type="text" id="ann-title" placeholder="Title" required />
        <input type="text" id="ann-body" placeholder="Message" required style="flex:1;" />
        <button type="submit" class="btn btn-primary">Post</button>
      </form>
      <div class="announcement-list">
        ${state.announcements.map(a => `
          <div class="announcement-card">
            <h3>${a.title}</h3>
            <div class="announcement-date">${a.date}</div>
            <p>${a.body}</p>
          </div>
        `).join("")}
      </div>
    `;
  }
}

// ==================== SEARCH & FILTER ====================
function handleSearch(val) {
  searchQuery = val;
  renderTab();
  const input = document.getElementById("book-search");
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}

function handleCategoryChange(val) {
  categoryFilter = val;
  renderTab();
}

// ==================== CRUD & BORROW ACTIONS ====================
function borrowBook(bookId) {
  const book = state.books.find(b => b.id === bookId);
  if (!book) {
    renderTab("Book not found.", "error");
    return;
  }
  if (book.copies < 1) {
    renderTab(`"${book.title}" has no copies available right now.`, "error");
    return;
  }

  const alreadyBorrowed = state.borrowings.some(
    l => l.userId === currentUser.id && l.bookId === book.id && l.status !== "Returned"
  );
  if (alreadyBorrowed) {
    renderTab(`You already have an active loan for "${book.title}". Return it before borrowing another copy.`, "error");
    return;
  }

  const now = new Date();
  const due = new Date(now);
  due.setDate(due.getDate() + 14);
  const fmt = { month: "short", day: "numeric", year: "numeric" };
  const refId = Math.floor(1000 + Math.random() * 9000);

  book.copies -= 1;
  state.borrowings.unshift({
    id: refId,
    userId: currentUser.id,
    bookId: book.id,
    borrowedDate: now.toLocaleDateString("en-US", fmt),
    dueDate: due.toLocaleDateString("en-US", fmt),
    status: "Borrowed"
  });

  saveData(state);
  renderTab(`Borrowed "${book.title}" (Ref #${refId}). Due on ${due.toLocaleDateString("en-US", fmt)}.`, "success");
}

function returnBook(loanId) {
  const loan = state.borrowings.find(l => l.id === loanId);
  if (!loan || loan.status === "Returned") return;
  loan.status = "Returned";
  const book = state.books.find(b => b.id === loan.bookId);
  if (book) book.copies += 1;
  saveData(state);
  renderTab(`Returned loan #${loan.id} and restored book availability.`, "success");
}

function addBook(e) {
  e.preventDefault();
  const title = document.getElementById("new-title").value.trim();
  const author = document.getElementById("new-author").value.trim();
  const category = document.getElementById("new-category").value.trim() || "General";
  const copies = Number(document.getElementById("new-copies").value);

  if (!title || !author || Number.isNaN(copies) || copies < 1) {
    renderTab("Please enter a valid title, author, and at least 1 copy.", "error");
    return;
  }

  const colors = ["#7c2d36", "#8b323b", "#334e68", "#2d6a6a", "#5a4a78"];
  const spineColor = colors[state.books.length % colors.length];

  state.books.push({
    id: Date.now(),
    title,
    author,
    category,
    copies,
    spineColor,
    height: 155
  });

  saveData(state);
  renderTab(`Added "${title}" (${copies} ${copies === 1 ? "copy" : "copies"}) to the library.`, "success");
}

function deleteBook(bookId) {
  const book = state.books.find(b => b.id === bookId);
  if (!book) return;
  if (!confirm(`Delete "${book.title}" from the library?`)) return;

  state.books = state.books.filter(b => b.id !== bookId);
  saveData(state);
  renderTab(`Deleted "${book.title}".`, "success");
}

function addAnnouncement(e) {
  e.preventDefault();
  const title = document.getElementById("ann-title").value.trim();
  const body = document.getElementById("ann-body").value.trim();
  if (!title || !body) return;

  state.announcements.unshift({
    id: Date.now(),
    title,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    body
  });
  saveData(state);
  renderTab();
}

// Initial render
renderLanding();
/* =====================================================================
   script.js - Frontend code for the Student Feedback System
   The whole app lives in ONE html file (index.html). Each "page" is a
   <section class="view">. This script shows one view at a time, based on
   the text after the # in the address bar:

       index.html#login        index.html#register     index.html#landing
       index.html#dashboard    index.html#submit       index.html#submit/5  (edit)
       index.html#submissions  index.html#admin

   Sections:
   1. Helper functions
   2. Router (shows the right view, checks login and role)
   3. Password toggle and sidebar
   4. Register and login forms
   5. Submit / edit feedback form
   6. Student dashboard and My Submissions
   7. Admin dashboard
   8. Start-up
   ===================================================================== */

/* ---------------------------------------------------------------------
   1. HELPER FUNCTIONS
   --------------------------------------------------------------------- */

/** Send a request to a PHP file and return the JSON answer. */
async function api(url, options = {}) {
    try {
        const response = await fetch(url, { credentials: 'same-origin', ...options });
        return await response.json();
    } catch (error) {
        // Network problem, or the server answered with something that is not JSON.
        return { success: false, message: 'Could not reach the server. Make sure Apache and MySQL are running in XAMPP.' };
    }
}

/** Send fields to a PHP file with POST. */
function postForm(url, obj) {
    const fd = new FormData();
    Object.keys(obj).forEach(key => fd.append(key, obj[key]));
    return api(url, { method: 'POST', body: fd });
}

/** Escape text before putting it into HTML (prevents XSS). */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text === null || text === undefined ? '' : String(text);
    return div.innerHTML;
}

/** Show a small pop-up message in the top-right corner. */
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
}

/** Show a message box inside a form (alertId is the id of the .alert div). */
function showAlert(alertId, message, type) {
    const box = document.getElementById(alertId);
    box.textContent = message;
    box.className = 'alert show alert-' + type;
}

function hideAlert(alertId) {
    document.getElementById(alertId).className = 'alert';
}

/** Turn a status into a colored badge. */
function statusBadge(status) {
    const css = 'badge-' + status.toLowerCase().replace(/\s+/g, '-');
    return '<span class="badge ' + css + '">' + escapeHtml(status) + '</span>';
}

/** Turn a type (Feedback / Complaint) into a colored badge. */
function typeBadge(type) {
    return '<span class="badge badge-' + type.toLowerCase() + '">' + escapeHtml(type) + '</span>';
}

/** Format a MySQL date such as "2026-12-08 11:44:00" into a readable date. */
function formatDate(mysqlDate) {
    const d = new Date(mysqlDate.replace(' ', 'T'));
    if (isNaN(d)) return mysqlDate;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Show an error under a form field. Field id + "Error" is the message element. */
function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(inputId + 'Error');
    if (input) input.classList.toggle('input-error', message !== '');
    if (error) error.textContent = message;
}

/** Clear all field errors and the alert of a form. */
function clearFieldErrors(form) {
    form.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    form.querySelectorAll('.field-error').forEach(el => (el.textContent = ''));
}

/** Change the page by changing the # in the address. */
function goTo(view) {
    if (window.location.hash === '#' + view) {
        route();                      // same address: reload the view manually
    } else {
        window.location.hash = view;  // triggers the "hashchange" event
    }
}

/* ---------------------------------------------------------------------
   2. ROUTER
   --------------------------------------------------------------------- */

let currentUser = null;   // filled in by route() after asking PHP who is logged in

const PUBLIC_VIEWS = ['landing', 'login', 'register'];
const STUDENT_VIEWS = ['dashboard', 'submit', 'submissions'];
const ADMIN_VIEWS = ['admin'];

const PAGE_TITLES = {
    dashboard: 'Dashboard',
    submit: 'Submit Feedback or Complaint',
    submissions: 'My Submissions',
    admin: 'Administrator Dashboard',
};

/** Home view for a role. */
function homeFor(user) {
    return user.role === 'admin' ? 'admin' : 'dashboard';
}

/** Read the address and show the correct view. */
async function route() {
    const parts = window.location.hash.replace(/^#\/?/, '').split('/');
    let view = parts[0] || 'landing';
    const param = parts[1] || '';

    const known = PUBLIC_VIEWS.concat(STUDENT_VIEWS, ADMIN_VIEWS);
    if (!known.includes(view)) view = 'landing';

    // Ask PHP who is logged in (the session lives on the server).
    const session = await api('php/session.php');
    currentUser = session.success && session.loggedIn ? session.user : null;

    // ---- Access rules ----
    if (PUBLIC_VIEWS.includes(view)) {
        // Logged-in users do not need the login or register pages.
        if (currentUser && view !== 'landing') { goTo(homeFor(currentUser)); return; }
    } else {
        if (!currentUser) { goTo('login'); return; }
        const allowed = currentUser.role === 'admin' ? ADMIN_VIEWS : STUDENT_VIEWS;
        if (!allowed.includes(view)) { goTo(homeFor(currentUser)); return; }
    }

    showView(view);

    // ---- Load the data for the view ----
    if (view === 'login') showLoginMessage();
    if (view === 'dashboard') loadStudentDashboard();
    if (view === 'submit') prepareFeedbackForm(param);
    if (view === 'submissions') loadMySubmissions();
    if (view === 'admin') loadAdminDashboard();
}

/** Hide every view, then show the chosen one (and the sidebar if needed). */
function showView(view) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    document.getElementById('view-' + view).classList.add('active');

    const isApp = !PUBLIC_VIEWS.includes(view);
    document.getElementById('appShell').classList.toggle('active', isApp);

    if (isApp) {
        const isAdmin = currentUser.role === 'admin';
        document.getElementById('navStudent').style.display = isAdmin ? 'none' : 'flex';
        document.getElementById('navAdmin').style.display = isAdmin ? 'flex' : 'none';
        document.getElementById('sidebarBrand').textContent = isAdmin ? 'Admin Panel' : 'Student Feedback';
        document.getElementById('sidebarName').textContent = currentUser.full_name;
        document.getElementById('sidebarId').textContent = isAdmin ? 'Administrator' : 'ID: ' + currentUser.student_id;
        document.getElementById('pageTitle').textContent = PAGE_TITLES[view];

        // Highlight the current menu link.
        document.querySelectorAll('[data-nav]').forEach(link =>
            link.classList.toggle('active', link.dataset.nav === view)
        );
    }
    window.scrollTo(0, 0);
}

/* ---------------------------------------------------------------------
   3. PASSWORD TOGGLE AND SIDEBAR
   --------------------------------------------------------------------- */
function setupPasswordToggles() {
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.addEventListener('click', () => {
            const input = document.getElementById(button.dataset.target);
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            button.textContent = show ? '🙈' : '👁️';
            button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        });
    });
}

function setupSidebar() {
    const sidebar = document.getElementById('sidebar');
    document.getElementById('menuToggle').addEventListener('click', () => sidebar.classList.toggle('open'));
    // Close the menu on small screens after choosing a link.
    sidebar.querySelectorAll('a').forEach(link =>
        link.addEventListener('click', () => sidebar.classList.remove('open'))
    );
}

/* ---------------------------------------------------------------------
   4. REGISTER AND LOGIN FORMS
   --------------------------------------------------------------------- */
function setupRegisterForm() {
    const form = document.getElementById('registerForm');

    form.addEventListener('submit', async event => {
        event.preventDefault();
        clearFieldErrors(form);

        const values = {
            last_name: document.getElementById('reg_last_name').value.trim(),
            first_name: document.getElementById('reg_first_name').value.trim(),
            student_id: document.getElementById('reg_student_id').value.trim(),
            email: document.getElementById('reg_email').value.trim(),
            course_year: document.getElementById('reg_course_year').value.trim(),
            password: document.getElementById('reg_password').value,
            confirm_password: document.getElementById('reg_confirm_password').value,
        };

        // ---- Client-side validation (PHP validates again on the server) ----
        let valid = true;
        const namePattern = /^\p{L}[\p{L} .'\-]{1,59}$/u;
        if (!namePattern.test(values.last_name)) { setFieldError('reg_last_name', 'Enter your last name (2-60 letters).'); valid = false; }
        if (!namePattern.test(values.first_name)) { setFieldError('reg_first_name', 'Enter your first name (2-60 letters).'); valid = false; }
        if (!/^[A-Za-z0-9\-]{3,30}$/.test(values.student_id)) { setFieldError('reg_student_id', 'Letters, numbers and dashes only (3-30 characters).'); valid = false; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) { setFieldError('reg_email', 'Enter a valid email address.'); valid = false; }
        if (values.course_year === '') { setFieldError('reg_course_year', 'Course and year level is required.'); valid = false; }
        if (values.password.length < 8) { setFieldError('reg_password', 'Password must be at least 8 characters.'); valid = false; }
        if (values.password !== values.confirm_password) { setFieldError('reg_confirm_password', 'Passwords do not match.'); valid = false; }

        if (!valid) {
            showAlert('registerAlert', 'Please fix the highlighted fields.', 'error');
            return;
        }

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        const result = await postForm('php/register.php', values);
        button.disabled = false;

        if (result.success) {
            form.reset();
            hideAlert('registerAlert');
            showToast(result.message, 'success');
            goTo('login');
            showAlert('loginAlert', result.message, 'success');
        } else {
            showAlert('registerAlert', result.message, 'error');
            showToast(result.message, 'error');
        }
    });
}

/** Show "You have been logged out" after logout.php sends the user back. */
function showLoginMessage() {
    if (new URLSearchParams(window.location.search).get('logged_out')) {
        showAlert('loginAlert', 'You have been logged out.', 'info');
        // Remove ?logged_out=1 so the message does not come back.
        history.replaceState(null, '', window.location.pathname + '#login');
    }
}

function setupLoginForm() {
    const form = document.getElementById('loginForm');

    form.addEventListener('submit', async event => {
        event.preventDefault();
        clearFieldErrors(form);

        const identifier = document.getElementById('login_identifier').value.trim();
        const password = document.getElementById('login_password').value;

        let valid = true;
        if (identifier === '') { setFieldError('login_identifier', 'Enter your email or Student ID.'); valid = false; }
        if (password === '') { setFieldError('login_password', 'Enter your password.'); valid = false; }
        if (!valid) return;

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        const result = await postForm('php/login.php', { identifier, password });
        button.disabled = false;

        if (result.success) {
            form.reset();
            hideAlert('loginAlert');
            goTo(result.redirect);      // "admin" or "dashboard"
        } else {
            showAlert('loginAlert', result.message, 'error');
            showToast(result.message, 'error');
        }
    });
}

/* ---------------------------------------------------------------------
   5. SUBMIT / EDIT FEEDBACK FORM
   The same view is used for creating (#submit) and editing (#submit/5).
   --------------------------------------------------------------------- */
let editingId = '';   // empty = creating a new record

async function prepareFeedbackForm(idFromAddress) {
    const form = document.getElementById('feedbackForm');
    const counter = document.getElementById('charCount');

    // Start with a clean form every time the view opens.
    form.reset();
    form.style.display = '';
    clearFieldErrors(form);
    hideAlert('feedbackAlert');
    counter.textContent = '0 / 2000';
    editingId = idFromAddress;

    if (!editingId) {
        document.getElementById('formHeading').textContent = 'New submission';
        document.getElementById('submitBtn').textContent = 'Submit';
        return;
    }

    // Edit mode: load the existing record.
    document.getElementById('formHeading').textContent = 'Edit your submission #' + editingId;
    document.getElementById('submitBtn').textContent = 'Save Changes';

    const result = await api('php/read.php?id=' + encodeURIComponent(editingId));
    if (!result.success || result.records.length === 0) {
        showAlert('feedbackAlert', 'Submission not found.', 'error');
        form.style.display = 'none';
        return;
    }
    const record = result.records[0];
    if (record.status !== 'Pending') {
        showAlert('feedbackAlert', 'Only submissions with the status "Pending" can be edited.', 'error');
        form.style.display = 'none';
        return;
    }
    document.getElementById('fb_title').value = record.title;
    document.getElementById('fb_type').value = record.type;
    document.getElementById('fb_category').value = record.category;
    document.getElementById('fb_description').value = record.description;
    counter.textContent = record.description.length + ' / 2000';
}

function setupFeedbackForm() {
    const form = document.getElementById('feedbackForm');
    const description = document.getElementById('fb_description');

    // Live character counter.
    description.addEventListener('input', () => {
        document.getElementById('charCount').textContent = description.value.length + ' / 2000';
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        clearFieldErrors(form);

        const values = {
            title: document.getElementById('fb_title').value.trim(),
            type: document.getElementById('fb_type').value,
            category: document.getElementById('fb_category').value,
            description: description.value.trim(),
        };

        // ---- Client-side validation ----
        let valid = true;
        if (values.title.length < 5 || values.title.length > 150) { setFieldError('fb_title', 'Title must be 5 to 150 characters.'); valid = false; }
        if (values.type === '') { setFieldError('fb_type', 'Choose a type.'); valid = false; }
        if (values.category === '') { setFieldError('fb_category', 'Choose a category.'); valid = false; }
        if (values.description.length < 10 || values.description.length > 2000) { setFieldError('fb_description', 'Description must be 10 to 2000 characters.'); valid = false; }
        if (!valid) {
            showAlert('feedbackAlert', 'Please fix the highlighted fields.', 'error');
            return;
        }

        let url = 'php/create.php';
        if (editingId) {
            url = 'php/update.php';
            values.id = editingId;
        }

        const button = document.getElementById('submitBtn');
        button.disabled = true;
        const result = await postForm(url, values);
        button.disabled = false;

        if (result.success) {
            showToast(result.message, 'success');
            goTo('submissions');
        } else {
            showAlert('feedbackAlert', result.message, 'error');
            showToast(result.message, 'error');
        }
    });
}

/* ---------------------------------------------------------------------
   6. STUDENT DASHBOARD AND MY SUBMISSIONS
   --------------------------------------------------------------------- */
async function loadStudentDashboard() {
    document.getElementById('welcomeName').textContent = currentUser.first_name;

    const result = await api('php/stats.php');
    if (!result.success) {
        showToast(result.message, 'error');
        return;
    }
    document.getElementById('statTotal').textContent = result.stats.total;
    document.getElementById('statPending').textContent = result.stats.pending;
    document.getElementById('statReview').textContent = result.stats.under_review;
    document.getElementById('statResolved').textContent = result.stats.resolved;
}

async function loadMySubmissions() {
    const tbody = document.getElementById('submissionsBody');
    const result = await api('php/read.php');

    if (!result.success) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">' + escapeHtml(result.message) + '</td></tr>';
        return;
    }
    if (result.records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">You have not submitted anything yet. <a href="#submit">Submit your first one</a>.</td></tr>';
        return;
    }

    tbody.innerHTML = result.records.map(r => {
        // Edit is only offered while the status is Pending.
        const editButton = r.status === 'Pending'
            ? '<a class="btn btn-light btn-sm" href="#submit/' + r.id + '">✏️ Edit</a>'
            : '';
        return '<tr>' +
            '<td>#' + r.id + '</td>' +
            '<td>' + escapeHtml(r.title) + '</td>' +
            '<td>' + typeBadge(r.type) + '</td>' +
            '<td>' + escapeHtml(r.category) + '</td>' +
            '<td class="desc">' + escapeHtml(r.description) + '</td>' +
            '<td>' + formatDate(r.created_at) + '</td>' +
            '<td>' + statusBadge(r.status) + '</td>' +
            replyCell(r) +
            '<td class="actions">' + editButton +
            '<button class="btn btn-danger btn-sm" data-delete="' + r.id + '" data-title="' + escapeHtml(r.title) + '">🗑️ Delete</button></td>' +
            '</tr>';
    }).join('');
}

/** The "Admin Response" cell of the student table. */
function replyCell(r) {
    if (!r.admin_reply) {
        return '<td class="admin-reply none">No response yet</td>';
    }
    return '<td class="admin-reply">' + escapeHtml(r.admin_reply) +
        (r.replied_at ? '<small>Replied ' + formatDate(r.replied_at) + '</small>' : '') + '</td>';
}

function setupMySubmissions() {
    // One click listener for every Delete button (event delegation).
    document.getElementById('submissionsBody').addEventListener('click', async event => {
        const button = event.target.closest('[data-delete]');
        if (!button) return;

        const id = button.dataset.delete;
        if (!confirm('Delete submission #' + id + ' "' + button.dataset.title + '"?\nThis cannot be undone.')) return;

        button.disabled = true;
        const result = await postForm('php/delete.php', { id });
        showToast(result.message, result.success ? 'success' : 'error');
        loadMySubmissions();
    });
}

/* ---------------------------------------------------------------------
   7. ADMIN DASHBOARD
   --------------------------------------------------------------------- */
let adminRecords = [];   // the rows currently shown (used by the details pop-up)
let detailsId = null;    // id of the submission open in the details pop-up
const STATUS_LIST = ['Pending', 'Under Review', 'Resolved', 'Rejected'];

async function loadAdminStats() {
    const result = await api('php/stats.php');
    if (!result.success) return;
    const s = result.stats;
    document.getElementById('adminStudents').textContent = s.students;
    document.getElementById('adminFeedback').textContent = s.feedback;
    document.getElementById('adminComplaints').textContent = s.complaints;
    document.getElementById('adminPending').textContent = s.pending;
    document.getElementById('adminReview').textContent = s.under_review;
    document.getElementById('adminResolved').textContent = s.resolved;
}

/** Load the submissions table using the current search and filters. */
async function loadAdminSubmissions() {
    const tbody = document.getElementById('adminBody');
    const params = new URLSearchParams({
        search: document.getElementById('searchInput').value.trim(),
        type: document.getElementById('filterType').value,
        category: document.getElementById('filterCategory').value,
        status: document.getElementById('filterStatus').value,
    });
    const result = await api('php/read.php?' + params.toString());

    if (!result.success) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">' + escapeHtml(result.message) + '</td></tr>';
        return;
    }
    adminRecords = result.records;

    if (adminRecords.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No submissions match your search.</td></tr>';
        return;
    }

    tbody.innerHTML = adminRecords.map(r => {
        const options = STATUS_LIST.map(s =>
            '<option value="' + s + '"' + (s === r.status ? ' selected' : '') + '>' + s + '</option>'
        ).join('');
        return '<tr>' +
            '<td>#' + r.id + '</td>' +
            '<td>' + escapeHtml(r.full_name) + '<br><small>' + escapeHtml(r.student_id) + '</small></td>' +
            '<td>' + escapeHtml(r.title) + '</td>' +
            '<td>' + typeBadge(r.type) + '</td>' +
            '<td>' + escapeHtml(r.category) + '</td>' +
            '<td>' + formatDate(r.created_at) + '</td>' +
            '<td>' + statusBadge(r.status) + '</td>' +
            '<td class="actions"><select data-status-for="' + r.id + '" aria-label="Change status">' + options + '</select></td>' +
            '<td class="actions">' +
            '<button class="btn btn-light btn-sm" data-view="' + r.id + '">👁️ View</button>' +
            '<button class="btn btn-danger btn-sm" data-delete="' + r.id + '" data-title="' + escapeHtml(r.title) + '">🗑️ Delete</button>' +
            '</td></tr>';
    }).join('');
}

function loadAdminDashboard() {
    loadAdminStats();
    loadAdminSubmissions();
}

function detailRow(label, value) {
    return '<div class="detail-row"><div class="label">' + escapeHtml(label) + '</div><div class="value">' + escapeHtml(value) + '</div></div>';
}

function openDetails(id) {
    const r = adminRecords.find(item => String(item.id) === String(id));
    if (!r) return;
    document.getElementById('detailsContent').innerHTML =
        detailRow('Submission ID', '#' + r.id) +
        detailRow('Submitted by', r.full_name + ' (' + r.student_id + ')') +
        detailRow('Title', r.title) +
        detailRow('Type', r.type) +
        detailRow('Category', r.category) +
        detailRow('Status', r.status) +
        detailRow('Date submitted', r.created_at) +
        detailRow('Last updated', r.updated_at) +
        detailRow('Description', r.description);

    // Fill the response form.
    detailsId = r.id;
    document.getElementById('reply_status').value = r.status;
    document.getElementById('reply_text').value = r.admin_reply || '';
    updateReplyUi();
    hideAlert('replyAlert');
    setFieldError('reply_text', '');
    document.getElementById('detailsModal').classList.add('open');
}

/** Show the character counter and mark the reply as required for "Rejected". */
function updateReplyUi() {
    const text = document.getElementById('reply_text');
    const rejected = document.getElementById('reply_status').value === 'Rejected';
    document.getElementById('replyCount').textContent = text.value.length + ' / 1000';
    document.getElementById('replyRequired').textContent = rejected ? '(required when rejecting)' : '(optional)';
}

/** Save status + reply from the pop-up. */
async function saveReply() {
    const status = document.getElementById('reply_status').value;
    const reply = document.getElementById('reply_text').value.trim();
    setFieldError('reply_text', '');
    hideAlert('replyAlert');

    if (status === 'Rejected' && reply === '') {
        setFieldError('reply_text', 'Please explain why this is rejected.');
        return;
    }

    const button = document.getElementById('saveReply');
    button.disabled = true;
    const result = await postForm('php/update-status.php', { id: detailsId, status, reply });
    button.disabled = false;

    if (result.success) {
        showToast(result.message, 'success');
        document.getElementById('detailsModal').classList.remove('open');
        loadAdminDashboard();
    } else {
        showAlert('replyAlert', result.message, 'error');
    }
}

function setupAdminDashboard() {
    const tbody = document.getElementById('adminBody');
    const searchInput = document.getElementById('searchInput');
    const filters = [
        document.getElementById('filterType'),
        document.getElementById('filterCategory'),
        document.getElementById('filterStatus'),
    ];
    const modal = document.getElementById('detailsModal');

    // Search: wait until the admin stops typing, then reload.
    let searchTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(loadAdminSubmissions, 300);
    });
    filters.forEach(el => el.addEventListener('change', loadAdminSubmissions));
    document.getElementById('clearFilters').addEventListener('click', () => {
        searchInput.value = '';
        filters.forEach(el => (el.value = ''));
        loadAdminSubmissions();
    });

    // View and Delete buttons.
    tbody.addEventListener('click', async event => {
        const viewButton = event.target.closest('[data-view]');
        if (viewButton) {
            openDetails(viewButton.dataset.view);
            return;
        }

        const deleteButton = event.target.closest('[data-delete]');
        if (deleteButton) {
            const id = deleteButton.dataset.delete;
            if (!confirm('Delete submission #' + id + ' "' + deleteButton.dataset.title + '"?\nThis cannot be undone.')) return;

            deleteButton.disabled = true;
            const result = await postForm('php/delete.php', { id });
            showToast(result.message, result.success ? 'success' : 'error');
            loadAdminDashboard();
        }
    });

    // Status drop-down.
    tbody.addEventListener('change', async event => {
        const select = event.target.closest('[data-status-for]');
        if (!select) return;

        // Resolved / Rejected: open the pop-up so the admin can explain the decision.
        // (Nothing is saved until "Save Response" is clicked.)
        if (select.value === 'Resolved' || select.value === 'Rejected') {
            const chosen = select.value;
            openDetails(select.dataset.statusFor);
            document.getElementById('reply_status').value = chosen;
            updateReplyUi();
            document.getElementById('reply_text').focus();
            loadAdminSubmissions();   // put the drop-down back until the reply is saved
            return;
        }

        const result = await postForm('php/update-status.php', { id: select.dataset.statusFor, status: select.value });
        showToast(result.message, result.success ? 'success' : 'error');
        loadAdminDashboard();
    });

    // Reply form inside the pop-up.
    document.getElementById('reply_text').addEventListener('input', updateReplyUi);
    document.getElementById('reply_status').addEventListener('change', updateReplyUi);
    document.getElementById('saveReply').addEventListener('click', saveReply);

    // Close the details pop-up.
    document.getElementById('closeModal').addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', event => { if (event.target === modal) modal.classList.remove('open'); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') modal.classList.remove('open'); });
}

/* ---------------------------------------------------------------------
   8. START-UP: attach all listeners once, then show the first view
   --------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
    setupSidebar();
    setupPasswordToggles();
    setupRegisterForm();
    setupLoginForm();
    setupFeedbackForm();
    setupMySubmissions();
    setupAdminDashboard();

    window.addEventListener('hashchange', route);   // runs when the # changes
    route();                                        // show the first view
});

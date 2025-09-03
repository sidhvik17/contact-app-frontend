document.addEventListener('DOMContentLoaded', () => {

    let allContacts = [];
    let currentView = 'dashboard';

    const body = document.body;
    const sidebar = document.querySelector('.sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const contactModal = document.getElementById('contact-modal');
    const deleteModal = document.getElementById('delete-confirm-modal');
    const showModalBtn = document.getElementById('show-modal-btn');
    const contactForm = document.getElementById('contact-form');
    const contentWrapper = document.querySelector('.content-wrapper');
    const searchBar = document.getElementById('search-bar');
    const navLinks = document.querySelectorAll('.nav-link');
    const menuToggle = document.getElementById('menu-toggle');
    const themeToggle = document.getElementById('theme-toggle');
    const toastContainer = document.getElementById('toast-container');

    const API_URL = 'http://localhost:8080/api/contacts';
    const colors = ['#f87171', '#fb923c', '#fbbf24', '#a3e635', '#4ade80', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6'];

    function init() {
        setupEventListeners();
        applySavedTheme();
        fetchContacts();
    }

    function setupEventListeners() {
        sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('collapsed'));
        showModalBtn.addEventListener('click', openAddModal);
        contactModal.querySelector('.close-btn').addEventListener('click', () => contactModal.style.display = 'none');
        contactForm.addEventListener('submit', handleFormSubmit);
        searchBar.addEventListener('input', renderCurrentView);
        menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
        themeToggle.addEventListener('change', toggleTheme);
        navLinks.forEach(link => link.addEventListener('click', handleNavClick));
        window.addEventListener('click', (e) => {
            if (e.target === contactModal || e.target === deleteModal) {
                closeAllModals();
            }
        });
    }

    function applySavedTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        if (savedTheme === 'dark') {
            body.classList.add('dark-theme');
            themeToggle.checked = true;
        }
    }
    function toggleTheme() {
        body.classList.toggle('dark-theme');
        const theme = body.classList.contains('dark-theme') ? 'dark' : 'light';
        localStorage.setItem('theme', theme);
    }

    function closeAllModals() {
        contactModal.style.display = 'none';
        deleteModal.style.display = 'none';
    }
    function openAddModal() {
        contactForm.reset();
        document.getElementById('contact-id').value = '';
        document.getElementById('modal-title').textContent = 'Create Contact';
        updateProfilePicPreview();
        contactModal.style.display = 'flex';
    }
    function openEditModal(contact) {
        contactForm.reset();
        document.getElementById('modal-title').textContent = 'Edit Contact';
        document.getElementById('contact-id').value = contact.id;
        document.getElementById('name-input').value = contact.name;
        document.getElementById('phone-input').value = contact.phoneNumber;
        document.getElementById('profile-image-url').value = contact.profileImageUrl || '';
        updateProfilePicPreview(contact);
        contactModal.style.display = 'flex';
    }
    document.getElementById('profile-image-url').addEventListener('input', () => updateProfilePicPreview());
    function updateProfilePicPreview(contact = null) {
        const url = document.getElementById('profile-image-url').value;
        const preview = document.getElementById('profile-pic-preview');
        if (url) {
            preview.style.backgroundImage = `url(${url})`;
            preview.innerHTML = '';
        } else {
            preview.style.backgroundImage = 'none';
            if (contact) {
                const initial = contact.name.charAt(0).toUpperCase();
                const bgColor = colors[Math.abs(contact.id % colors.length)];
                preview.style.backgroundColor = bgColor;
                preview.innerHTML = initial;
            } else {
                 preview.style.backgroundColor = 'transparent';
                 preview.innerHTML = '<i class="fas fa-user"></i>';
            }
        }
    }

    async function fetchContacts() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('Network response was not ok');
            allContacts = await response.json();
            renderCurrentView();
        } catch (error) {
            console.error('Failed to fetch contacts:', error);
            showToast('Could not connect to server.', 'error');
        }
    }

    function renderCurrentView() {
        document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
        const currentPage = document.getElementById(currentView);
        if (currentPage) currentPage.classList.add('active');

        if (currentView === 'dashboard') {
            updateDashboard();
        } else if (currentView !== 'settings') {
            renderContactsList();
        }
    }

    function renderContactsList() {
        const searchTerm = searchBar.value.toLowerCase();
        let filteredContacts = allContacts;

        if (currentView === 'favorites') {
            filteredContacts = allContacts.filter(c => c.favorite);
        }

        if (searchTerm) {
            filteredContacts = filteredContacts.filter(c =>
                c.name.toLowerCase().includes(searchTerm) ||
                c.phoneNumber.toLowerCase().includes(searchTerm)
            );
        }

        const container = document.getElementById(currentView);
        container.innerHTML = `<h2>${document.querySelector(`.nav-link[data-tab="${currentView}"] .link-text`).textContent.trim()}</h2>`;
        const list = document.createElement('div');
        list.className = 'contact-list';

        if (filteredContacts.length === 0) {
            list.innerHTML = `<p class="empty-list-message">No contacts found.</p>`;
        } else {
            filteredContacts
                .sort((a, b) => a.name.localeCompare(b.name))
                .forEach(contact => list.appendChild(createContactCard(contact, searchTerm)));
        }
        container.appendChild(list);
    }

    function createContactCard(contact, searchTerm) {
        const card = document.createElement('div');
        card.className = 'contact-card';
        card.dataset.contactId = contact.id;
        const initial = contact.name.charAt(0).toUpperCase();
        const bgColor = colors[Math.abs(contact.id % colors.length)];
        const profileImageStyle = contact.profileImageUrl ? `background-image: url(${contact.profileImageUrl})` : `background-color: ${bgColor}`;

        const highlight = (text, term) => term ? text.replace(new RegExp(term, 'gi'), match => `<span class="search-highlight">${match}</span>`) : text;

        card.innerHTML = `
            <div class="profile-icon" style="${profileImageStyle}">${!contact.profileImageUrl ? initial : ''}</div>
            <div class="contact-info">
                <p class="name">${highlight(contact.name, searchTerm)}</p>
                <p class="phone">${highlight(contact.phoneNumber, searchTerm)}</p>
            </div>
            <div class="contact-actions">
                <button class="favorite-btn ${contact.favorite ? 'is-favorite' : ''}" title="Favorite"><i class="fas fa-star"></i></button>
                <button class="edit-btn" title="Edit"><i class="fas fa-pen"></i></button>
                <button class="delete-btn" title="Delete"><i class="fas fa-trash-alt"></i></button>
            </div>
        `;

        card.querySelector('.favorite-btn').addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(contact.id, !contact.favorite); });
        card.querySelector('.edit-btn').addEventListener('click', (e) => { e.stopPropagation(); openEditModal(contact); });
        card.querySelector('.delete-btn').addEventListener('click', (e) => { e.stopPropagation(); promptForDelete(contact.id); });

        return card;
    }

    function updateDashboard() {
        const dashboard = document.getElementById('dashboard');
        dashboard.innerHTML = `
            <h2>Dashboard</h2>
            <div class="stats-grid">
                <div class="stat-card" data-tab="all-contacts"><i class="fas fa-address-book"></i><div class="stat-info"><span class="stat-value">${allContacts.length}</span><span class="stat-label">Total Contacts</span></div></div>
                <div class="stat-card" data-tab="favorites"><i class="fas fa-star"></i><div class="stat-info"><span class="stat-value">${allContacts.filter(c => c.favorite).length}</span><span class="stat-label">Favorites</span></div></div>
            </div>`;
        dashboard.querySelectorAll('.stat-card').forEach(card => card.addEventListener('click', () => handleNavClick({ currentTarget: document.querySelector(`.nav-link[data-tab="${card.dataset.tab}"]`), preventDefault: () => {} })));
    }

    function handleNavClick(e) {
        e.preventDefault();
        currentView = e.currentTarget.dataset.tab;
        navLinks.forEach(nav => nav.classList.remove('active'));
        e.currentTarget.classList.add('active');
        sidebar.classList.remove('open');
        renderCurrentView();
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('contact-id').value;
        const contactData = {
            name: document.getElementById('name-input').value.trim(),
            phoneNumber: document.getElementById('phone-input').value.trim(),
            profileImageUrl: document.getElementById('profile-image-url').value.trim()
        };
        const url = id ? `${API_URL}/${id}` : API_URL;
        const method = id ? 'PUT' : 'POST';
        await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(contactData) });
        closeAllModals();
        showToast(`Contact ${id ? 'updated' : 'created'} successfully!`, 'success');
        fetchContacts();
    }

    async function toggleFavorite(id, makeFavorite) {
        await fetch(`${API_URL}/${id}/favorite`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(makeFavorite) });
        showToast('Favorite status updated!', 'success');
        fetchContacts();
    }

    function promptForDelete(id) {
        deleteModal.style.display = 'flex';
        const confirmBtn = document.getElementById('confirm-delete-btn');
        const cancelBtn = document.getElementById('cancel-delete-btn');
        const confirmHandler = async () => {
            await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
            closeAllModals();
            showToast('Contact deleted.', 'success');
            fetchContacts();
        };
        confirmBtn.addEventListener('click', confirmHandler, { once: true });
        cancelBtn.addEventListener('click', () => closeAllModals(), { once: true });
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    init();
});
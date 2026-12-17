// Global State
let userRole = "visitor";
let usersData = [];
let emailsData = [];

// ================= AUTHENTICATION CHECK =================
async function checkAuth() {
    console.log("--> Checking session authentication via /check-auth...");
    try {
        const response = await fetch("/api/check-auth", {
            method: 'GET',
            credentials: 'include'
        });

        if (response.ok) {
            const data = await response.json();
            userRole = data.role;
            console.log("Session valid. User role:", userRole);
            return userRole;
        } else {
            console.log("User not logged in or session expired.");
            userRole = "visitor";
            return null;
        }
    } catch (error) {
        console.error("Auth check failed:", error);
        userRole = "visitor";
        return null;
    }
}

// ================= LOGIN HANDLER =================
async function handleLogin(event) {
    event.preventDefault();
    console.log("--> Login form submitted");

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const alertBox = document.getElementById('loginAlert');
    const submitBtn = document.getElementById('loginSubmitBtn');

    const email = emailInput?.value.trim();
    const password = passwordInput?.value.trim();

    // Matching validation from main site
    if (!email || !password) {
        showLoginError('Minden mező kitöltése kötelező!');
        return;
    }

    if (password.length < 8) {
        showLoginError("A jelszónak legalább 8 karakternek kell lennie!");
        return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (alertBox) alertBox.classList.add('hidden');

    try {
        const response = await fetch("/api/login", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            credentials: 'include'
        });

        const result = await response.json();

        if (response.ok) {
            console.log("Login successful. Role:", result.role);
            userRole = result.role;

            if (userRole === 'admin') {
                // Hide modal and load dashboard data
                document.getElementById('loginModalOverlay')?.classList.add('hidden');
                await initDashboard();
            } else {
                showLoginError("Nincs adminisztrátori jogosultsága!");
            }
        } else {
            showLoginError(result.message || "Hibás email vagy jelszó!");
        }
    } catch (error) {
        console.error("Error during login:", error);
        showLoginError("Hálózati hiba történt. Próbálja újra később!");
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}

function showLoginError(message) {
    const alertBox = document.getElementById('loginAlert');
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.classList.remove('hidden');
}

// ================= API FETCHERS =================
async function getUsers() {
    console.log("--> Fetching /users...");
    try {
        const response = await fetch("/api/users", { 
            method: 'GET', 
            credentials: 'include' 
        });

        if (response.ok) {
            const data = await response.json();
            console.log("Users fetched:", data);
            return data;
        } else {
            console.warn("/users response error status:", response.status);
            return [];
        }
    } catch (error) {
        console.error("Error fetching /users:", error);
        return [];
    }
}

async function getEmailRequests() {
    console.log("--> Fetching /emailrequests...");
    try {
        const response = await fetch("/api/emailrequests", { 
            method: 'GET', 
            credentials: 'include' 
        });

        if (response.ok) {
            const data = await response.json();
            console.log("Email requests fetched:", data);
            return data;
        } else {
            console.warn("/emailrequests response error status:", response.status);
            return [];
        }
    } catch (error) {
        console.error("Error fetching /emailrequests:", error);
        return [];
    }
}

// ================= RENDERERS =================
function renderUsers(data = []) {
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-gray-400">Nincs megjeleníthető adat.</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map(u => `
        <tr class="hover:bg-gray-50 transition-colors">
            <td class="px-6 py-4 font-mono text-gray-500">#${u.id}</td>
            <td class="px-6 py-4 font-semibold text-gray-900">${u.name || 'N/A'}</td>
            <td class="px-6 py-4 text-gray-600">${u.email}</td>
            <td class="px-6 py-4">
                <span class="px-2.5 py-1 text-xs font-semibold rounded-full ${
                    u.role === 'admin' ? 'bg-red-50 text-red-700 border border-red-200' :
                    u.role === 'member' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                    'bg-green-50 text-green-700 border border-green-200'
                }">${u.role}</span>
            </td>
            <td class="px-6 py-4">
                <button onclick="openEditUserModal(${u.id})" class="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded text-sm font-semibold transition-colors">
                    Szerkesztés
                </button>
            </td>
        </tr>
    `).join('');
}

// ================= EDIT USER MODAL FUNCTIONS =================

function openEditUserModal(userId) {
    // Megkeressük a felhasználót a lokális tömbben
    const user = usersData.find(u => u.id == userId);
    if (!user) return;

    // Adatok betöltése az űrlapba
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUserName').value = user.name || '';
    document.getElementById('editUserEmail').value = user.email || '';
    document.getElementById('editUserRole').value = user.role || 'visitor';

    // Hibüzenet elrejtése ha korábban volt
    const alertBox = document.getElementById('editUserAlert');
    if (alertBox) alertBox.classList.add('hidden');

    // Modal megjelenítése
    document.getElementById('editUserModalOverlay')?.classList.remove('hidden');
}

function closeEditUserModal() {
    document.getElementById('editUserModalOverlay')?.classList.add('hidden');
}

async function handleUpdateUser(event) {
    event.preventDefault();

    const id = document.getElementById('editUserId').value;
    const name = document.getElementById('editUserName').value.trim();
    const email = document.getElementById('editUserEmail').value.trim();
    const role = document.getElementById('editUserRole').value;
    
    const submitBtn = document.getElementById('editUserSubmitBtn');
    const alertBox = document.getElementById('editUserAlert');

    if (!name || !email) {
        if (alertBox) {
            alertBox.textContent = "Minden mező kitöltése kötelező!";
            alertBox.classList.remove('hidden');
        }
        return;
    }

    if (submitBtn) submitBtn.disabled = true;

    try {
        const response = await fetch(`/api/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, role }),
            credentials: 'include'
        });

        const result = await response.json();

        if (response.ok) {
            // Megkeressük és frissítjük a lokális usersData tömböt
            const index = usersData.findIndex(u => u.id == id);
            if (index !== -1) {
                usersData[index] = { ...usersData[index], name, email, role };
            }

            // Újra szűrjük és rendereljük a táblázatot
            filterUsers();
            closeEditUserModal();

            if (typeof ShowAlert === 'function') {
                ShowAlert("Felhasználó adatai sikeresen frissítve!");
            }
        } else {
            if (alertBox) {
                alertBox.textContent = result.message || "Hiba történt a frissítés során.";
                alertBox.classList.remove('hidden');
            }
        }
    } catch (error) {
        console.error("Hiba a felhasználó frissítésekor:", error);
        if (alertBox) {
            alertBox.textContent = "Hálózati hiba történt.";
            alertBox.classList.remove('hidden');
        }
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
}
async function handleDeleteUser() {
    const userId = document.getElementById('editUserId')?.value;
    const alertBox = document.getElementById('editUserAlert');
    const deleteBtn = document.getElementById('deleteUserBtn');
    const submitBtn = document.getElementById('editUserSubmitBtn');

    if (!userId) {
        if (alertBox) {
            alertBox.textContent = 'Hiányzó felhasználó azonosító!';
            alertBox.classList.remove('hidden');
        }
        return;
    }

    if (!confirm('Biztosan törölni szeretnéd ezt a felhasználót?')) {
        return;
    }

    if (alertBox) {
        alertBox.textContent = '';
        alertBox.classList.add('hidden');
    }
    if (deleteBtn) deleteBtn.disabled = true;
    if (submitBtn) submitBtn.disabled = true;

    try {
        const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            if (alertBox) {
                alertBox.textContent = data.message || 'Hiba történt a törlés során!';
                alertBox.classList.remove('hidden');
            }
            return;
        }

        if (typeof closeEditUserModal === 'function') {
            closeEditUserModal();
        }
        if (typeof loadUsers === 'function') {
            await loadUsers();
        } else {
            location.reload();
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        if (alertBox) {
            alertBox.textContent = 'Hálózati hiba történt a törlés során!';
            alertBox.classList.remove('hidden');
        }
    } finally {
        if (deleteBtn) deleteBtn.disabled = false;
        if (submitBtn) submitBtn.disabled = false;
    }
}
// Módosított renderEmails törlés gombbal (colspan frissítve 3-ra)
function renderEmails(data = []) {
    const tbody = document.getElementById('email-tbody');
    if (!tbody) return;

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="px-6 py-4 text-center text-gray-400">Nincs megjeleníthető adat.</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map(e => `
        <tr class="hover:bg-gray-50 transition-colors">
            <td class="px-6 py-4 font-semibold text-gray-900">${e.name || '<span class="text-gray-400 italic">Nincs név</span>'}</td>
            <td class="px-6 py-4 text-indigo-600 font-mono">${e.email}</td>
            <td class="px-6 py-4">
                <button onclick="deleteEmailRequest(${e.id})" class="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded text-sm font-semibold transition-colors">
                    Törlés
                </button>
            </td>
        </tr>
    `).join('');
}

// Törlés gomb kezelője
async function deleteEmailRequest(id) {
    if (!confirm("Biztosan törölni szeretnéd ezt a feliratkozót?")) {
        return;
    }

    try {
        const response = await fetch(`/api/emailrequests/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const result = await response.json();

        if (response.ok) {
            // Eltávolítjuk a törölt elemet a lokális emailsData tömbből
            emailsData = emailsData.filter(e => e.id !== id);

            // Újrarendereljük a táblázatot
            filterEmails();

            if (typeof ShowAlert === 'function') {
                ShowAlert("Feliratkozó sikeresen törölve!");
            }
        } else {
            alert(result.message || "Hiba történt a törlés során.");
        }
    } catch (error) {
        console.error("Hiba a törlésnél:", error);
        alert("Hálózati hiba történt a törlés során.");
    }
}

// ================= FILTER MECHANICS =================
function filterUsers() {
    const search = document.getElementById('user-search')?.value.toLowerCase() || "";
    const role = document.getElementById('user-role-filter')?.value || "";
    
    const filtered = usersData.filter(u => {
        const nameMatch = u.name ? u.name.toLowerCase().includes(search) : false;
        const emailMatch = u.email ? u.email.toLowerCase().includes(search) : false;
        const matchesRole = role === "" || u.role === role;
        return (nameMatch || emailMatch) && matchesRole;
    });

    renderUsers(filtered);
}

function resetUsers() {
    if (document.getElementById('user-search')) document.getElementById('user-search').value = "";
    if (document.getElementById('user-role-filter')) document.getElementById('user-role-filter').value = "";
    renderUsers(usersData);
}

function filterEmails() {
    const search = document.getElementById('email-search')?.value.toLowerCase() || "";
    const filtered = emailsData.filter(e => {
        const nameMatch = e.name ? e.name.toLowerCase().includes(search) : false;
        const emailMatch = e.email ? e.email.toLowerCase().includes(search) : false;
        return nameMatch || emailMatch;
    });

    renderEmails(filtered);
}

// ================= NAVIGATION =================
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('block');
    });

    const targetTab = document.getElementById(tabId);
    if (targetTab) {
        targetTab.classList.remove('hidden');
        targetTab.classList.add('block');
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('bg-indigo-700');
        btn.classList.add('hover:bg-indigo-500');
    });

    const activeBtn = document.getElementById('btn-' + tabId);
    if (activeBtn) {
        activeBtn.classList.add('bg-indigo-700');
        activeBtn.classList.remove('hover:bg-indigo-500');
    }
}

// ================= INITIALIZATION =================
async function initDashboard() {
    console.log("--> Loading Dashboard Data...");
    usersData = await getUsers();
    emailsData = await getEmailRequests();

    renderUsers(usersData);
    renderEmails(emailsData);
}

// Lifecycle startup: Check Auth first, then load UI accordingly
window.addEventListener('load', async function () {
    const role = await checkAuth();

    if (role === 'admin') {
        // User is authenticated as admin, hide modal & load tables
        document.getElementById('loginModalOverlay')?.classList.add('hidden');
        await initDashboard();
    } else {
        // User is not logged in or not admin, show modal
        document.getElementById('loginModalOverlay')?.classList.remove('hidden');
    }
});



async function LoadGmailEmails() {
    const textarea = document.getElementById('gmailFormattedOutput');
    const copyBtn = document.getElementById('copyGmailBtn');

    try {
        const response = await fetch('/api/emailrequests');
        if (!response.ok) throw new Error("Nem sikerült lekérni a címeket.");

        const data = await response.json();

        if (!data || data.length === 0) {
            textarea.value = "Nincsenek feliratkozók az adatbázisban.";
            copyBtn.style.display = 'none';
            return;
        }

        const formattedEmails = data.map(item => {
            const name = item.name ? item.name.trim() : '';
            const email = item.email ? item.email.trim() : '';
            return name ? `${name} <${email}>` : email;
        }).join(', ');

        textarea.value = formattedEmails;
        copyBtn.style.display = 'inline-block';

    } catch (error) {
        console.error("Hiba:", error);
        if (typeof ShowAlert === 'function') {
            ShowAlert("Hiba történt a címek betöltése során.");
        } else {
            alert("Hiba történt a címek betöltése során.");
        }
    }
}

function CopyGmailEmails() {
    const textarea = document.getElementById('gmailFormattedOutput');

    if (!textarea.value) return;

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(textarea.value).then(() => {
            if (typeof ShowAlert === 'function') ShowAlert("Címek másolva a vágólapra!");
            else alert("Címek másolva a vágólapra!");
        }).catch(err => {
            console.error('Másolási hiba:', err);
        });
    } else {
        textarea.select();
        document.execCommand('copy');
        if (typeof ShowAlert === 'function') ShowAlert("Címek másolva!");
        else alert("Címek másolva!");
    }
}

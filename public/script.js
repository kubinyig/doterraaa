
// =====================
// GLOBAL VARIABLES & DOM
// =====================
const PogoPage = document.getElementById('pogo-page');
const MainPage = document.getElementById('main-page');
const EduPage = document.getElementById('edu-page');
const ProfilePage = document.getElementById('profile-page');
const IconRow = document.getElementById('iconrow');
const VideosContainer = document.getElementById('edudatalist');
const RegLogDiv = document.getElementById('reglog');
const RegLogTitle = document.getElementById('reglogtitle');
const NameInput = document.getElementById('nameinput');
const EmailInput = document.getElementById('emailinput');
const PasswordInput = document.getElementById('passwordinput');
const PasswordConfirmInput = document.getElementById('passwordconfirminput');
const RegLogButton = document.getElementById('reglogbutton');

const Portrait1 = document.getElementsByClassName('portrait-1')[0];
if (Portrait1) Portrait1.name = "Timi";
const Portrait2 = document.getElementsByClassName('portrait-2')[0];
if (Portrait2) Portrait2.name = "Vivi";
const Portrait3 = document.getElementsByClassName('portrait-3')[0];
if (Portrait3) Portrait3.name = "Petra";
const Portrait4 = document.getElementsByClassName('portrait-4')[0];
if (Portrait4) Portrait4.name = "Adél";
const portraitTexts = {
    Timi: "Itt Timi bemutatkozása lesz.",
    Vivi: "Itt Vivi bemutatkozása lesz.",
    Petra: "Üdvözöllek az oldalon!   Petra vagyok, dōTERRA wellness tanácsadó.\nAkár az ajánlásomra érkeztél, akár csak most fedezted fel az oldalt, örülök, hogy benéztél! Kötelezettségek nélkül, személyes iTOVi méréssel és gyakorlatias tudásanyaggal támogatlak abban, hogy biztonságosan és tudatosan építsd be az esszenciális olajokat a mindennapjaidba. Írj bátran, ha segíthetek!",
    Adél: "Itt Adél bemutatkozása lesz."
};

const PopUpTitle = document.getElementById('popuptitle');
const PopUpButton = document.getElementById('popupbutton');
const PopUp = document.getElementById('popup');
const PopUpText = document.getElementById('popuptext');
let Role = "visitor"; // Unified variable name
let activeMode = null; // "reg", "log", or null
let isSubscribed = false;
let allEduData = []; // Declared missing array

let API_BASE_URL = ""
// =====================
// ALERT DIALOG
// =====================
function ShowAlert(text) {
    const dialog = document.getElementById('customAlert');
    const message = document.getElementById('alertMessage');
    if (dialog && message) {
        message.innerText = text;
        dialog.showModal();
    } else {
        alert(text);
    }
}

// =====================
// REGISTER & LOGIN HANDLER
// =====================

// Toggle input type between password and text
function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    const button = document.getElementById(btn);
    if (!input || !button) return;

    if (input.type === 'password') {
        input.type = 'text';
        if (btn) btn.innerText = '🙈';
    } else {
        input.type = 'password';
        if (btn) btn.innerText = '👁️';
    }
}

// Reset fields back to password mode and reset eye icons
function resetPasswordTypes() {
    if (PasswordInput) PasswordInput.type = 'password';
    if (PasswordConfirmInput) PasswordConfirmInput.type = 'password';

    document.querySelectorAll('.toggle-password-btn').forEach(btn => {
        btn.innerText = '👁️';
    });
}

async function RegLogClick(event) {
    if (event) event.preventDefault();

    const name = NameInput?.value.trim();
    const email = EmailInput?.value.trim();
    const password = PasswordInput?.value;
    const confirm = PasswordConfirmInput?.value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (activeMode === "reg") {
        showConfirmEye()
        if (!name || !email || !password || !confirm) {
            ShowAlert("Minden mezőt ki kell tölteni!");
            return;
        }
        if (!emailRegex.test(email)) {
            ShowAlert("Érvénytelen email formátum!");
            return;
        }
        if (password.length < 8) {
            ShowAlert("A jelszónak legalább 8 karakternek kell lennie!");
            return;
        }
        if (password !== confirm) {
            ShowAlert("A két jelszó nem egyezik meg!");
            return;
        }

        const userData = { name, email, password };

        try {
            const response = await fetch(`${API_BASE_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
                credentials: "include"
            });

            const result = await response.json();

            if (!response.ok) {
                ShowAlert("Ez az email cím már foglalt");
                return; // Stop execution on error
            }

            console.log("Register Response:", result.message, "role: ", result.role);
            ShowAlert("Sikeres Regisztráció!");
            closeRegLog();
            Role = result.role;

            if (result.token) {
                localStorage.setItem('token', result.token);
                RegLog("reg");
            }
            // Re-check auth state to refresh UI with the newly set cookie
            if (typeof initializeAuth === 'function') {
                await initializeAuth();
            }
        } catch (error) {
            console.error("Error during register:", error);
            ShowAlert("Hiba történt a regisztráció során!");
        }
    }
    else if (activeMode === 'log') {
        if (!email || !password) {
            ShowAlert("Minden mezőt ki kell tölteni!");
            return;
        }
        if (!emailRegex.test(email)) {
            ShowAlert("Érvénytelen email formátum!");
            return;
        }
        if (password.length < 8) {
            ShowAlert("A jelszónak legalább 8 karakternek kell lennie!");
            return;
        }

        const data = { email, password };

        try {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
                credentials: 'include'
            });

            const result = await response.json();

            if (!response.ok) {
                ShowAlert(result.message || "Hibás email vagy jelszó!");
                return; // Stop execution on error
            }

            console.log("Login successful. Role: ", result.role);
            Role = result.role;
            document.getElementsByClassName('logo')[0].style.backgroundImage = `url(menulogo.png)`
            document.getElementsByClassName('logo')[0].style.backgroundColor = `transparent`

            ShowAlert("Sikeres bejelentkezés!");
            closeRegLog();
        } catch (error) {
            console.error("Error during login:", error);
            ShowAlert("Hiba történt a bejelentkezés során!");
        }
    }
}
function hideConfirmEye() {
    const eyeBtn = document.getElementsByClassName('toggle-password-btn')[0];
    eyeBtn.style.display = 'none';
    eyeBtn.style.height = '0';
    eyeBtn.style.overflow = 'hidden';
    console.log(eyeBtn);
}
function showConfirmEye() {
    console.log("aaaaaaaaaaa");

    const eyeBtn = document.querySelector('#passwordConfirmWrapper .toggle-password-btn');
    eyeBtn.style.display = ''; // or '' to revert to its default stylesheet display
    eyeBtn.style.height = '';
    eyeBtn.style.overflow = '';
}
// =====================
// LOGOUT
// =====================
const logoutButton = document.getElementById('logoutbutton');
if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                credentials: 'include'
            });

            if (response.ok) {
                Role = "visitor";
                ShowMainPage();
                document.getElementsByClassName('logo')[0].style.backgroundColor = `var(--gold-soft)`
                document.getElementsByClassName('logo')[0].style.backgroundImage = `none`

                ShowAlert("Sikeres kijelentkezés");
                if (typeof showLoginUI === 'function') showLoginUI();
            } else {
                console.error("Logout failed on server");
            }
        } catch (error) {
            console.error("Error during logout request:", error);
        }
    });
}

// Show Profile Page & fetch user details

async function ShowProfilePage() {
    if (Role === "visitor") {
        ShowAlert("Csak bejelentkezett felhasználók férhetnek hozzá!");
        return;
    }

    if (MainPage) { MainPage.style.height = '0'; MainPage.style.overflow = 'hidden'; }
    if (PogoPage) { PogoPage.style.height = '0'; PogoPage.style.overflow = 'hidden'; }
    if (EduPage) { EduPage.style.height = '0'; EduPage.style.overflow = 'hidden'; }
    if (ItoviPage) {
        ItoviPage.style.display = 'none';
        ItoviPage.style.height = '0';
        ItoviPage.style.overflow = 'hidden';
    }
    if (ProfilePage) {
        ProfilePage.style.display = "block";
        ProfilePage.style.height = 'auto';
        ProfilePage.style.overflow = 'visible';
    }

    await LoadUserProfile();
}
const ItoviPage = document.getElementById('itovi-page');

async function ShowItoviPage() {
    if (Role === "member" || Role === "admin") {
        if (MainPage) { MainPage.style.height = '0'; MainPage.style.overflow = 'hidden'; }
        if (PogoPage) { PogoPage.style.height = '0'; PogoPage.style.overflow = 'hidden'; }
        if (EduPage) { EduPage.style.height = '0'; EduPage.style.overflow = 'hidden'; }
        if (ProfilePage) {
            ProfilePage.style.display = 'none';
            ProfilePage.style.height = '0';
            ProfilePage.style.overflow = 'hidden';
        }
        if (ItoviPage) {
            ItoviPage.style.display = 'block';
            ItoviPage.style.height = 'auto';
            ItoviPage.style.overflow = 'visible';
        }

        await LoadItoviData();
    } else {
        ShowAlert("Csak tagok férhetnek hozzá!");
    }
}

async function LoadItoviData() {
    const container = document.getElementById('itovi-page');
    if (!container) return;

    try {
        const response = await fetch(`${API_BASE_URL}/itovidata`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        container.innerHTML = data.html || '';
    } catch (err) {
        console.error('Error loading iTOVi data:', err);
        ShowAlert("Hiba történt az iTOVi tartalom betöltése során!");
    }
}

// Populate user info from session auth check
async function LoadUserProfile() {
    try {
        const response = await fetch(`/check-auth`, {
            method: 'GET',
            credentials: 'include'
        });
        const data = await response.json();
        console.log(data);

        if (data.loggedIn) {
            document.getElementById('profileName').innerText = data.name || "Nincs megadva";
            document.getElementById('profileEmail').innerText = data.email || "-";

            let roleszoveg = "Látogató";
            if (data.role === "member") roleszoveg = "Csapattag";
            else if (data.role === "admin") roleszoveg = "Admin";
            document.getElementById('profileRole').innerText = roleszoveg;

            document.getElementById('profileSubscribed').innerText = data.isSubscribed ? "Feliratkozva" : "Nincs feliratkozva";
        }
    } catch (error) {
        console.error("Hiba a profil betöltésekor:", error);
    }
}

// Password Change Handler
async function ChangePassword(event) {
    if (event) event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;

    if (newPassword.length < 8) {
        ShowAlert("A jelszónak legalább 8 karakternek kell lennie!");
        return;
    }

    if (newPassword !== confirmNewPassword) {
        ShowAlert("Az új jelszavak nem egyeznek meg!");
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/change-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword, newPassword }),
            credentials: 'include'
        });

        const result = await response.json();

        if (!response.ok) {
            ShowAlert(result.message || "Hiba történt a jelszómódosítás során!");
            return;
        }

        ShowAlert("Sikeres jelszómódosítás!");
        document.getElementById('changePasswordForm').reset();
        resetPasswordTypes();
    } catch (error) {
        console.error("Hiba a jelszó megváltoztatásakor:", error);
        ShowAlert("Hálózati hiba történt. Próbáld újra később!");
    }
}

// =====================
// PORTRAITS & POPUP
// =====================
PopUpButton?.addEventListener('click', () => {
    if (PopUp) PopUp.style.visibility = 'collapse';
});

function portraitHandler(index) {
    if (!PopUp || !PopUpTitle) return;
    PopUp.style.height = 'max-content';
    PopUp.style.overflow = 'visible';
    PopUp.style.visibility = 'visible';
    PopUpTitle.innerText = index;
    if (PopUpText) {
        PopUpText.innerText = portraitTexts[index] || "";
    }
}

Portrait1.addEventListener('click', () => portraitHandler(Portrait1.name));
Portrait2.addEventListener('click', () => portraitHandler(Portrait2.name));
Portrait3.addEventListener('click', () => portraitHandler(Portrait3.name));
Portrait4.addEventListener('click', () => portraitHandler(Portrait4.name));

// =====================
// MODAL UI CONTROL
// =====================
function Reg() { RegLog("reg"); }
function Log() { RegLog("log"); }

function RegLog(type) {
    if (activeMode === type) {
        closeRegLog();
        activeMode = null;
        return;
    }
    activeMode = type;
    showContainer();
    if (type === "reg") setRegister();
    else setLogin();
}

function closeRegLog() {
    if (!RegLogDiv) return;
    RegLogDiv.style.height = '0';
    RegLogDiv.style.padding = '0';
    RegLogDiv.style.overflow = 'hidden';
    RegLogDiv.style.background = 'transparent';
    RegLogDiv.style.opacity = '0';
}

function showContainer() {
    if (!RegLogDiv) return;
    RegLogDiv.style.height = 'max-content';
    RegLogDiv.style.padding = '1em';
    RegLogDiv.style.overflow = 'visible';
    RegLogDiv.style.background = 'var(--grad-cyan-purple-radial)';
    RegLogDiv.style.opacity = '1';
}

function setRegister() {
    if (RegLogTitle) {
        RegLogTitle.innerText = "Regisztráció";
        RegLogTitle.style.marginBottom = "0.7em";
    }
    if (RegLogButton) RegLogButton.innerText = "Regisztráció";
    if (PasswordInput) PasswordInput.style.marginBottom = "0.7em";
    showInput(NameInput);
    showInput(PasswordConfirmInput);
    showConfirmEye()
}

function setLogin() {
    if (RegLogTitle) {
        RegLogTitle.innerText = "Bejelentkezés";
        RegLogTitle.style.marginBottom = "0";
    }
    if (RegLogButton) RegLogButton.innerText = "Bejelentkezés";
    if (PasswordInput) PasswordInput.style.marginBottom = "0";
    hideInput(NameInput);
    hideInput(PasswordConfirmInput);
    hideConfirmEye()
}

function showInput(input) {
    if (!input) return;
    input.style.height = 'auto';
    input.style.padding = '0.2em';
    input.style.marginBottom = '0.7em';
    input.style.overflow = 'visible';
}

function hideInput(input) {
    if (!input) return;
    input.style.height = '0';
    input.style.padding = '0';
    input.style.marginBottom = '0';
    input.style.overflow = 'hidden';
}

// FIXED: Ignore clicks on custom alert dialogs so modal doesn't close on error
document.addEventListener('click', function (e) {
    const customAlert = document.getElementById('customAlert');

    if (
        RegLogDiv &&
        !RegLogDiv.contains(e.target) &&
        !e.target.closest('.reglog-toggle') &&
        !(customAlert && customAlert.contains(e.target))
    ) {
        closeRegLog();
        activeMode = null;
    }
});

// =====================
// PAGE NAVIGATION & AUTH INIT
// =====================
const icons = [
    { url: 'oil-image_01.jfif', index: 1 },
    { url: 'oil-image_02.jfif', index: 2 },
    { url: 'oil-image_03.jfif', index: 3 },
    { url: 'oil-image_04.jfif', index: 4 },
    { url: 'oil-image_01.jfif', index: 1 },
    { url: 'oil-image_02.jfif', index: 2 }
];

window.addEventListener('load', async function () {
    await initializeAuth();
    ShowMainPage();
    if (IconRow) {
        icons.forEach(element => {
            IconRow.innerHTML += `<div class="box round" onClick="ShowImage(${element.index})" style="background-image: url(${element.url});" title="Olaj ${element.index}"></div>`;
        });
    }
});

async function initializeAuth() {
    console.log("--> Munkamenet ellenőrzése...");
    try {
        const response = await fetch(`${API_BASE_URL}/check-auth`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (data.loggedIn) {
            Role = data.role; // FIXED: updated 'Role' instead of undeclared 'userRole'
            isSubscribed = data.isSubscribed || false;

            const newsletterSection = document.getElementById('newsletterSection');
            if (newsletterSection && isSubscribed) {
                newsletterSection.style.display = 'none';
            }

            console.log("Bejelentkezve:", data.email, "| Role:", Role, "| Feliratkozva:", isSubscribed);
            let roleszoveg = "Látogató";
            if (Role === "member") roleszoveg = "Csapattag";
            else if (Role === "admin") roleszoveg = "Admin";

            ShowAlert("Bejelentkezve, " + roleszoveg);
            document.getElementsByClassName('logo')[0].style.backgroundImage = `url(menulogo.png)`
            document.getElementsByClassName('logo')[0].style.backgroundColor = `transparent`


            return Role;
        } else {
            console.log("Látogatói munkamenet.");
            Role = "visitor";
            isSubscribed = false;
            return null;
        }
    } catch (error) {
        console.error("Auth check hiba:", error);
        Role = "visitor";
        isSubscribed = false;
        return null;
    }
}

function ShowMainPage() {
    if (MainPage) { MainPage.style.height = 'auto'; MainPage.style.overflow = 'visible'; }
    if (PogoPage) { PogoPage.style.height = '0'; PogoPage.style.overflow = 'hidden'; }
    if (EduPage) { EduPage.style.height = '0'; EduPage.style.overflow = 'hidden'; }
    if (ItoviPage) {
        ItoviPage.style.display = 'none';
        ItoviPage.style.height = '0';
        ItoviPage.style.overflow = 'hidden';
    } if (ProfilePage) {
        ProfilePage.style.display = 'none';
        ProfilePage.style.height = '0';
        ProfilePage.style.overflow = 'hidden';
    }
}

function ShowPogoPage() {
    if (Role === "member" || Role === "admin") {
        if (MainPage) { MainPage.style.height = '0'; MainPage.style.overflow = 'hidden'; }
        if (PogoPage) { PogoPage.style.height = 'auto'; PogoPage.style.overflow = 'visible'; }
        if (EduPage) { EduPage.style.height = '0'; EduPage.style.overflow = 'hidden'; }
        if (ItoviPage) {
            ItoviPage.style.display = 'none';
            ItoviPage.style.height = '0';
            ItoviPage.style.overflow = 'hidden';
        } if (ProfilePage) {
            ProfilePage.style.display = 'none';
            ProfilePage.style.height = '0';
            ProfilePage.style.overflow = 'hidden';
        }
    } else {
        ShowAlert("Csak tagok férhetnek hozzá!");
    }
}

function ShowEduPage() {
    if (Role === "member" || Role === "admin") {
        if (MainPage) { MainPage.style.height = '0'; MainPage.style.overflow = 'hidden'; }
        if (PogoPage) { PogoPage.style.height = '0'; PogoPage.style.overflow = 'hidden'; }
        if (EduPage) { EduPage.style.height = 'auto'; EduPage.style.overflow = 'visible'; }
        if (ItoviPage) {
            ItoviPage.style.display = 'none';
            ItoviPage.style.height = '0';
            ItoviPage.style.overflow = 'hidden';
        } if (ProfilePage) {
            ProfilePage.style.display = 'none';
            ProfilePage.style.height = '0';
            ProfilePage.style.overflow = 'hidden';
        }
        ShowEduData();
    } else {
        ShowAlert("Csak tagok férhetnek hozzá!");
    }
}

function ShowImage(index) {
    const item = icons.find(element => element.index === index);
    const imgCont = document.getElementById('imgcont');
    if (item && imgCont) {
        imgCont.style.backgroundImage = `url(${item.url})`;
    }
}

// =====================
// DATA & SEARCH HANDLERS
// =====================
const EDU_CATEGORIES = [
    'Mono olajok',
    'Keverékek',
    'Gyerek termékek',
    'Étrend-kiegészítők',
    'Deep blue - Sport',
    'Meta - Anyagcsere',
    'Arckezelés tini',
    'Arckezelés',
    'Arckezelés 40+',
    'Mind'
];

let activeCategory;

function getFilteredEduData() {
    const searchInput = document.getElementById('eduSearchInput');
    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';

    return allEduData.filter(file => {
        const nameText = file.name ? file.name.toLowerCase() : '';
        const htmlText = file.html ? file.html.toLowerCase() : '';

        const categoryMatches =
            activeCategory === 'Mind' ||
            nameText.includes(activeCategory.toLowerCase()) ||
            htmlText.includes(activeCategory.toLowerCase());

        const searchMatches =
            searchTerm === '' ||
            nameText.includes(searchTerm) ||
            htmlText.includes(searchTerm);

        return categoryMatches && searchMatches;
    });
}

function SetupCategoryFilters() {
    const filterContainer = document.getElementById('eduCategoryFilter');
    if (!filterContainer) return;

    filterContainer.innerHTML = '';
    filterContainer.style.display = 'flex';
    filterContainer.style.flexWrap = 'wrap';
    filterContainer.style.gap = '6px';
    filterContainer.style.marginBottom = '0.5rem';
    filterContainer.style.marginTop = '0.5rem';

    EDU_CATEGORIES.forEach(category => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = category;
        btn.dataset.category = category;

        const updateStyle = () => {
            const isSelected = activeCategory === category;
            btn.style.background = isSelected ? '#03ccff' : '#f0f0f0';
            btn.style.border = '2px solid black';
            btn.style.borderRadius = '3px';
            btn.style.padding = '4px 10px';
            btn.style.cursor = 'pointer';
            btn.style.fontWeight = isSelected ? 'bold' : 'normal';
            btn.style.color = "black"
        };

        updateStyle();

        btn.addEventListener('click', () => {
            activeCategory = category;
            Array.from(filterContainer.children).forEach(child => {
                const selected = child.dataset.category === activeCategory;
                child.style.background = selected ? '#03ccff' : '#f0f0f0';
                child.style.fontWeight = selected ? 'bold' : 'normal';
            });
            RenderEduData(getFilteredEduData());
        });

        filterContainer.appendChild(btn);
    });
}

function SetupSearch() {
    const searchInput = document.getElementById('eduSearchInput');
    SetupCategoryFilters();
    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
        RenderEduData(getFilteredEduData());
    });
}

async function ShowEduData() {
    const container = document.getElementById('edudatalist');
    if (!container) return;

    try {
        const response = await fetch(`${API_BASE_URL}/edudata`, {
            method: 'GET',
            credentials: 'include'
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        allEduData = await response.json();
        //RenderEduData(allEduData);
        SetupSearch();
    } catch (err) {
        console.error('CRITICAL ERROR:', err);
    }
}
function checkImageExists(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
    });
}

async function RenderEduData(files) {
    const container = document.getElementById('edudatalist');
    if (!container) return;

    container.innerHTML = '';
    container.style.paddingTop = '3px';
    container.style.paddingLeft = '5px';
    container.style.paddingRight = '5px';
    container.style.display = 'grid';
    container.style.gap = '6px';

    const mediaQuery = window.matchMedia('(min-width: 769.99px)');
    const applyGridColumns = (matches) => {
        container.style.gridTemplateColumns = matches
            ? 'repeat(2, minmax(0, 1fr))'
            : 'minmax(0, 1fr)';
    };
    applyGridColumns(mediaQuery.matches);
    mediaQuery.addEventListener('change', (event) => applyGridColumns(event.matches));

    const specialImages = new Set(['calmer', 'steady', 'stronger', 'thinker']);

    files.forEach(async (file) => {
        const filenameWithoutExt = file.name.split('.')[0];
        const imgSrc = `/oilimages/${filenameWithoutExt}.png`;

        const exists = await checkImageExists(imgSrc);
        if (!exists) console.log(file.name.split('.')[0] + ".png not found");


        const onediv = document.createElement('div');
        const img = document.createElement('img');

        onediv.style.display = 'flex';
        onediv.style.alignItems = 'center';
        onediv.style.justifyContent = 'space-between';
        onediv.style.minWidth = '0';
        onediv.style.background = '#03ccff';
        onediv.style.paddingLeft = '5px';
        onediv.style.border = '2px solid black';
        onediv.style.borderRadius = '3px';

        img.src = imgSrc;
        img.alt = filenameWithoutExt;
        img.style.height = '150px';
        img.style.marginRight = '10px';

        if (specialImages.has(filenameWithoutExt)) {
            img.style.marginRight = '-35px';
            img.style.height = '190px';
            img.style.overflow = 'collapse';
        }
        if (filenameWithoutExt == 'gujakfa') {
            img.style.marginRight = '-50px';
            img.style.overflow = 'collapse';
        }
        onediv.innerHTML = file.html;
        onediv.appendChild(img);
        container.appendChild(onediv);
    });
}
// =====================
// NEWSLETTER
// =====================
async function SubscribeNewsletter(event) {
    if (event) event.preventDefault();

    const nameInput = document.getElementById('newsletterName');
    const emailInput = document.getElementById('newsletterEmail');
    const newsletterSection = document.getElementById('newsletterSection');

    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';

    if (!name || !email) {
        ShowAlert("Minden mező kitöltése kötelező!");
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/emailrequests`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email })
        });

        const result = await response.json();

        if (response.ok) {
            ShowAlert("Sikeres feliratkozás!");
            if (newsletterSection) {
                newsletterSection.style.display = 'none';
            }
        } else {
            ShowAlert(result.message || "Hiba történt a feliratkozás során.");
        }
    } catch (error) {
        console.error("Hírlevél feliratkozási hiba:", error);
        ShowAlert("Hálózati hiba történt. Próbáld újra később!");
    }
}

import { db, auth } from "./auth.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const userAvatar = document.getElementById("user-avatar");
const mobileAvatar = document.getElementById("mobile-avatar");
const budgetInput = document.getElementById("daily-budget");
const savingsInput = document.getElementById("daily-savings");
const saveBtn = document.getElementById("save-settings-btn");

onAuthStateChanged(auth, async (user) => {
  if (user) {
    // 1. Sync Profile Pictures
    if (user.photoURL) {
      if (userAvatar) userAvatar.src = user.photoURL;
      if (mobileAvatar) mobileAvatar.src = user.photoURL;
    }

    // 2. Initialize UI Components
    initMobileMenu();

    // 3. Pre-populate Fields
    const configRef = doc(db, "userConfigs", user.uid);
    const configSnap = await getDoc(configRef);

    if (configSnap.exists()) {
      const data = configSnap.data();
      budgetInput.value = data.dailyBudget || "";
      savingsInput.value = data.dailySavings || "";
    }
  } else {
    window.location.href = "login.html";
  }
});

function initMobileMenu() {
  const nav = document.getElementById("side-nav");
  const overlay = document.getElementById("nav-overlay");
  const toggleBtn = document.getElementById("menu-toggle");
  const closeBtn = document.getElementById("menu-close");

  const openMenu = () => {
    nav.classList.remove("-translate-x-full");
    overlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  };

  const closeMenu = () => {
    nav.classList.add("-translate-x-full");
    overlay.classList.add("hidden");
    document.body.style.overflow = "";
  };

  if (toggleBtn) toggleBtn.onclick = openMenu;
  if (closeBtn) closeBtn.onclick = closeMenu;
  if (overlay) overlay.onclick = closeMenu;
}

saveBtn.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) return;

  const newBudget = parseFloat(budgetInput.value);
  const newSavings = parseFloat(savingsInput.value) || 0;

  if (isNaN(newBudget) || newBudget <= 0) {
    alert("Please enter a valid daily budget limit.");
    return;
  }

  try {
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span class="animate-spin material-symbols-outlined">sync</span> Saving...`;

    await setDoc(doc(db, "userConfigs", user.uid), {
      dailyBudget: newBudget,
      dailySavings: newSavings
    }, { merge: true });

    alert("Settings updated successfully!");
    window.location.href = "daily_dashboard.html";
  } catch (error) {
    console.error("Save error:", error);
    alert("Failed to update settings. Please try again.");
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerHTML = `<span class="material-symbols-outlined">check_circle</span> Save All Changes`;
  }
});

document.getElementById("logout-btn").onclick = () => signOut(auth);
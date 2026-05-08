import { db, auth } from "./auth.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const historyContainer = document.getElementById("history-container");
const userAvatar = document.getElementById("user-avatar");
const mobileAvatar = document.getElementById("mobile-avatar");

onAuthStateChanged(auth, async (user) => {
  if (user) {
    // 1. Update Profile Pictures
    if (user.photoURL) {
      if (userAvatar) userAvatar.src = user.photoURL;
      if (mobileAvatar) mobileAvatar.src = user.photoURL;
    }

    // 2. Initialize UI Components
    initMobileMenu();

    // 3. Load the 7-day history
    await loadHistory(user);
  } else {
    window.location.href = "login.html";
  }
});

async function loadHistory(user) {
  const settingsRef = doc(db, "userConfigs", user.uid);
  const settingsSnap = await getDoc(settingsRef);
  const dailyLimit = settingsSnap.exists()
    ? settingsSnap.data().dailyBudget
    : 0;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const q = query(
    collection(db, "expenses"),
    where("uid", "==", user.uid),
    where("timestamp", ">=", sevenDaysAgo),
    orderBy("timestamp", "desc"),
  );

  try {
    const querySnapshot = await getDocs(q);
    const expenses = [];
    querySnapshot.forEach((doc) =>
      expenses.push({ id: doc.id, ...doc.data() }),
    );
    renderHistory(expenses, dailyLimit);
  } catch (error) {
    console.error("Firestore Query Error:", error);
    historyContainer.innerHTML = `
      <div class="py-xl text-center">
        <p class="font-body-md text-on-surface-variant italic">History empty</p>
      </div>
    `;
  }
}

function renderHistory(expenses, dailyLimit) {
  historyContainer.innerHTML = "";

  for (let i = 0; i < 7; i++) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - i);
    targetDate.setHours(0, 0, 0, 0);

    const daysExpenses = expenses.filter((exp) => {
      if (!exp.timestamp) return false;
      const expDate = exp.timestamp.toDate();
      return (
        expDate >= targetDate &&
        expDate < new Date(targetDate.getTime() + 86400000)
      );
    });

    const dayTotal = daysExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const dateString = targetDate.toLocaleDateString("en-PH", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    let dayLabel = "";
    if (i === 0) dayLabel = "Today, ";
    else if (i === 1) dayLabel = "Yesterday, ";

    const section = document.createElement("section");
    const opacityClass =
      i < 3 ? "opacity-100" : i < 5 ? "opacity-85" : "opacity-70";
    section.className = `bg-surface-container-lowest rounded-xl p-md border border-surface-variant/50 relative overflow-hidden mb-md ${opacityClass}`;

    const percentage = Math.min((dayTotal / dailyLimit) * 100, 100);
    const barColor = dayTotal > dailyLimit ? "bg-error" : "bg-primary";
    const goalText =
      dayTotal > dailyLimit
        ? `<span class="text-error">Over ₱${dailyLimit} goal</span>`
        : `of ₱${dailyLimit} daily goal`;

    section.innerHTML = `
      <div class="flex justify-between items-end mb-sm">
        <div>
          <h2 class="font-headline-md text-headline-md text-on-surface">${dayLabel}${dateString}</h2>
          <p class="font-label-sm text-label-sm text-on-surface-variant mt-xs">${daysExpenses.length} transactions</p>
        </div>
        <div class="text-right">
          <span class="font-headline-md text-headline-md text-on-surface block">₱${dayTotal.toFixed(2)}</span>
          <span class="font-label-sm text-label-sm text-outline block">${goalText}</span>
        </div>
      </div>
      <div class="w-full h-base bg-surface-container-high rounded-full overflow-hidden mb-md">
        <div class="h-full ${barColor} rounded-full transition-all duration-500 ease-out" style="width: ${percentage}%"></div>
      </div>
      <div class="flex flex-col gap-sm">
        ${daysExpenses
          .map(
            (exp) => `
          <div class="flex items-center justify-between p-sm rounded-lg hover:bg-surface-container-low transition-colors">
            <div class="flex items-center gap-sm">
              <div class="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
                <span class="material-symbols-outlined">${getIcon(exp.category)}</span>
              </div>
              <div>
                <p class="font-body-md text-body-md text-on-surface font-medium">${exp.note || exp.category}</p>
                <p class="font-label-sm text-label-sm text-on-surface-variant">${exp.category}</p>
              </div>
            </div>
            <span class="font-body-md text-body-md text-on-surface font-medium">-₱${exp.amount.toFixed(2)}</span>
          </div>
        `,
          )
          .join("")}
        ${daysExpenses.length === 0 ? '<p class="text-center py-sm italic text-on-surface-variant text-label-sm">History empty</p>' : ""}
      </div>
    `;
    historyContainer.appendChild(section);
  }
}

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

function getIcon(category) {
  const icons = {
    Food: "restaurant",
    Transport: "directions_bus",
    Coffee: "local_cafe",
  };
  return icons[category] || "payments";
}

// --- Logout ---
document.getElementById("logout-btn").onclick = () =>
  signOut(auth).catch((err) => console.error(err));

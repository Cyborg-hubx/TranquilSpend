import { db, auth } from "./auth.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const content = document.getElementById("goals-content");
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

    // 3. Load Active Goal Data
    loadGoalData(user);
  } else {
    window.location.href = "login.html";
  }
});

async function loadGoalData(user) {
  const configSnap = await getDoc(doc(db, "userConfigs", user.uid));
  const dailyBudget = configSnap.exists() ? configSnap.data().dailyBudget : 0;

  const goalSnap = await getDoc(doc(db, "goals", user.uid));

  if (!goalSnap.exists()) {
    renderCreateForm();
  } else {
    const goal = goalSnap.data();

    // Calculate Savings: (Days Since Start * Budget) - Sum(Expenses)
    const startDate = goal.createdAt.toDate();
    startDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffTime = Math.abs(today - startDate);
    const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const q = query(
      collection(db, "expenses"),
      where("uid", "==", user.uid),
      where("timestamp", ">=", goal.createdAt),
    );

    const expenseDocs = await getDocs(q);
    let totalSpent = 0;
    expenseDocs.forEach((d) => (totalSpent += d.data().amount));

    const currentSavings = Math.max(0, totalDays * dailyBudget - totalSpent);
    renderActiveGoal(goal, currentSavings);
  }
}

function renderCreateForm() {
  content.innerHTML = `
    <div class="bg-surface-container-lowest rounded-3xl p-8 border border-surface-variant max-w-lg mx-auto shadow-sm">
      <h3 class="font-headline-md mb-6 text-primary">Set Your Goal</h3>
      <div class="flex flex-col gap-6">
        <div class="space-y-2">
          <label class="text-xs font-bold text-secondary uppercase px-1">Goal Name</label>
          <input id="goal-name" class="w-full p-4 bg-surface-container-low border-0 rounded-2xl focus:ring-2 focus:ring-primary" placeholder="e.g. New Laptop">
        </div>
        <div class="space-y-2">
          <label class="text-xs font-bold text-secondary uppercase px-1">Target Amount (₱)</label>
          <input id="goal-target" type="number" class="w-full p-4 bg-surface-container-low border-0 rounded-2xl focus:ring-2 focus:ring-primary font-bold text-lg" placeholder="0.00">
        </div>
        <button id="save-goal-btn" class="bg-primary text-on-primary p-4 rounded-2xl hover:opacity-90 transition-all font-bold shadow-lg active:scale-[0.98]">Start Saving</button>
      </div>
    </div>
  `;

  document.getElementById("save-goal-btn").onclick = async () => {
    const name = document.getElementById("goal-name").value;
    const target = parseFloat(document.getElementById("goal-target").value);

    if (name && target > 0) {
      await setDoc(doc(db, "goals", auth.currentUser.uid), {
        name,
        target,
        createdAt: new Date(),
      });
      location.reload();
    }
  };
}

function renderActiveGoal(goal, saved) {
  const progress = Math.min((saved / goal.target) * 100, 100);

  content.innerHTML = `
    <div class="bg-surface-container-lowest rounded-[32px] p-6 md:p-10 border border-surface-variant shadow-sm max-w-2xl mx-auto">
      <div class="flex justify-between items-start mb-10">
        <div>
          <h3 class="font-headline-md text-on-surface text-2xl">${goal.name}</h3>
          <p class="text-primary font-bold mt-2 text-xl">₱${saved.toFixed(2)} saved</p>
        </div>
        <button id="delete-goal" class="text-error hover:bg-error-container p-3 rounded-full transition-all">
          <span class="material-symbols-outlined text-[28px]">delete</span>
        </button>
      </div>
      
      <div class="w-full h-4 bg-surface-container-highest rounded-full overflow-hidden mb-4">
        <div class="h-full bg-primary rounded-full transition-all duration-1000" style="width: ${progress}%"></div>
      </div>
      
      <div class="flex justify-between text-label-sm text-on-surface-variant font-medium">
        <span>${progress.toFixed(1)}% complete</span>
        <span>Target: ₱${goal.target.toFixed(2)}</span>
      </div>
      
      ${progress >= 100 ? '<div class="mt-8 p-4 bg-primary-container text-on-primary-container rounded-2xl text-center font-bold animate-bounce shadow-md">Goal Accomplished! 🎉</div>' : ""}
    </div>
  `;

  document.getElementById("delete-goal").onclick = async () => {
    if (confirm("Delete this goal? Progress data is linked to your daily budget and expenses.")) {
      await deleteDoc(doc(db, "goals", auth.currentUser.uid));
      location.reload();
    }
  };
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

// --- Logout ---
document.getElementById("logout-btn").onclick = () => signOut(auth).catch(err => console.error(err));
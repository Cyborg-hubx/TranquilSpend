import { db, auth } from "./auth.js";
import { signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { 
  collection, addDoc, serverTimestamp, doc, getDoc, onSnapshot, query, where, deleteDoc 
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

let selectedCategory = "Food";
let unsubscribeExpenses = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    if (user.photoURL) {
      document.getElementById("user-avatar").src = user.photoURL;
      document.getElementById("mobile-avatar").src = user.photoURL;
    }
    initDashboard(user);
    startTimer();
    initMobileMenu();
  } else {
    window.location.href = "login.html";
  }
});

async function initDashboard(user) {
  const configSnap = await getDoc(doc(db, "userConfigs", user.uid));
  if (!configSnap.exists()) { window.location.href = 'index.html'; return; }
  
  const dailyLimit = configSnap.data().dailyBudget;
  document.getElementById("limit-text").textContent = `Limit: ₱${dailyLimit.toFixed(2)}`;
  
  startExpenseListener(user, dailyLimit);
}

function startExpenseListener(user, limit) {
  if (unsubscribeExpenses) unsubscribeExpenses();
  const startOfDay = new Date(); startOfDay.setHours(0,0,0,0);

  const q = query(collection(db, "expenses"), where("uid", "==", user.uid), where("timestamp", ">=", startOfDay));

  unsubscribeExpenses = onSnapshot(q, (snapshot) => {
    let total = 0;
    const list = document.getElementById("activity-list");
    list.innerHTML = "";

    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      total += data.amount;
      const li = document.createElement("li");
      li.className = "flex items-center justify-between p-5 bg-surface-container-low rounded-2xl group transition-all hover:shadow-md";
      
      li.innerHTML = `
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-white flex items-center justify-center text-primary shadow-sm">
            <span class="material-symbols-outlined icon-fill">payments</span>
          </div>
          <div>
            <p class="font-bold text-[15px]">${data.note || data.category}</p>
            <p class="text-[11px] text-on-surface-variant font-medium uppercase tracking-wider">${data.category}</p>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <span class="font-bold text-md">₱${data.amount.toFixed(2)}</span>
          <button class="delete-btn opacity-0 group-hover:opacity-100 text-error p-2 hover:bg-error-container rounded-full transition-all">
            <span class="material-symbols-outlined text-[20px]">delete</span>
          </button>
        </div>
      `;
      li.querySelector(".delete-btn").onclick = () => deleteDoc(doc(db, "expenses", docSnap.id));
      list.appendChild(li);
    });

    const remaining = limit - total;
    document.getElementById("remaining-budget").textContent = `₱${remaining.toFixed(2)}`;
    document.getElementById("spent-text").textContent = `Spent: ₱${total.toFixed(2)}`;
    document.getElementById("progress-bar").style.width = `${Math.min((total/limit)*100, 100)}%`;
    document.getElementById("remaining-budget").style.color = remaining < 0 ? "#ba1a1a" : "#4a6549";
  });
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

  toggleBtn.onclick = openMenu;
  if(closeBtn) closeBtn.onclick = closeMenu;
  overlay.onclick = closeMenu;
}

function startTimer() {
  const update = () => {
    const mid = new Date(); mid.setHours(24,0,0,0);
    const diff = mid - new Date();
    const h = Math.floor(diff/3600000).toString().padStart(2, '0');
    const m = Math.floor((diff%3600000)/60000).toString().padStart(2, '0');
    const s = Math.floor((diff%60000)/1000).toString().padStart(2, '0');
    document.getElementById("reset-timer").textContent = `Reset in: ${h}:${m}:${s}`;
  };
  setInterval(update, 1000); update();
}

document.getElementById("expense-form").onsubmit = async (e) => {
  e.preventDefault();
  const amt = parseFloat(document.getElementById("amount").value);
  if (amt > 0) {
    await addDoc(collection(db, "expenses"), {
      uid: auth.currentUser.uid, amount: amt, note: document.getElementById("note").value, category: selectedCategory, timestamp: serverTimestamp()
    });
    e.target.reset();
  }
};

document.querySelectorAll(".category-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".category-btn").forEach(b => b.classList.replace("bg-primary-container", "bg-surface-container"));
    btn.classList.replace("bg-surface-container", "bg-primary-container");
    selectedCategory = btn.textContent.trim();
  };
});

document.getElementById("logout-btn").onclick = () => signOut(auth);
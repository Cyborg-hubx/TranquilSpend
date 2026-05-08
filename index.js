  import { db, auth } from "./auth.js";
  import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

  const startBtn = document.getElementById('start-tracking-btn');

  startBtn.addEventListener('click', async () => {
    const budget = document.getElementById('daily-budget').value;
    const savings = document.getElementById('daily-savings').value;

    if (!budget || budget <= 0) {
      alert("Please enter a daily budget.");
      return;
    }

    if (auth.currentUser) {
      try {
        startBtn.disabled = true;
        startBtn.textContent = "Saving...";

        // This is the CRITICAL STEP to save your $100 budget
        await setDoc(doc(db, "userConfigs", auth.currentUser.uid), {
          dailyBudget: parseFloat(budget),
          dailySavings: parseFloat(savings) || 0,
          updatedAt: new Date()
        });

        // ONLY redirect AFTER the save is successful
        window.location.href = 'daily_dashboard.html';
      } catch (error) {
        console.error("Save failed:", error);
        alert("Error saving your settings.");
        startBtn.disabled = false;
      }
    }
  });
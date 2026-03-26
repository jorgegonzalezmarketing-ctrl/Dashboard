import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCjZOwCfzt6yATElU7uT1do2XnfUhC0Hcg",
    authDomain: "dashboard-propio.firebaseapp.com",
    projectId: "dashboard-propio",
    storageBucket: "dashboard-propio.firebasestorage.app",
    messagingSenderId: "590354473516",
    appId: "1:590354473516:web:008b7291beaab6da726789",
    measurementId: "G-KBS1YQBRF4"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.Store = {
    tasks: [],
    habits: [],

    init() {
        return new Promise((resolve) => {
            let tasksLoaded = false;
            let habitsLoaded = false;

            const checkReady = () => {
                if (tasksLoaded && habitsLoaded) {
                    resolve();
                    document.dispatchEvent(new Event('firebase-sync-updated'));
                }
            };

            // Real-time listener for tasks
            onSnapshot(collection(db, "tasks"), (snapshot) => {
                this.tasks = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                tasksLoaded = true;
                checkReady();
                document.dispatchEvent(new Event('firebase-sync-updated'));
            });

            // Real-time listener for habits
            onSnapshot(collection(db, "habits"), (snapshot) => {
                this.habits = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                habitsLoaded = true;
                checkReady();
                document.dispatchEvent(new Event('firebase-sync-updated'));
            });

            // Initialize theme from local storage still
            if (!localStorage.getItem('pulse_theme')) {
                localStorage.setItem('pulse_theme', 'dark');
            }
        });
    },

    generateId() {
        return Math.random().toString(36).substring(2, 9);
    },

    // --- Tasks API ---
    getTasks() {
        return this.tasks;
    },

    async saveTask(taskData) {
        const id = taskData.id || this.generateId();
        const taskDoc = doc(db, "tasks", id);
        
        await setDoc(taskDoc, {
            title: taskData.title,
            status: taskData.status || 'pending',
            priority: taskData.priority || 'medium',
            updatedAt: new Date().toISOString()
        }, { merge: true });
    },

    async deleteTask(id) {
        await deleteDoc(doc(db, "tasks", id));
    },

    async updateTaskStatus(id, newStatus) {
        const taskDoc = doc(db, "tasks", id);
        await setDoc(taskDoc, {
            status: newStatus,
            updatedAt: new Date().toISOString()
        }, { merge: true });
    },

    // --- Habits API ---
    getHabits() {
        return this.habits;
    },

    async saveHabit(habitData) {
        const id = habitData.id || this.generateId();
        const habitDoc = doc(db, "habits", id);
        
        await setDoc(habitDoc, {
            name: habitData.name,
            icon: habitData.icon || 'fa-star',
            logs: habitData.logs || {},
            streak: habitData.streak || 0
        }, { merge: true });
    },

    async deleteHabit(id) {
        await deleteDoc(doc(db, "habits", id));
    },

    async toggleHabitLog(id, dateString) {
        const habit = this.habits.find(h => h.id === id);
        if (habit) {
            const logs = { ...habit.logs };
            if (logs[dateString]) {
                delete logs[dateString];
            } else {
                logs[dateString] = true;
            }
            
            // Recalculate streak
            const newStreak = this._calculateStreak(logs);
            
            const habitDoc = doc(db, "habits", id);
            await setDoc(habitDoc, {
                logs: logs,
                streak: newStreak
            }, { merge: true });
        }
    },

    _calculateStreak(logs) {
        let streak = 0;
        const today = new Date();
        today.setHours(0,0,0,0);
        let currentDate = new Date(today);
        let dateStr = currentDate.toISOString().split('T')[0];

        if (logs[dateStr]) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        } else {
            currentDate.setDate(currentDate.getDate() - 1);
            dateStr = currentDate.toISOString().split('T')[0];
            if (!logs[dateStr]) return 0;
        }

        while(true) {
            dateStr = currentDate.toISOString().split('T')[0];
            if (logs[dateStr]) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    },

    // --- Theme API (Local Storage) ---
    getTheme() {
        return localStorage.getItem('pulse_theme') || 'dark';
    },

    setTheme(theme) {
        localStorage.setItem('pulse_theme', theme);
    }
};

window.Store.init().then(() => {
    document.dispatchEvent(new Event('store-ready'));
});

import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  getDatabase, 
  ref, 
  set, 
  get, 
  push, 
  remove, 
  onValue,
  off
} from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyDSKNLhN86e2Y8WhfrlB0LpLsPEjxVk6EU",
  authDomain: "ruby-18.firebaseapp.com",
  databaseURL: "https://ruby-18-default-rtdb.firebaseio.com",
  projectId: "ruby-18",
  storageBucket: "ruby-18.firebasestorage.app",
  messagingSenderId: "857885713546",
  appId: "1:857885713546:web:63b93493f678b4c7d83973",
  measurementId: "G-JJH8BR35PW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);
const googleProvider = new GoogleAuthProvider();

// Auth functions - use redirect for better reliability (avoids popup blockers)
export const signInWithGoogle = async () => {
  try {
    // Try popup first (works on desktop)
    return await signInWithPopup(auth, googleProvider);
  } catch (error: unknown) {
    const errorCode = (error as { code?: string })?.code;
    // If popup blocked or failed, fall back to redirect
    if (errorCode === 'auth/popup-blocked' || 
        errorCode === 'auth/popup-closed-by-user' ||
        errorCode === 'auth/cancelled-popup-request') {
      return signInWithRedirect(auth, googleProvider);
    }
    throw error;
  }
};

// Check for redirect result on page load
export const checkRedirectResult = () => getRedirectResult(auth);

export const signInWithEmail = (email: string, password: string) => 
  signInWithEmailAndPassword(auth, email, password);

export const signUpWithEmail = (email: string, password: string) => 
  createUserWithEmailAndPassword(auth, email, password);

export const logOut = () => signOut(auth);

export const onAuthChange = (callback: (user: User | null) => void) => 
  onAuthStateChanged(auth, callback);

// Database functions for reminders
export interface Reminder {
  id?: string;
  title: string;
  time: string;
  date: string;
  completed: boolean;
  createdAt: number;
}

export const addReminder = async (userId: string, reminder: Omit<Reminder, 'id'>) => {
  const remindersRef = ref(database, `users/${userId}/reminders`);
  const newReminderRef = push(remindersRef);
  await set(newReminderRef, reminder);
  return newReminderRef.key;
};

export const getReminders = async (userId: string): Promise<Reminder[]> => {
  const remindersRef = ref(database, `users/${userId}/reminders`);
  const snapshot = await get(remindersRef);
  if (snapshot.exists()) {
    const data = snapshot.val();
    return Object.entries(data).map(([id, reminder]) => ({
      id,
      ...(reminder as Omit<Reminder, 'id'>)
    }));
  }
  return [];
};

export const deleteReminder = async (userId: string, reminderId: string) => {
  const reminderRef = ref(database, `users/${userId}/reminders/${reminderId}`);
  await remove(reminderRef);
};

export const subscribeToReminders = (
  userId: string, 
  callback: (reminders: Reminder[]) => void
) => {
  const remindersRef = ref(database, `users/${userId}/reminders`);
  onValue(remindersRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.val();
      const reminders = Object.entries(data).map(([id, reminder]) => ({
        id,
        ...(reminder as Omit<Reminder, 'id'>)
      }));
      callback(reminders);
    } else {
      callback([]);
    }
  });
  
  return () => off(remindersRef);
};

export { auth, database, app };
export type { User };

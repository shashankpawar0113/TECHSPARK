import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase.js';

export const userService = {
  /**
   * CRITICAL REQUIREMENT: Load existing profile without overwriting,
   * or create safe default profile if first time registering.
   */
  async getOrCreateStudentProfile(uid, initialData = {}) {
    if (!uid) throw new Error('UID is required to retrieve profile');
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      // Return existing profile intact - NEVER RESET OR OVERWRITE
      return { id: userSnap.id, ...userSnap.data() };
    }

    // First time registration: create default profile safely
    const newProfile = {
      uid,
      displayName: initialData.displayName || 'TechSpark Student',
      email: initialData.email || '',
      photoURL: initialData.photoURL || '',
      educationLevel: initialData.educationLevel || 'Undergraduate',
      interests: initialData.interests || ['Artificial Intelligence', 'Robotics', 'Quantum Science'],
      selectedLearningGoals: initialData.selectedLearningGoals || ['Master AI Systems', 'Solve Live Quests'],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      onboardingCompleted: true,
      accountStatus: 'active'
    };

    await setDoc(userRef, newProfile);

    // Also initialize progress summary safely
    const summaryRef = doc(db, 'users', uid, 'progress', 'summary');
    const summarySnap = await getDoc(summaryRef);
    if (!summarySnap.exists()) {
      await setDoc(summaryRef, {
        totalXP: 0,
        currentLevel: 1,
        completedLessonsCount: 0,
        completedModulesCount: 0,
        completedChallengesCount: 0,
        completedGameLevelsCount: 0,
        updatedAt: serverTimestamp()
      });
    }

    return newProfile;
  },

  /**
   * Fetch a student profile once
   */
  async getStudentProfile(uid) {
    if (!uid) return null;
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? { id: userSnap.id, ...userSnap.data() } : null;
  },

  /**
   * Update student profile fields
   */
  async updateStudentProfile(uid, updates) {
    if (!uid) return;
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  },

  /**
   * Update last login timestamp without altering learning state
   */
  async updateLastLogin(uid) {
    if (!uid) return;
    const userRef = doc(db, 'users', uid);
    try {
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      // If user document does not exist yet, getOrCreateStudentProfile handles it
    }
  },

  /**
   * Live real-time listener for profile updates
   */
  subscribeToProfile(uid, callback) {
    if (!uid) return () => {};
    const userRef = doc(db, 'users', uid);
    return onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ id: docSnap.id, ...docSnap.data() });
      } else {
        callback(null);
      }
    }, (err) => {
      console.warn('Profile subscription warning:', err);
    });
  }
};

export const getOrCreateStudentProfile = userService.getOrCreateStudentProfile;
export const updateLastLogin = userService.updateLastLogin;
export default userService;

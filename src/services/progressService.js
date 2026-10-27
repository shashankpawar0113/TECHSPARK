import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  increment, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase.js';

export const progressService = {
  /**
   * Calculate student Level from XP (500 XP per level)
   */
  calculateLevel(xp) {
    if (!xp || xp < 0) return 1;
    return Math.floor(xp / 500) + 1;
  },

  /**
   * Get student's persistent progress summary once
   */
  async getProgressSummary(uid) {
    if (!uid) return null;
    const summaryRef = doc(db, 'users', uid, 'progress', 'summary');
    const snap = await getDoc(summaryRef);
    if (snap.exists()) {
      return snap.data();
    }
    // Safe fallback if document didn't exist yet
    const initialSummary = {
      totalXP: 0,
      currentLevel: 1,
      completedLessonsCount: 0,
      completedModulesCount: 0,
      completedChallengesCount: 0,
      completedGameLevelsCount: 0,
      updatedAt: serverTimestamp()
    };
    await setDoc(summaryRef, initialSummary);
    return initialSummary;
  },

  /**
   * Award verified XP atomically to the student's persistent account.
   * Updates totalXP and recalculates level.
   */
  async awardXP(uid, xpAmount, type = 'general') {
    if (!uid || !xpAmount || xpAmount <= 0) return null;
    const summaryRef = doc(db, 'users', uid, 'progress', 'summary');
    
    // Read current summary to ensure proper level recalculation
    const snap = await getDoc(summaryRef);
    const current = snap.exists() ? snap.data() : { totalXP: 0 };
    const newXP = (current.totalXP || 0) + xpAmount;
    const newLevel = progressService.calculateLevel(newXP);

    const updates = {
      totalXP: increment(xpAmount),
      currentLevel: newLevel,
      updatedAt: serverTimestamp()
    };

    if (type === 'challenge') {
      updates.completedChallengesCount = increment(1);
    } else if (type === 'module') {
      updates.completedModulesCount = increment(1);
    } else if (type === 'game') {
      updates.completedGameLevelsCount = increment(1);
    }

    await updateDoc(summaryRef, updates);
    return { newXP, newLevel };
  },

  /**
   * Live real-time listener for student progress updates
   */
  subscribeToProgress(uid, callback) {
    if (!uid) return () => {};
    const summaryRef = doc(db, 'users', uid, 'progress', 'summary');
    return onSnapshot(summaryRef, (snap) => {
      if (snap.exists()) {
        callback(snap.data());
      } else {
        callback({
          totalXP: 0,
          currentLevel: 1,
          completedLessonsCount: 0,
          completedModulesCount: 0,
          completedChallengesCount: 0,
          completedGameLevelsCount: 0
        });
      }
    }, (err) => {
      console.warn('Progress subscription error:', err);
    });
  }
};

export default progressService;

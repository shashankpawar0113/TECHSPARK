import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { progressService } from './progressService.js';

export const achievementService = {
  /**
   * Get all unlocked achievements for a student
   */
  async getStudentAchievements(uid) {
    if (!uid) return [];
    const achRef = collection(db, 'users', uid, 'achievements');
    const snap = await getDocs(achRef);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  /**
   * Unlock achievement idempotently with verification
   */
  async unlockAchievement(uid, achievementId, achievementData = {}, xpReward = 100) {
    if (!uid || !achievementId) return null;
    const achRef = doc(db, 'users', uid, 'achievements', achievementId);
    const snap = await getDoc(achRef);

    // If already unlocked, do not grant duplicate reward
    if (snap.exists()) {
      return { achievement: snap.data(), awardedXP: 0, isNew: false };
    }

    const newAchievement = {
      achievementId,
      title: achievementData.title || achievementId,
      description: achievementData.description || 'Achievement unlocked',
      unlockedAt: serverTimestamp(),
      verificationStatus: 'verified'
    };

    await setDoc(achRef, newAchievement);

    // Record activity
    const activityId = `ach_${achievementId}`;
    const activityRef = doc(db, 'users', uid, 'activity', activityId);
    await setDoc(activityRef, {
      activityId,
      activityType: 'achievement_unlocked',
      relatedItemId: achievementId,
      timestamp: serverTimestamp(),
      metadata: { xpAwarded: xpReward }
    }, { merge: true });

    const xpResult = await progressService.awardXP(uid, xpReward, 'general');
    return { achievement: newAchievement, awardedXP: xpReward, isNew: true, ...xpResult };
  },

  /**
   * Live real-time listener for achievements
   */
  subscribeToAchievements(uid, callback) {
    if (!uid) return () => {};
    const achRef = collection(db, 'users', uid, 'achievements');
    return onSnapshot(achRef, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(items);
    }, (err) => {
      console.warn('Achievements subscription error:', err);
    });
  }
};

export default achievementService;

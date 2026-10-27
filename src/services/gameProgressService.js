import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { progressService } from './progressService.js';

export const gameProgressService = {
  /**
   * Get progress for all games for a student
   */
  async getStudentGames(uid) {
    if (!uid) return [];
    const gamesRef = collection(db, 'users', uid, 'games');
    const snap = await getDocs(gamesRef);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  /**
   * Get progress for a specific game
   */
  async getGameProgress(uid, gameId) {
    if (!uid || !gameId) return null;
    const gameRef = doc(db, 'users', uid, 'games', gameId);
    const snap = await getDoc(gameRef);
    if (snap.exists()) return snap.data();

    // Default game state
    return {
      gameId,
      highestLevelUnlocked: 1,
      completedLevels: [],
      bestScores: {},
      totalPlayTime: 0
    };
  },

  /**
   * Complete a game level and unlock subsequent level
   */
  async completeLevel(uid, gameId, levelNumber, score = 0, xpReward = 50) {
    if (!uid || !gameId) return null;
    const gameRef = doc(db, 'users', uid, 'games', gameId);
    const snap = await getDoc(gameRef);
    const current = snap.exists() ? snap.data() : {
      gameId,
      highestLevelUnlocked: 1,
      completedLevels: [],
      bestScores: {},
      totalPlayTime: 0
    };

    const completedLevels = Array.isArray(current.completedLevels) ? [...current.completedLevels] : [];
    const isNewLevel = !completedLevels.includes(levelNumber);

    if (isNewLevel) {
      completedLevels.push(levelNumber);
    }

    const highestLevelUnlocked = Math.max(current.highestLevelUnlocked || 1, levelNumber + 1);
    const bestScores = { ...(current.bestScores || {}) };
    if (!bestScores[levelNumber] || score > bestScores[levelNumber]) {
      bestScores[levelNumber] = score;
    }

    const updated = {
      gameId,
      highestLevelUnlocked,
      completedLevels,
      bestScores,
      updatedAt: serverTimestamp()
    };

    await setDoc(gameRef, updated, { merge: true });

    let xpResult = null;
    if (isNewLevel && xpReward > 0) {
      xpResult = await progressService.awardXP(uid, xpReward, 'game');
    }

    return { game: updated, isNewLevel, awardedXP: isNewLevel ? xpReward : 0, ...xpResult };
  }
};

export default gameProgressService;

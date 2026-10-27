import { 
  ref, 
  set, 
  onValue, 
  onDisconnect, 
  serverTimestamp as rtdbTimestamp,
  query,
  orderByChild,
  limitToLast
} from 'firebase/database';
import { rtdb } from '../lib/firebase.js';

export const leaderboardService = {
  /**
   * Set up live presence tracking for an authenticated student
   */
  setupPresence(uid) {
    if (!uid) return () => {};
    const userStatusRef = ref(rtdb, `/status/${uid}`);
    const connectedRef = ref(rtdb, '.info/connected');

    const unsubscribe = onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        // When disconnected in the future, set state to offline
        onDisconnect(userStatusRef).set({
          state: 'offline',
          last_changed: rtdbTimestamp()
        }).then(() => {
          // Immediately set state to online
          set(userStatusRef, {
            state: 'online',
            last_changed: rtdbTimestamp()
          });
        }).catch((err) => {
          console.warn('Presence onDisconnect error:', err);
        });
      }
    });

    return () => {
      unsubscribe();
      // On manual logout, set offline
      set(userStatusRef, {
        state: 'offline',
        last_changed: rtdbTimestamp()
      }).catch(() => {});
    };
  },

  /**
   * Update student's public ranking in Realtime Database.
   * Firestore remains the authoritative source; RTDB provides live fast updates.
   */
  async updateLeaderboardScore(uid, displayName, totalXP, currentLevel) {
    if (!uid) return;
    const userRankRef = ref(rtdb, `/leaderboard/${uid}`);
    await set(userRankRef, {
      uid,
      displayName: displayName || 'Anonymous Student',
      totalXP: totalXP || 0,
      currentLevel: currentLevel || 1,
      updatedAt: Date.now()
    });
  },

  /**
   * Subscribe to live leaderboard in descending order of XP
   */
  subscribeToLeaderboard(callback, limit = 20) {
    const leaderboardRef = query(ref(rtdb, 'leaderboard'), orderByChild('totalXP'), limitToLast(limit));
    return onValue(leaderboardRef, (snap) => {
      const data = snap.val();
      if (!data) {
        callback([]);
        return;
      }
      // Sort descending by totalXP
      const list = Object.values(data).sort((a, b) => (b.totalXP || 0) - (a.totalXP || 0));
      callback(list);
    }, (err) => {
      console.warn('Leaderboard subscription error:', err);
    });
  }
};

export default leaderboardService;

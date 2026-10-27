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

export const roadmapService = {
  /**
   * Get all roadmaps for student
   */
  async getStudentRoadmaps(uid) {
    if (!uid) return [];
    const roadmapsRef = collection(db, 'users', uid, 'roadmaps');
    const snap = await getDocs(roadmapsRef);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  /**
   * Get all completed modules for a specific roadmap
   */
  async getRoadmapModules(uid, roadmapId) {
    if (!uid || !roadmapId) return [];
    const modulesRef = collection(db, 'users', uid, 'roadmaps', roadmapId, 'modules');
    const snap = await getDocs(modulesRef);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  /**
   * Complete a module in a roadmap idempotently.
   * Awards XP only once if module was not previously completed.
   */
  async completeModule(uid, roadmapId, moduleId, moduleData = {}, xpReward = 150) {
    if (!uid || !roadmapId || !moduleId) return null;
    const moduleRef = doc(db, 'users', uid, 'roadmaps', roadmapId, 'modules', moduleId);
    const moduleSnap = await getDoc(moduleRef);

    // If already completed, return existing status without re-awarding XP
    if (moduleSnap.exists() && moduleSnap.data().completed) {
      return { module: moduleSnap.data(), awardedXP: 0, isNew: false };
    }

    const completedModule = {
      moduleId,
      title: moduleData.title || moduleId,
      status: 'completed',
      completed: true,
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(moduleRef, completedModule, { merge: true });

    // Ensure parent roadmap document exists
    const roadmapRef = doc(db, 'users', uid, 'roadmaps', roadmapId);
    await setDoc(roadmapRef, {
      roadmapId,
      title: moduleData.roadmapTitle || roadmapId,
      status: 'in_progress',
      updatedAt: serverTimestamp()
    }, { merge: true });

    // Record activity event for idempotency
    const activityId = `mod_${roadmapId}_${moduleId}`;
    const activityRef = doc(db, 'users', uid, 'activity', activityId);
    await setDoc(activityRef, {
      activityId,
      activityType: 'module_completed',
      relatedItemId: moduleId,
      timestamp: serverTimestamp(),
      metadata: { roadmapId, xpAwarded: xpReward }
    }, { merge: true });

    // Award XP atomically
    const xpResult = await progressService.awardXP(uid, xpReward, 'module');

    return { module: completedModule, awardedXP: xpReward, isNew: true, ...xpResult };
  },

  /**
   * Live real-time listener for modules in a roadmap
   */
  subscribeToRoadmapModules(uid, roadmapId, callback) {
    if (!uid || !roadmapId) return () => {};
    const modulesRef = collection(db, 'users', uid, 'roadmaps', roadmapId, 'modules');
    return onSnapshot(modulesRef, (snap) => {
      const modules = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(modules);
    }, (err) => {
      console.warn('Roadmap modules subscription error:', err);
    });
  }
};

export default roadmapService;

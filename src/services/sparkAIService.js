/**
 * SparkAI Client Service for TechSpark
 * Bridges Frontend, Server-side AI API, and Firebase Persistence
 */

import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase.js';
import { roadmapService } from './roadmapService.js';

const LOCAL_STORAGE_KEY = 'techspark_sparkai_roadmaps_v1';
const ACTIVE_ROADMAP_KEY = 'techspark_sparkai_active_id';

function getLocalRoadmaps() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveLocalRoadmaps(list) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('LocalStorage save failed:', e);
  }
}

export const sparkAIClient = {
  /**
   * Check Server AI Health
   */
  async checkHealth() {
    try {
      const res = await fetch('/api/sparkai/health');
      if (!res.ok) return { ok: false, status: 'error' };
      return await res.json();
    } catch (e) {
      return { ok: false, error: e.message };
    }
  },

  /**
   * Generate a structured roadmap via server-side AI
   */
  async generateRoadmap({ topic, level, goal, dailyTime, priorKnowledge, timeframe }) {
    const res = await fetch('/api/sparkai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, level, goal, dailyTime, priorKnowledge, timeframe })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Failed to generate roadmap from SparkAI');
    }

    return data.roadmap;
  },

  /**
   * Ask the SparkAI mentor a follow-up question
   */
  async askMentor({ message, roadmapContext, history = [] }) {
    const res = await fetch('/api/sparkai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, roadmapContext, history })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'SparkAI mentor unavailable');
    }

    return data;
  },

  /**
   * Save a roadmap to Firebase Firestore or LocalStorage
   */
  async saveRoadmap(roadmap, uid = auth.currentUser?.uid) {
    if (!roadmap || !roadmap.id) return null;

    // 1. Always save to LocalStorage cache
    const locals = getLocalRoadmaps().filter(r => r.id !== roadmap.id);
    locals.unshift(roadmap);
    saveLocalRoadmaps(locals);
    localStorage.setItem(ACTIVE_ROADMAP_KEY, roadmap.id);

    // 2. Persist to Firestore if authenticated
    if (uid) {
      try {
        const ref = doc(db, 'users', uid, 'ai_roadmaps', roadmap.id);
        await setDoc(ref, {
          ...roadmap,
          userId: uid,
          updatedAt: serverTimestamp()
        }, { merge: true });
      } catch (err) {
        console.warn('Firestore roadmap save error (using local cache):', err);
      }
    }

    return roadmap;
  },

  /**
   * Get all saved roadmaps for the current user
   */
  async getSavedRoadmaps(uid = auth.currentUser?.uid) {
    const locals = getLocalRoadmaps();

    if (!uid) {
      return locals;
    }

    try {
      const colRef = collection(db, 'users', uid, 'ai_roadmaps');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const remoteList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Merge and deduplicate
        const map = new Map();
        locals.forEach(r => map.set(r.id, r));
        remoteList.forEach(r => map.set(r.id, r));
        const merged = Array.from(map.values());
        saveLocalRoadmaps(merged);
        return merged;
      }
    } catch (err) {
      console.warn('Firestore fetch error, falling back to local cache:', err);
    }

    return locals;
  },

  /**
   * Toggle completion of a specific topic in a roadmap
   * Awards XP atomically via TechSpark roadmapService
   */
  async toggleTopicCompletion(roadmap, phaseId, topicId, completed = true, uid = auth.currentUser?.uid) {
    if (!roadmap || !roadmap.phases) return { roadmap, xpResult: null };

    let targetTopic = null;
    let targetPhase = null;

    roadmap.phases.forEach(phase => {
      if (phase.id === phaseId || !phaseId) {
        if (Array.isArray(phase.topics)) {
          phase.topics.forEach(t => {
            if (t.id === topicId) {
              t.completed = completed;
              targetTopic = t;
              targetPhase = phase;
            }
          });
        }
      }
    });

    // Compute progress stats
    let totalTopics = 0;
    let completedTopics = 0;
    roadmap.phases.forEach(p => {
      (p.topics || []).forEach(t => {
        totalTopics++;
        if (t.completed) completedTopics++;
      });
    });
    roadmap.progressPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    // Save updated state
    await this.saveRoadmap(roadmap, uid);

    // If marked complete and user authenticated, award XP through TechSpark's progress engine
    let xpResult = null;
    if (completed && uid && targetTopic) {
      try {
        xpResult = await roadmapService.completeModule(
          uid,
          roadmap.id,
          topicId,
          {
            title: targetTopic.title,
            roadmapTitle: roadmap.title,
            phaseTitle: targetPhase ? targetPhase.title : 'AI Roadmap'
          },
          75 // 75 XP per completed topic
        );
      } catch (err) {
        console.warn('XP award error:', err);
      }
    }

    return { roadmap, xpResult };
  },

  /**
   * Delete a saved roadmap
   */
  async deleteRoadmap(roadmapId, uid = auth.currentUser?.uid) {
    if (!roadmapId) return;

    // Remove from local cache
    const locals = getLocalRoadmaps().filter(r => r.id !== roadmapId);
    saveLocalRoadmaps(locals);

    if (localStorage.getItem(ACTIVE_ROADMAP_KEY) === roadmapId) {
      localStorage.removeItem(ACTIVE_ROADMAP_KEY);
    }

    // Remove from Firestore if authenticated
    if (uid) {
      try {
        const ref = doc(db, 'users', uid, 'ai_roadmaps', roadmapId);
        await deleteDoc(ref);
      } catch (e) {
        console.warn('Firestore delete error:', e);
      }
    }
  }
};

export default sparkAIClient;

import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  sendPasswordResetEmail, 
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { auth } from '../lib/firebase.js';
import { getOrCreateStudentProfile, updateLastLogin } from './userService.js';

export const authService = {
  /**
   * Register a new student account using Email and Password
   */
  async register(email, password, displayName, extraData = {}) {
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;

    // Set displayName on Firebase User
    if (displayName) {
      await updateProfile(user, { displayName });
    }

    // Initialize the student's Firestore profile and safe defaults
    const profile = await getOrCreateStudentProfile(user.uid, {
      displayName: displayName || email.split('@')[0],
      email: user.email,
      photoURL: user.photoURL || '',
      educationLevel: extraData.educationLevel || 'Undergraduate',
      interests: extraData.interests || ['Artificial Intelligence', 'Robotics'],
      selectedLearningGoals: extraData.selectedLearningGoals || ['Master Foundations', 'Build Capstones']
    });

    return { user, profile };
  },

  /**
   * Log in with Email and Password
   */
  async login(email, password) {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;

    // Update lastLogin timestamp without resetting progress
    await updateLastLogin(user.uid);

    // Retrieve the student's existing profile
    const profile = await getOrCreateStudentProfile(user.uid, {
      displayName: user.displayName || email.split('@')[0],
      email: user.email
    });

    return { user, profile };
  },

  /**
   * Sign in with Google provider
   */
  async signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const userCredential = await signInWithPopup(auth, provider);
    const user = userCredential.user;

    await updateLastLogin(user.uid);

    const profile = await getOrCreateStudentProfile(user.uid, {
      displayName: user.displayName || user.email.split('@')[0],
      email: user.email,
      photoURL: user.photoURL || ''
    });

    return { user, profile };
  },

  /**
   * Logout current student
   */
  async logout() {
    return await signOut(auth);
  },

  /**
   * Send password recovery email
   */
  async resetPassword(email) {
    return await sendPasswordResetEmail(auth, email.trim());
  },

  /**
   * Observer for persistent auth-state changes across refreshes
   */
  onAuthStateChanged(callback) {
    return onAuthStateChanged(auth, callback);
  },

  /**
   * Get currently authenticated user
   */
  getCurrentUser() {
    return auth.currentUser;
  }
};

export default authService;

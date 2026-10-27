export interface StudentProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  educationLevel: 'High School' | 'Undergraduate' | 'Graduate' | 'Self-taught' | string;
  interests: string[];
  selectedLearningGoals: string[];
  createdAt: number | any;
  updatedAt: number | any;
  lastLoginAt: number | any;
  onboardingCompleted: boolean;
  accountStatus: 'active' | 'suspended' | 'pending';
}

export interface StudentProgressSummary {
  totalXP: number;
  currentLevel: number;
  completedLessonsCount: number;
  completedModulesCount: number;
  completedChallengesCount: number;
  completedGameLevelsCount: number;
  updatedAt: number | any;
}

export interface RoadmapModule {
  moduleId: string;
  title: string;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  completed: boolean;
  completedAt?: number | any;
  lastPosition?: number;
  updatedAt: number | any;
}

export interface StudentRoadmap {
  roadmapId: string;
  title: string;
  description: string;
  category: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progressPercentage: number;
  createdAt: number | any;
  updatedAt: number | any;
  modules?: Record<string, RoadmapModule>;
}

export interface AchievementItem {
  achievementId: string;
  title: string;
  description: string;
  unlockedAt: number | any;
  verificationStatus: 'verified' | 'pending';
}

export interface GameProgress {
  gameId: string;
  highestLevelUnlocked: number;
  completedLevels: number[];
  bestScores: Record<string, number>;
  totalPlayTime: number; // in seconds
  updatedAt: number | any;
}

export interface ActivityEvent {
  activityId: string;
  activityType: 'challenge_completed' | 'module_completed' | 'game_won' | 'achievement_unlocked';
  relatedItemId: string;
  timestamp: number | any;
  metadata?: Record<string, any>;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  totalXP: number;
  currentLevel: number;
  updatedAt: number;
}

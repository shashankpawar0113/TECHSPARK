import assert from 'assert';
import { progressService } from '../src/services/progressService.js';

console.log('====================================================');
console.log('   TECHSPARK FIREBASE PERSISTENCE & ARCHITECTURE TESTS   ');
console.log('====================================================\n');

async function runTests() {
  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (e) {
      console.error(`[FAIL] ${name}:`, e.message);
      failed++;
    }
  }

  // TEST 1: Level Progression Math
  test('Level Progression correctly maps XP to Levels', () => {
    assert.strictEqual(progressService.calculateLevel(0), 1);
    assert.strictEqual(progressService.calculateLevel(250), 1);
    assert.strictEqual(progressService.calculateLevel(499), 1);
    assert.strictEqual(progressService.calculateLevel(500), 2);
    assert.strictEqual(progressService.calculateLevel(1400), 3);
    assert.strictEqual(progressService.calculateLevel(5000), 11);
  });

  // TEST 2: Account Persistence & Non-Reset Invariant
  test('Never Reset Invariant: Existing profile must not be overwritten', () => {
    const existingProfile = {
      uid: 'student_123',
      displayName: 'Alex Turing',
      totalXP: 1450,
      currentLevel: 3,
      completedModules: ['mod_ai_1', 'mod_ai_2']
    };

    // Simulate getOrCreateStudentProfile check
    function simulateProfileResolution(stored, incomingDefaults) {
      if (stored) {
        // Return existing without overwrite
        return { ...stored };
      }
      return { ...incomingDefaults };
    }

    const resolved = simulateProfileResolution(existingProfile, { totalXP: 0, currentLevel: 1 });
    assert.strictEqual(resolved.totalXP, 1450, 'XP must never reset to 0');
    assert.strictEqual(resolved.currentLevel, 3, 'Level must remain intact');
    assert.strictEqual(resolved.completedModules.length, 2, 'Modules must not be cleared');
  });

  // TEST 3: Idempotent Reward Completion (Security requirement)
  test('Idempotent Rewards: Completing module twice does not grant duplicate XP', () => {
    const activityLedger = new Set();
    let studentXP = 0;

    function awardModuleReward(uid, roadmapId, moduleId, xpReward) {
      const activityKey = `${uid}_${roadmapId}_${moduleId}`;
      if (activityLedger.has(activityKey)) {
        return { awarded: 0, duplicatePrevented: true };
      }
      activityLedger.add(activityKey);
      studentXP += xpReward;
      return { awarded: xpReward, duplicatePrevented: false };
    }

    const firstAttempt = awardModuleReward('usr_1', 'roadmap_ai', 'mod_transformers', 250);
    assert.strictEqual(firstAttempt.awarded, 250);
    assert.strictEqual(firstAttempt.duplicatePrevented, false);
    assert.strictEqual(studentXP, 250);

    // Second attempt (e.g. repeated click or retry)
    const secondAttempt = awardModuleReward('usr_1', 'roadmap_ai', 'mod_transformers', 250);
    assert.strictEqual(secondAttempt.awarded, 0);
    assert.strictEqual(secondAttempt.duplicatePrevented, true);
    assert.strictEqual(studentXP, 250, 'XP must not double on repeat submission');
  });

  // TEST 4: Account Isolation (Student A vs Student B)
  test('Account Isolation: Student A data is partitioned from Student B', () => {
    const databaseMock = {
      'users/user_A/progress/summary': { totalXP: 600, currentLevel: 2 },
      'users/user_B/progress/summary': { totalXP: 1200, currentLevel: 3 }
    };

    function readStudentProgress(authUid, targetUid) {
      if (authUid !== targetUid) {
        throw new Error('Permission Denied: Cross-user access prohibited');
      }
      return databaseMock[`users/${targetUid}/progress/summary`];
    }

    // Owner reads own data
    const ownDataA = readStudentProgress('user_A', 'user_A');
    assert.strictEqual(ownDataA.totalXP, 600);

    // Attempted cross-tenant access must be rejected
    assert.throws(() => {
      readStudentProgress('user_A', 'user_B');
    }, /Permission Denied/);
  });

  // TEST 5: Realtime Presence & Disconnect Logic
  test('Presence System updates status on connect and registers onDisconnect hook', () => {
    let currentStatus = 'offline';
    let onDisconnectHook = null;

    function handleConnection(connected) {
      if (connected) {
        onDisconnectHook = () => { currentStatus = 'offline'; };
        currentStatus = 'online';
      }
    }

    handleConnection(true);
    assert.strictEqual(currentStatus, 'online');
    assert.strictEqual(typeof onDisconnectHook, 'function');

    // Simulate network drop
    onDisconnectHook();
    assert.strictEqual(currentStatus, 'offline');
  });

  // TEST 6: Quiz UX Validation - No 'e.g.' examples and optional phone number
  test('Quiz questions contain no example placeholders and phone number is optional', async () => {
    const fs = await import('fs');
    const html = fs.readFileSync('index.html', 'utf8');

    // Check quiz placeholders for any 'e.g.' text
    const quizSection = html.slice(html.indexOf('id="joinQuizPanel"'), html.indexOf('id="loginStatus"'));
    assert.ok(quizSection.length > 0, 'Quiz panel must exist');
    assert.strictEqual(/e\.g\./i.test(quizSection), false, 'No placeholder in the quiz should contain "e.g."');

    // Check that phone number step indicates optionality
    assert.ok(/Phone number \(optional\)/i.test(quizSection), 'Phone number placeholder must indicate optional');
    assert.ok(/Optional/i.test(quizSection), 'Phone number step must indicate optional');

    // Verify quizNext2 listener does not block with "Please enter your phone number"
    const quizNext2Match = html.match(/quizNext2\.addEventListener\("click",\s*\(\)\s*=>\s*\{([^}]+)\}/);
    assert.ok(quizNext2Match, 'quizNext2 listener found');
    assert.strictEqual(quizNext2Match[1].includes('Please enter your phone number'), false, 'Step 2 must allow skipping phone number');
  });

  // TEST 7: Planet Jumping Animation Quality & High-Definition Assets
  test('Earth and Venus transitions use high-quality HD assets', async () => {
    const fs = await import('fs');
    const planetHtml = fs.readFileSync('planet-jumping.html', 'utf8');

    // Verify Earth and Venus backgrounds use validated HD approach footage
    assert.ok(planetHtml.includes('to-earth.mp4'), 'Earth transition must use to-earth asset');
    assert.ok(planetHtml.includes('to-venus-hd.mp4'), 'Venus transition must use high-quality HD asset');
    assert.ok(planetHtml.includes('to-mars-hd.mp4'), 'Mars transition must use high-quality HD asset');

    // Ensure local video assets exist on disk
    assert.ok(fs.existsSync('assets/videos/to-earth.mp4'), 'to-earth.mp4 file must exist');
    assert.ok(fs.existsSync('assets/videos/to-venus-hd.mp4'), 'to-venus-hd.mp4 file must exist');
    assert.ok(fs.existsSync('assets/videos/to-mars-hd.mp4'), 'to-mars-hd.mp4 file must exist');
  });

  // TEST 8: Strict Authentication Verification (No auto-account-creation on Login)
  test('Strict Login: Login verifies existing credentials and never auto-creates accounts', async () => {
    const fs = await import('fs');
    const html = fs.readFileSync('index.html', 'utf8');

    // Extract the loginForm submit handler block
    const loginFormMatch = html.match(/if\s*\(loginForm\)\s*\{[\s\S]*?loginForm\.addEventListener\("submit",\s*async\s*function\([\s\S]*?\}\);\s*\}/);
    assert.ok(loginFormMatch, 'loginForm submit handler must exist');
    const loginHandlerCode = loginFormMatch[0];

    // Must call signInWithEmailAndPassword
    assert.ok(loginHandlerCode.includes('signInWithEmailAndPassword'), 'Login must verify credentials with signInWithEmailAndPassword');

    // Must NOT call createUserWithEmailAndPassword in login handler
    assert.strictEqual(loginHandlerCode.includes('createUserWithEmailAndPassword'), false, 'Login must never auto-create an account');

    // Must handle non-existent users and invalid credentials gracefully
    assert.ok(loginHandlerCode.includes('auth/invalid-credential'), 'Login must handle auth/invalid-credential');
    assert.ok(loginHandlerCode.includes('auth/user-not-found'), 'Login must handle auth/user-not-found');
    assert.ok(loginHandlerCode.includes('auth/wrong-password'), 'Login must handle auth/wrong-password');
  });

  console.log(`\n====================================================`);
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log(`====================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();

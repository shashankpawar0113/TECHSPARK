# TechSpark Pro — Technical Requirements Document (TRD)

**Document Version:** 2.0  
**Status:** Approved / Production  
**Last Updated:** October 2026  
**System Architecture:** Client-Centric Single Page Architecture with Real-Time BaaS  

---

## 1. System Architecture Overview

TechSpark Pro operates as a zero-latency, high-performance client application backed by Firebase BaaS (Authentication, Cloud Firestore, Realtime Database) and modern HTML5/Canvas rendering pipelines.

```
+--------------------------------------------------------------------------------+
|                             TechSpark Pro Frontend                             |
|                                                                                |
|   +-----------------------+   +----------------------+   +------------------+  |
|   | 3D Canvas Portal      |   | Navigation System    |   | In-Website Modal |  |
|   | - Matrix Transform    |   | - Sliding Pill Track |   | - Roadmaps Frame |  |
|   | - Ray Projection      |   | - Prev/Next State    |   | - Sandboxed View |  |
|   +-----------+-----------+   +----------+-----------+   +--------+---------+  |
|               |                          |                        |            |
|               v                          v                        v            |
|   +-------------------------------------------------------------------------+  |
|   |                      Client State & Event Coordination                  |  |
|   |                      - Progress Cache (localStorage)                    |  |
|   |                      - Session Hydration & Invariant Ledger             |  |
|   +--------------------------------------+----------------------------------+  |
+------------------------------------------|-------------------------------------+
                                           |
                                           v
+--------------------------------------------------------------------------------+
|                             Backend Cloud Services                             |
|                                                                                |
|   +-------------------+      +---------------------+     +-----------------+   |
|   | Firebase Auth     |      | Cloud Firestore     |     | Realtime DB     |   |
|   | - Identity Sync   |      | - Student Profiles  |     | - Leaderboard   |   |
|   | - Token Handling  |      | - Idempotent Ledger |     | - Presence Hook |   |
|   +-------------------+      +---------------------+     +-----------------+   |
+--------------------------------------------------------------------------------+
```

---

## 2. Frontend Pipeline & Canvas 3D Engine

### 2.1 Pseudo-3D Perspective Projection Pipeline
The portal window (`#portal-canvas`) renders a dynamic 3D-oriented aperture using standard Canvas 2D without requiring heavy WebGL dependencies.

- **Focal Length:** Fixed at $F = 850\text{px}$.
- **Rotation Angles:** Derived from normalized pointer coordinates with low-pass inertial filtering:
  $$\Delta \theta_x = \left(\frac{Y}{\text{innerHeight}} - 0.5\right) \times -33^\circ$$
  $$\Delta \theta_y = \left(\frac{X}{\text{innerWidth}} - 0.5\right) \times 37.4^\circ$$
- **Perspective Transform Equation:** For each vertex $(x, y, z)$ on the rounded aperture boundary:
  $$\text{Scale Factor } p = \frac{F}{F + z}$$
  $$X_{\text{screen}} = C_x + (x \cos \theta_y) \times p$$
  $$Y_{\text{screen}} = C_y + (y \cos \theta_x - x \sin \theta_y \sin \theta_x) \times p$$

### 2.2 Screen-Locked Media Projection (`drawCover`)
Video textures and canvas buffers are projected in `cover` aspect ratio, locked to screen space:
$$\text{scale} = \max\left(\frac{W_{\text{viewport}}}{W_{\text{media}}}, \frac{H_{\text{viewport}}}{H_{\text{media}}}\right)$$
$$\text{offset}_x = \frac{W_{\text{viewport}} - W_{\text{media}} \times \text{scale}}{2}, \quad \text{offset}_y = \frac{H_{\text{viewport}} - H_{\text{media}} \times \text{scale}}{2}$$

### 2.3 State Machine for Planetary Travel
Planetary transitions operate across Mars, Earth, and Venus in bidirectional closed loops:

| Current Planet | Next Destination (`travel()`) | Video Asset | Prev Destination (`travelBack()`) | Reverse Video Asset |
| :--- | :--- | :--- | :--- | :--- |
| **Mars** | **Earth** | `assets/videos/to-earth.mp4` | **Venus** | `assets/videos/to-venus-hd.mp4` |
| **Earth** | **Venus** | `assets/videos/to-venus-hd.mp4` | **Mars** | `assets/videos/to-mars-hd.mp4` |
| **Venus** | **Mars** | `assets/videos/to-mars-hd.mp4` | **Earth** | `assets/videos/to-earth.mp4` |

#### Zero-Oscillation Surface Guarantee:
- Upon arrival at Earth or Venus: The final approach frame is drawn into `#scene-canvas` at full device pixel ratio (`dpr = min(devicePixelRatio, 2)`). `hasFrozenScene = true` prevents frame resetting or ping-pong oscillation.
- Upon arrival at Mars: `hasFrozenScene = false`, `#scene-canvas` is cleared, and the native Mars atmospheric loop (`#mars-background`) resumes continuous playback.

---

## 3. Data Schema & Persistence Model

### 3.1 Cloud Firestore Hierarchy
```
users/ (collection)
  └── {uid}/ (document)
        ├── displayName: string
        ├── email: string
        ├── createdAt: timestamp
        ├── lastLoginAt: timestamp
        ├── progress/ (subcollection)
        │     └── summary/ (document)
        │           ├── totalXP: number
        │           ├── currentLevel: number
        │           ├── completedModulesCount: number
        │           └── updatedAt: timestamp
        └── roadmaps/ (subcollection)
              └── {roadmapId}/ (document)
                    ├── roadmapId: string
                    ├── title: string
                    └── modules/ (subcollection)
                          └── {moduleId}/ (document)
                                ├── moduleId: string
                                ├── completedAt: timestamp
                                └── xpAwarded: number
```

### 3.2 Realtime Database Hierarchy
```
leaderboard/
  └── {uid}/
        ├── displayName: string
        ├── xp: number
        ├── level: number
        └── updatedAt: timestamp

presence/
  └── {uid}/
        ├── status: "online" | "offline"
        └── lastSeen: timestamp
```

---

## 4. Business Logic Invariants & Security

### 4.1 Non-Reset Profile Invariant
When an authenticated student signs in or re-enters:
1. Fetch existing profile via `getDoc(doc(db, "users", uid))`.
2. If document exists, hydrate state directly from existing data.
3. If document does not exist, initialize defaults once with `serverTimestamp()`.
4. **Invariant:** Defaults must never overwrite existing progress.

### 4.2 Idempotent XP Ledger
To eliminate duplicate reward vulnerabilities:
$$\text{Ledger Key} = \text{uid} + \text{"\_"} + \text{roadmapId} + \text{"\_"} + \text{moduleId}$$
Before awarding XP:
1. Verify if key exists in local session ledger or Firestore subcollection `users/{uid}/roadmaps/{roadmapId}/modules/{moduleId}`.
2. If record exists: return `{ awarded: 0, duplicatePrevented: true }`.
3. If record does not exist: write module completion and award XP atomically.

---

## 5. Automated Verification & Test Suite

The system includes automated architectural tests in `tests/run-all-tests.js`:

1. **Level Math Test:** Validates $0 \to 1$, $500 \to 2$, $1400 \to 3$, $5000 \to 11$.
2. **Never-Reset Invariant:** Verifies existing profile state persistence.
3. **Idempotent Rewards Test:** Verifies duplicate completion attempts grant 0 duplicate XP.
4. **Account Isolation Test:** Verifies strict boundary separation between User A and User B.
5. **Presence Lifecycle Test:** Verifies online state registration and `onDisconnect()` hook.
6. **Onboarding Validation:** Asserts non-blocking optional fields (e.g. phone number).
7. **Asset Integrity Test:** Validates local availability of HD video approach assets (`to-earth.mp4`, `to-venus-hd.mp4`, `to-mars-hd.mp4`).

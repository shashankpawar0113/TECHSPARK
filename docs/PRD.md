# TechSpark Pro — Product Requirements Document (PRD)

**Document Version:** 2.0  
**Status:** Approved / Production  
**Last Updated:** October 2026  
**Target Platform:** Web (Desktop, Tablet, Mobile)  

---

## 1. Executive Summary & Vision

**TechSpark Pro** is a next-generation gamified STEM learning platform and 3D web experience designed to make deep technology and computer science intuitive, immersive, and hands-on. Traditional online education suffers from passive video fatigue, disjointed syllabi, and low completion rates. TechSpark Pro solves this by blending a cinematic, canvas-driven 3D cosmic exploration portal with structured interactive learning roadmaps, real-time code verification, XP progression, and live community leaderboards.

---

## 2. Problem Statement & Market Opportunity

| Challenge in Traditional EdTech | TechSpark Pro Solution |
| :--- | :--- |
| **Passive Consumption:** Video-centric courses result in <7% completion rates. | **Active Experimentation:** Interactive roadmaps with integrated coding challenges and instant feedback. |
| **Intimidation by Complex Topics:** Quantum computing, AI kernels, and robotics feel overwhelming. | **Gamified Mastery:** Granular prerequisite graphs, micro-modules, and leveling systems that make complex subjects approachable. |
| **Disjointed Progression:** Learners lack visibility into where skills connect. | **Connected Knowledge Maps:** Visual learning trees with clear prerequisite connections and capstone benchmarks. |
| **Dry User Experience:** Stiff, corporate course management systems. | **Cinematic Immersive Portal:** Full-viewport 3D cosmic portal ("Planet Jumping") creating awe and engagement from first touch. |

---

## 3. User Personas

### Persona A: Alex (The Aspiring AI Engineer)
- **Background:** Computer Science undergraduate aiming to specialize in Machine Learning and GPU systems.
- **Goals:** Understand transformer architectures from mathematical tensors to CUDA kernel optimization.
- **Frustrations:** Disconnected tutorials with no structured roadmap or verified progress.
- **TechSpark Role:** Follows the *Neural Systems & LLMs* interactive roadmap and solves verified module challenges.

### Persona B: Priya (The Self-Taught Developer)
- **Background:** High school student fascinated by robotics and embedded hardware.
- **Goals:** Learn sensor fusion, ROS 2, and embedded C++ through hands-on project milestones.
- **Frustrations:** Theoretical textbooks with no immediate execution or visual incentive.
- **TechSpark Role:** Explores the *Autonomous Cybernetics* track and earns XP badges to track mastery.

### Persona C: Marcus (The Competitive Lifelong Learner)
- **Background:** Software professional exploring Quantum Computing and High-Performance Systems.
- **Goals:** Tackle mathematically rigorous concepts at his own pace while competing on global leaderboards.
- **TechSpark Role:** Completes capstone challenges, maintains daily streaks, and climbs the real-time leaderboard.

---

## 4. Feature Specifications

### 4.1 Immersive 3D Space Portal ("Planet Jumping")
- **Purpose:** Serve as the cinematic landing and transition portal, transporting learners between thematic knowledge realms.
- **Interactions:**
  - Full-viewport 3D portal with smooth dynamic camera tilt responding to pointer movement with realistic inertia.
  - Smooth hyperspace travel animations linking the planetary destinations (**Mars**, **Earth**, **Venus**) in continuous circular loops.
  - Dedicated **Bottom-Left Back Navigation Pill** (`#navBack`) with reverse hyperspace transitions, surface scale pull-back, and dynamic destination labels (`← Earth`, `← Mars`, `← Venus`).
  - Top-Right Frosted Navigation Bar with a **magnetic sliding pill** that follows hover states smoothly without resetting to default on mouseleave.
  - Zero-flicker planetary surface rendering freezing the high-definition arrival frame upon landing.

### 4.2 Integrated Interactive Learning Roadmaps
- **Purpose:** Provide structured, visual, node-based knowledge trees for specialized technical domains.
- **Key Capabilities:**
  - Embedded inside the website via a dedicated glassmorphism viewer (`#roadmapModal`) triggered directly from the navigation bar.
  - Multi-tiered topic graphs spanning Foundations, Core Concepts, Intermediate Implementations, and Advanced Capstones.
  - Full keyboard accessibility (ESC to close) and fluid modal scale transitions.

### 4.3 Gamification & Progression Engine
- **Progression Math:**
  $$\text{Level} = \left\lfloor \frac{\text{Total XP}}{500} \right\rfloor + 1$$
- **Reward Mechanics:**
  - Module completion awards (+150 XP to +250 XP).
  - Capstone projects (+500 XP).
  - Daily active streak multipliers.
- **Invariants:**
  - **Zero-Overwrite Rule:** Authenticated returning students never have their XP, level, or badges overwritten by new sessions.
  - **Idempotency Guarantee:** Duplicate submissions of completed modules or challenges award zero duplicate XP, preventing progression exploits.

### 4.4 Hands-On Coding Challenges
- In-browser code editor with instant test runner and output verification.
- Dynamic test execution validating time complexity, memory constraints, and edge cases.
- Automated XP awarding linked directly to the student profile.

### 4.5 Real-Time Leaderboards & Presence System
- Global and tier-based live leaderboards backed by Firebase Realtime Database.
- Real-time presence indicators tracking active concurrent learners (`online` / `offline` via `onDisconnect`).

---

## 5. Non-Functional Requirements

- **Performance:** Sub-1000ms Time-to-Interactive (TTI), consistent 60 FPS canvas animation loop, and <50ms UI response time.
- **Reliability:** Idempotent database writes and offline-resilient local storage fallback.
- **Security:** Granular Firestore security rules enforcing complete account isolation (`request.auth.uid == userId`).
- **Aesthetics & Usability:** Premium dark aesthetic, harmonious typography (Aalto, Inter, SF Pro), and custom micro-interactions.

---

## 6. Success Metrics & KPIs

| Metric | Target Goal | Measurement Method |
| :--- | :--- | :--- |
| **Module Completion Rate** | > 42% (Industry average: ~6%) | Percentage of started roadmaps reaching Level 3+ |
| **Day 7 Student Retention** | > 35% | Firebase Auth returning sessions |
| **Challenge Success Rate** | > 65% first-attempt passes | Automated test execution analytics |
| **FPS Stability** | 60 FPS on standard desktop GPUs | Canvas requestAnimationFrame benchmark |

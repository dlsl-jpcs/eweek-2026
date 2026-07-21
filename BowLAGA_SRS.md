# Software Requirements Specification (SRS)

## 1. Introduction
### 1.1 Purpose
This document specifies the software requirements for BowLAGA, a web-based, mobile-optimized arcade archery game. The intended audience for this document includes the development team, project managers, and event stakeholders. This system is expected to deliver a timed, high-score-based competitive gaming experience while strictly controlling player access via pre-defined codes.

### 1.2 Document Conventions
This document uses the MoSCoW prioritization method (Must-have, Should-have, Could-have, Won't-have) for specific functional requirements to guide the development phases.

### 1.3 Intended Audience and Reading Suggestions
Developers and UI/UX designers should focus heavily on Section 3 (External Interfaces), Section 2.5 (Technology Stack), and Section 4 (System Features). Stakeholders and event organizers should review Section 2 (Overall Description) and Section 4.5/4.6 regarding leaderboards and the admin dashboard.

### 1.4 Product Scope
BowLAGA is an event-based mobile web game where players assume the role of the goddess Artemis. The objective is to shoot mythical beasts to accumulate the highest possible score before time runs out, while avoiding friendly animals. The scope includes the core game loop, a combo-multiplier system, a global leaderboard for the top three players, a secure player authentication gateway, and an administrative dashboard. Explicitly out of scope are multiplayer co-op modes, in-app purchases, and persistent user accounts beyond the event's duration.

## 2. Overall Description
### 2.1 Product Perspective
BowLAGA is a new, standalone web application developed specifically for a competitive event. It is designed to be lightweight and accessible entirely via mobile and tablet web browsers without requiring an app store download.

### 2.2 Product Functions
*   **Player Authentication Gate:** Validates entry using one of 25 hard-coded access codes.
*   **Core Gameplay:** A tap-to-shoot mechanic targeting dynamically spawning entities in a forest environment.
*   **Dynamic Scaling:** Automatically increases the spawn and despawn rates of targets as the timer progresses.
*   **Combo & Scoring Engine:** Tracks successive hits, calculates multipliers, and applies point deductions.
*   **Leaderboard System:** Records, processes, and displays the top three final scores at the end of a session.
*   **Admin Dashboard:** A secured portal for organizers to manage the event and view leaderboards.

### 2.3 User Classes and Characteristics
*   **Players:** Event participants using mobile devices or tablets. They require zero technical expertise and interact solely through touch inputs.
*   **Administrators:** Event organizers who require secure access to monitor the leaderboard and system status.

### 2.4 Operating Environment
The application must run smoothly on modern mobile web browsers (Chrome, Safari, Firefox) on both iOS and Android operating systems, specifically optimized for tablet and smartphone viewports.

### 2.5 Technology Stack & Architecture
To ensure high-performance rendering and modern serverless data management, the application will leverage the following tech stack:
*   **Front-End Application Layer:** 
    *   *React.js with TypeScript:* Powers the component-based UI (Authentication, Dashboard, HUD). TypeScript ensures strict type safety across the application.
    *   *HTML5 Canvas API:* Rendered via React `useRef` hooks to bypass standard DOM reconciliation, allowing the core game engine to natively draw targets and effects at a stable 60 FPS.
    *   *Tailwind CSS:* A utility-first CSS framework for rapid, responsive UI styling and implementing the required visual themes.
*   **Back-End API Layer (Serverless):**
    *   *Next.js API Routes (Node.js):* Replaces traditional server architectures by providing serverless endpoints. It handles entry code authentication, secure PIN validation for the admin dashboard, and validates incoming score payloads before writing to the database.
*   **Database (Data Persistence Layer):**
    *   *Supabase (PostgreSQL):* An open-source, scalable relational database used to store valid access codes, track their usage status, and maintain the event's high-score records for real-time leaderboard querying. It provides modern RESTful APIs out of the box while retaining the structure of SQL.

### 2.6 Design and Implementation Constraints
*   The game must strictly enforce a limit of 25 valid entry codes.
*   The game relies entirely on touch events (tapping) rather than mouse clicks.
*   All client-side game state computations must transmit their final payloads to the serverless API for sanity validation before execution in Supabase.

## 3. External Interface Requirements
### 3.1 User Interfaces
*   **Authentication Screen:** A minimalist screen with a single text input field for the entry code and an "Enter" button.
*   **Game Interface:** A 2D forest background. The UI overlay must display the current Score (top left), Combo Multiplier (top center), and remaining Time (top right).
*   **Admin Dashboard:** The administrative interface will feature a clean, night-themed aesthetic utilizing dark backgrounds (e.g., dark grays or deep blues) and high-contrast text to minimize eye strain for event monitors operating in dimly lit event spaces. It will include a PIN/Password entry screen and a main view displaying the active 25 codes and the leaderboard.

### 3.2 Hardware Interfaces
No specialized external hardware interfaces are required; the system relies entirely on the host device's capacitive touchscreen.

## 4. System Features

### 4.1 Game Access & Authentication
#### 4.1.1 Description and Priority
Players must enter a valid access code to play. Priority: Must-have.
#### 4.1.2 Functional Requirements
*   **REQ-1.1:** The Next.js API layer must validate user input against a secure array of exactly 25 unique, alphanumeric access codes stored in Supabase.
*   **REQ-1.2:** If an invalid or previously used code is submitted, the API must return an error response, and the React front-end must deny access to the game loop.
*   **REQ-1.3:** A player cannot access the game lobby or gameplay screen without passing this validation gate.

### 4.2 Core Gameplay Loop
#### 4.2.1 Description and Priority
The primary tap-to-shoot mechanic and session timer. Priority: Must-have.
#### 4.2.2 Functional Requirements
*   **REQ-2.1:** The game session must enforce a strict, predefined time limit of exactly **1 minute (60 seconds)** per round, managed by a localized React/Canvas loop.
*   **REQ-2.2:** The game must automatically terminate the session, freeze the Canvas renderer, and package the score the moment the timer reaches zero.
*   **REQ-2.3:** Players interact with targets by tapping their screen, which immediately registers as an arrow shot at that specific coordinate.

### 4.3 Target Spawning & Dynamic Difficulty
#### 4.3.1 Description and Priority
Targets spawn from bushes, trunks, or leaves and remain on screen briefly. Priority: Must-have.
#### 4.3.2 Functional Requirements
*   **REQ-3.1:** The system must randomly spawn targets across predefined anchor points (bushes, tree trunks, canopy).
*   **REQ-3.2:** The system must spawn **Hostile Targets** (Minotaurs, Gryphons, Manticores, Hydras). *Note: These variants are purely cosmetic for design purposes and behave identically in mechanics.*
*   **REQ-3.3:** The system must spawn **Friendly Targets** (Stags, Rabbits, Fawns, Owls).
*   **REQ-3.4:** As the 60-second timer decreases, the system must programmatically reduce the delay between target spawns (appear faster) and reduce the time a target remains on screen (disappear quicker).

### 4.4 Scoring & Combo Engine
#### 4.4.1 Description and Priority
Calculates points, penalizes mistakes, and manages the combo streak. Priority: Must-have.
#### 4.4.2 Functional Requirements
*   **REQ-4.1:** Tapping a Hostile Target grants a flat base score of **100 points**, multiplied by the current combo streak.
*   **REQ-4.2:** Consecutive successful hits on Hostile Targets must increment the combo streak by 1.
*   **REQ-4.3:** Tapping a Friendly Target must deduct a substantial, predetermined number of points from the total score.
*   **REQ-4.4:** The combo streak must instantly reset to zero if the player: (a) misses a tap entirely, (b) fails to tap a Hostile Target before it disappears, or (c) taps a Friendly Target.

### 4.5 Event Leaderboard & Data Flow
#### 4.5.1 Description and Priority
Processes the transmission, tracking, and fetching of scores via serverless endpoints. Priority: Must-have.
#### 4.5.2 Functional Requirements
*   **REQ-5.1:** At the conclusion of the 60-second round, the front-end must execute a secure HTTP POST request, transmitting the final score payload to the Next.js API.
*   **REQ-5.2:** The Next.js API must evaluate the incoming payload against basic mathematical constraints (sanity validation checks) to verify the legitimacy of the score before committing the data row to Supabase.
*   **REQ-5.3:** The front-end must execute an HTTP GET request to fetch and display a public global leaderboard showcasing only the Top 3 highest scores.

### 4.6 Admin Dashboard
#### 4.6.1 Description and Priority
A secure backend portal for event organizers. Priority: Must-have.
#### 4.6.2 Functional Requirements
*   **REQ-6.1:** Access to the React dashboard route must be securely gated by a PIN or password, validated against environmental variables or secure Supabase Row Level Security (RLS) policies.
*   **REQ-6.2:** The dashboard must fetch data from Supabase to display the real-time Top 3 leaderboard rankings.
*   **REQ-6.3:** The dashboard must allow the admin to view the state of the 25 access codes, identifying which ones have been utilized.

## 5. Other Nonfunctional Requirements
### 5.1 Performance Requirements
The Canvas application must maintain a steady frame rate (minimum 30 FPS, target 60 FPS) on mobile browsers to ensure tap registration is instantaneous. Next.js API cold start times must be optimized or mitigated to prevent delay during score submission.

### 5.2 Security Requirements
*   The 25 access codes and the Admin PIN must be securely managed via server-side environment variables or protected database policies, never exposed within the bundled client-side JavaScript.
*   Score submissions to the API must be verified via secure session tokens tied to the initial entry validation gate to mitigate external request forgery or payload manipulation.

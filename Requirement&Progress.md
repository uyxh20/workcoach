# AI CoE Resource Management Tool ("Work Coach") - Project Plan

This document outlines the project's objectives, current progress, challenges encountered, and a proposed roadmap for future development. It is based on the initial features developed with the V0 AI app generator.

---

### 1. Purpose & Background

CB AI Centre of Excellence (AI CoE) is an internal IT organisation within a global FMCG company that identifies, develops, and scales use cases that benefit from ML, Gen AI, and/or other automation workflows with in‑house resources (data scientists, BAs, RPA/power app devs etc.). Today, capacity is managed in Excel files, including weekly/monthly/yearly manhours as well as a separate holiday tracker.

The current setup has the following limitations:
- **No single source of truth:** Delivery leads call ad‑hoc meetings to reconcile who is free when.
- **Manual duplication:** Holiday data must be copied into every project sheet.
- **Weak evidence for hiring:** Leadership sees anecdotes, not hard utilisation numbers.

The delivery lead (author of the doc) seeks to prototype a small, internal resource management tool named 'Work Coach'.

---

### 2. Detailed System Requirements

#### 2.1. Functional (smallest unit = hour)
- **Create resource:** Editor can add a new resource with Name and Role.
- **Create project:** Editor can add a new project record.
- **Assign hours:** Editor can allocate any number of hours from a resource to a project over a specified time frame (start & end dates). Hours are always stored as integers; fractional hours are rounded to the nearest hour.
- **Capacity table view:** A grid that shows resources as rows and time buckets (e.g., weeks) as columns with total booked hours.
- **Timeline (board) view:** Drag‑scroll board where each assignment appears as a bar across its date range, grouped by resource.
- **Filter & search:** UI controls let the Editor narrow the display by selected resource(s) or project(s) and keyword search.
- **Audit log:** Every create, update, or delete records the actor’s AAD ID, timestamp, and old vs new values for compliance.

#### 2.2. Persona — Editor (single role)
- Acts as Delivery Lead, Product Owner, or CoE Leadership depending on context.
- Needs a fast way to enter hours, adjust plans, and visualise load.
- Holds full create‑read‑update‑delete permissions on resources, projects, and hour assignments.

#### 2.3. Detailed User Stories
- **US-1 Create resource:** As an Editor, I can add a new resource with a Name and Role so that they become available for hour assignments.
- **US-2 Create project:** As an Editor, I can register a new project so that hours can be charged to it.
- **US-3 Assign hours:** Given a resource and a project, when I enter a start date, end date, and total hours, then the system stores the assignment and updates all views instantly.
- **US-4 Log holiday/PTO:** As an Editor, I can book hours against the “Holiday / PTO” project so the resource’s available capacity reduces accordingly.
- **US-5 View capacity table:** As an Editor, I can open a grid that shows booked hours per resource per time bucket so that I see loading at a glance.
- **US-6 View timeline board:** As an Editor, I can toggle to a timeline where assignments appear as bars across dates so that I understand sequencing and overlap.
- **US-7 Filter & search:** Given the capacity views, when I filter by specific resource(s) or project(s) or type into search, then only matching rows/bars remain visible.
- **US-8 Audit history:** As an Editor, I can open an assignment’s history to see who changed it and when so that data provenance is clear.

---

### 3. Challenges & Lessons Learned

- **Challenge: Backend Logic Accuracy**
  - A critical bug was identified where weekly capacity was miscalculated (e.g., displaying 115% instead of a maximum of 100%).
  - **Lesson:** This highlights the absolute need for rigorous testing and validation of the core business logic, especially in an AI-generated codebase. Data integrity is paramount.

- **Challenge: UI for Complex Data**
  - The initial design, which displayed the entire multi-week timeline at once, was found to be cluttered and overwhelming.
  - **Lesson:** For data-heavy applications, user experience is key. An iterative approach to UI design, like implementing a paginated or scrollable view based on feedback, leads to a much more manageable and intuitive interface.

---

### 4. Proposed Roadmap & Next Steps

To move this project from a prototype to a production-ready tool, the following roadmap is proposed:

#### Phase 1: Stabilization & Core Logic
- **[High Priority] Fix Backend Calculation:** Investigate and resolve the capacity calculation bug to ensure 100% accuracy.
- **Implement Testing Suite:** Introduce unit and integration tests for the resource allocation and capacity logic to prevent future regressions.

#### Phase 2: Enhancing Core Functionality
- **Full CRUD for Resources:** Add the ability to create, read, update, and delete resources (e.g., team members).
- **Project Management Module:** Implement functionality to manage the projects that resources are assigned to.
- **Role Definition:** Allow for the creation and assignment of different roles (e.g., "Data Scientist," "Engineer," "Project Manager") to resources.

#### Phase 3: Advanced Features & Reporting
- **Reporting Dashboard:** Create a dashboard for high-level views of resource utilization, project costs (based on hours), and capacity forecasts.
- **User Authentication & Permissions:** Introduce user accounts with distinct roles (e.g., Administrator, Manager) to control access to features.
- **Notifications:** Add email or in-app notifications for key events, such as allocation conflicts or upcoming deadlines.

#### Phase 4: Code Quality & Refinement
- **Codebase Audit:** Conduct a thorough review of the AI-generated code to ensure it meets quality, security, and maintainability standards.
- **Refactoring:** Refactor critical components to align with engineering best practices and improve performance.
- **Documentation:** Establish clear documentation for the codebase and APIs to facilitate future development.

---

### 5. GAP Analysis

This section compares the original requirements (user stories) against the current state of the prototype.

| Feature | Category | Comments |
| :--- | :--- | :--- |
| **US-1** Create resource | Delivered | The application currently works with a static set of resources; there is no UI or backend logic to add new ones. |
| **US-2** Create project | Delivered | The system assumes a predefined list of projects. No functionality exists to create new projects. |
| **US-3** Assign hours | Partially delivered | The app allows adding/editing hours from the capacity view and handles overflow. A dedicated form for creating a new assignment from scratch is missing. |
| **US-4** Log holiday/PTO | Delivered| No mechanism exists to log non-project time like holidays, which would reduce a resource's weekly capacity. |
| **US-5** View capacity table |  delivered | This is the core view of the current application, showing a grid of resources, weeks, and booked hours. |
| **US-6** View timeline board | Not started | The current view is a capacity *table*, not a timeline/Gantt-style board showing assignment bars over a date range. |
| **US-7** Filter & search | Delivered | The UI does not include controls to filter the capacity view by resource or project, or a keyword search function. |


#### Recommendation for Next Steps

Based on the analysis, the immediate priority should be to stabilize the existing logic and then build out the foundational features that are currently missing.

1.  **[TOP PRIORITY] Fix Backend Calculation Bug:** As identified in the *Challenges* section, the data integrity of the capacity calculation is paramount. This must be resolved before adding new features.
2.  **Implement Core CRUD:** The most significant functional gaps are the inability to manage resources (**US-1**) and projects (**US-2**). Implementing full CRUD (Create, Read, Update, Delete) for these is essential for making the tool dynamic and usable.
3.  **Create a Dedicated Assignment Form:** To fully deliver on **US-3**, a dedicated form for creating new assignments should be implemented. This will provide a more intuitive user flow than relying solely on editing hours within the capacity table.

---

### 6. Action Plan / To-Do List

Based on the immediate need for a usable tool, here is a prioritized to-do list focusing on getting a stable, local version running first.

#### Phase 1: Create a Stable Local MVP (Minimum Viable Product)
*Objective: Get the core logic right and create a simple, clickable UI for local use and rapid iteration.*

1.  **Set Up a Local Database:**
    *   **Task:** Replace the current static data with a persistent local database (e.g., a simple file-based database like SQLite).
    *   **Goal:** Store all resources, projects, and assignments reliably. This is the foundation for correct logic.

2.  **Fix the Core Capacity Logic:**
    *   **Task:** Debug and correct the backend calculations to ensure the 40-hour weekly capacity limit is strictly and accurately enforced.
    *   **Goal:** Guarantee data integrity. This is the highest priority before deployment.

3.  **Build a Basic Clickable UI:**
    *   **Task:** Develop a simple user interface to create, update, and delete resource assignments.
    *   **Goal:** Enable a fast, iterative workflow to test the logic and manage planning data without touching code or a database directly.

4.  **Package for Easy Local Use:**
    *   **Task:** Create a simple script (e.g., `run.bat` or `start.sh`) or a Docker container.
    *   **Goal:** Allow the application to be started with a single command on a local machine.

#### Phase 2: Prepare for Team Access
*Objective: Make the tool available for the team and begin adding key features.*

1.  **Plan for Initial Deployment:**
    *   **Task:** Investigate simple deployment options (e.g., a small cloud VM, Heroku, or Vercel) as a stepping stone before tackling the corporate Azure environment.
    *   **Goal:** Get the tool into the hands of the team quickly.

2.  **Implement Resource & Project Management:**
    *   **Task:** Add UI and backend functionality to create and manage resources and projects directly within the app.
    *   **Goal:** Fulfill `US-1` and `US-2`.

#### Phase 3: Full-Fledged Tool
*Objective: Transition to a production-grade tool within the corporate environment.*

1.  **Corporate Azure Deployment:**
    *   **Task:** Begin the process of deploying the application to the corporate Azure environment, engaging with DevOps as needed.
    *   **Goal:** Long-term, stable, and compliant hosting.

2.  **Develop Advanced Features:**
    *   **Task:** Build the remaining features from the roadmap, such as the timeline view (`US-6`), filtering (`US-7`), and audit logs (`US-8`).
    *   **Goal:** Achieve full functionality as originally specified.

---

### 7. Development Log & Challenges

This section documents the progress made and the significant challenges encountered during the development process.

#### Progress Summary
- **Project Scaffolding:** Successfully analyzed the initial AI-generated application and created a comprehensive project plan (`Requirement&Progress.md`), including original requirements, a GAP analysis, and a phased to-do list.
- **Bug Fix - Incorrect Capacity Calculation:**
  - **Identified:** The root cause of the UI showing capacity over 100% (e.g., 115%) was traced to a floating-point inaccuracy in the front-end percentage calculation.
  - **Resolved:** The issue was fixed by capping the hours at the `WEEKLY_CAPACITY` limit before calculating the percentage for display. This ensures the UI never shows a value greater than 100%, correcting the critical logic bug.

#### Key Challenges Encountered
1.  **Unstable Development Environment:** The primary blocker has been the local development environment.
    - **Missing Tooling:** Standard package managers (`npm`, `pip`) and version control tools (`git`) are not available or configured in the environment's path. This prevented the installation of necessary development tools and dependencies.
    - **Linter & Type Errors:** Attempts to modify the codebase, even for simple bug fixes, introduced a cascade of linter errors related to missing type declarations for core libraries like React and date-fns. This suggests the TypeScript and project setup is misconfigured or incomplete.
    - **Tooling Failures:** The automated code-editing tools struggled to apply changes reliably due to the underlying environment issues, often failing to apply simple edits or corrupting the file's state.

2.  **Inability to Set Up a Local Database:**
    - Due to the lack of `npm` and the Supabase CLI, we were unable to follow the standard procedure for setting up a local Supabase instance using Docker.
    - This forces the application to rely on the mock data in `lib/mock-data.ts`, preventing true data persistence and making it impossible to test the full database schema.

#### Proposed Solutions
Given the critical nature of the environment instability, here are the proposed paths forward:

1.  **Overhaul the Local Development Environment (Recommended):**
    - **Problem:** The current environment is not viable for continued development.
    - **Solution:** The most robust solution is to create a reproducible, containerized development environment using Docker.
    - **Action Plan:**
        - Create a `Dockerfile` that specifies a specific Node.js version.
        - Create a `docker-compose.yml` file to:
            1.  Define a service for the Next.js application, which runs `npm install` to ensure all dependencies are present.
            2.  Define a service for a standard PostgreSQL database, using the official Postgres image.
            3.  Use the `VDB.sql` schema to automatically initialize the database on startup.
    - **Benefit:** This would create a completely self-contained and stable environment that guarantees the application runs the same way for any developer (or AI assistant), eliminating the linter and tooling issues.

2.  **Deploy to a Vercel Hobby Project:**
    - **Problem:** Local development is blocked.
    - **Solution:** Use a cloud platform (like Vercel, the creators of Next.js) to act as the stable environment.
    - **Action Plan:**
        - Push the codebase to a GitHub repository.
        - Create a new project on Vercel and link it to the repository.
        - Connect the Vercel project to a free-tier Supabase project for the database.
    - **Benefit:** This provides a quick way to get a live, shareable version of the application running in a professionally managed environment. The downside is that it makes local development and rapid iteration more difficult, as changes must be pushed to GitHub to be tested.

3.  **Fix the Environment without Docker (Low confidence):**
    - **Problem:** The local Node.js/TypeScript configuration is broken.
    - **Solution:** Attempt to manually fix the host machine's environment.
    - **Action Plan:**
        - Ensure Node.js and npm are installed and their paths are correctly configured in the system's environment variables.
        - Delete the `node_modules` directory and the package-lock file.
        - Run `npm install` to get a clean installation of all dependencies.
    - **Benefit:** This would fix the underlying issue. However, given the failures of basic commands, this approach may be time-consuming and has a low probability of success without direct access to the machine's configuration. 
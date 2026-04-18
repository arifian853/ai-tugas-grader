Act as an Expert Frontend Web Developer. I need you to build the "AI Grader Pro" Dashboard using Next.js (App Router), Tailwind CSS, Framer Motion, and Lucide React icons. 

The backend is running locally on http://localhost:8000. 

### 1. DESIGN SYSTEM (Brutalist Modern - Light Theme)
- **Typography:** Use a clean Sans-serif (like Inter or Lexend Deca for headings, and Inclusive Sans for body).
- **Colors:**
  - Background: White (`#FFFBFF`)
  - Cards/Sections: Light Gray (`#F4F4F5` / zinc-100)
  - Primary Accent: Slate Blue 500 (`#7089A8`) - use for hover states, active tabs, and primary borders.
  - Buttons (Action): Slate Blue 700 (`#435A76`)
  - Text: Dark/Black (`#191919`)
- **UI Rules:**
  - STRICTLY Non-Rounded corners: Use `rounded-none` on EVERY element (buttons, inputs, cards, tables).
  - Use Bento Grid layouts for dashboards.
  - Use 1px or 2px solid borders (black or dark gray) for a brutalist feel.
  - Interactive elements should have a border-bottom highlight (`border-b-2 border-[#7089A8]`) when active.

### 2. APPLICATION STRUCTURE (4 Main Tabs)
Create a persistent Sidebar or Top Navigation with 4 Tabs/Pages:

**TAB 1: Dashboard**
- Fetch from `GET /dashboard-stats`.
- Display a Bento Grid showing total students, active database name, and the LLM Engine used. 

**TAB 2: Data Murid (Students)**
- UI: A file dropzone/input for uploading a CSV file.
- Action: Call `POST /upload-students` (send as multipart/form-data).
- Display a table fetching from `GET /students` showing the list of registered students.

**TAB 3: Nilai Keseluruhan (Grades)**
- Fetch from `GET /grades`.
- Display a massive Matrix Table.
- Rows = Student Names.
- Columns = Tugas 1, Tugas 2, ..., Tugas 17.
- Fill the cells with the `score` from the nested JSON response (`tasks.tugas-X.score`). If empty, show "-".

**TAB 4: Deteksi Tugas & AI Grader (The Core Engine)**
- **Step A (Select Task):** Fetch `GET /available-tasks` to show a dropdown or sub-tabs of available folders (e.g., "tugas-3", "tugas-4").
- **Step B (Status Table):** Upon selecting a task (e.g., "tugas-3"), fetch `GET /check-submission-status/tugas-3`. Display a table:
  - Columns: Student Name, GitHub Link Badge, HTML File Status, Action.
- **Step C (Preview & Action):**
  - If a student has HTML, provide a "View HTML" button that opens a Modal/Drawer rendering the `html_content` using an iframe or dangerouslySetInnerHTML.
  - Provide a "Grade with AI" button.
- **Step D (Grading):** Clicking "Grade with AI" calls `POST /grade-student/{task_id}/{student_name}`. Show a brutalist loading state (e.g., a harsh blinking "ANALYZING CODE..." text). Once complete, display the Score and Feedback in a visually distinct alert box.

Please build the layout, routing, and basic API fetching setup. Add loading skeletons for API calls.
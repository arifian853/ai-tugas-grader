const API_BASE = "http://localhost:8000";

export interface DashboardStats {
  total_students: number;
  active_database: string;
  llm_engine: string;
}

export interface Student {
  nama: string;
}

export interface GradeRecordTask {
  score: number;
  feedback: string;
  github_url?: string;
  files_analyzed?: string[];
  criteria?: Record<string, {
    score: number;
    max: number;
    detail: string;
  }>;
  raw_ai_response?: string;
}

export interface GradeRecord {
  nama: string;
  tasks: Record<string, GradeRecordTask>;
}

export interface StudentStatus {
  student_name_csv: string;
  folder_name: string | null;
  github_url: string | null;
  has_html: boolean;
  html_content: string | null;
  is_submitted: boolean;
  grade_result?: GradeResult["result"];
}

export interface GradeResult {
  nama: string;
  task: string;
  result: {
    score: number;
    feedback: string;
    github_url: string;
    files_analyzed: string[];
    criteria: Record<string, {
      score: number;
      max: number;
      detail: string;
    }>;
    raw_ai_response: string;
  };
}

export interface BatchGradeResult {
  nama: string;
  task: string;
  status: "success" | "error";
  error: string | null;
  result: GradeResult["result"] | null;
}

export interface EngineSettings {
  engine: string;
  groq_keys: string[];
  ollama_url: string;
  ollama_model: string;
}

async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, options);
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || "API Error");
  }
  return res.json();
}

export const api = {
  // TAB 1: Dashboard
  getDashboardStats: () => fetchAPI<DashboardStats>("/dashboard-stats"),
  
  // ENGINE SETTINGS
  getEngineSettings: () => fetchAPI<EngineSettings>("/engine-settings"),
  updateEngineSettings: (data: EngineSettings) => 
    fetchAPI<{message: string}>("/engine-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  // TAB 2: Students
  uploadStudents: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return fetchAPI<{ message: string }>("/upload-students", {
      method: "POST",
      body: formData,
    });
  },
  getStudents: () => fetchAPI<Student[]>("/students"),

  // TAB 3: Grades
  getGrades: () => fetchAPI<GradeRecord[]>("/grades"),

  // TAB 4: Grader
  getAvailableTasks: () => fetchAPI<string[]>("/available-tasks"),
  checkSubmissionStatus: (taskId: string) =>
    fetchAPI<StudentStatus[]>(`/check-submission-status/${taskId}`),
  gradeStudent: (taskId: string, studentName: string) =>
    fetchAPI<GradeResult>(`/grade-student/${taskId}/${studentName}`, {
      method: "POST",
    }),
  gradeBatch: (taskId: string, studentNames: string[], forceExt?: string) =>
    fetchAPI<{ batch_results: BatchGradeResult[] }>("/grade-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_id: taskId, student_names: studentNames, force_ext: forceExt }),
    }),
  gradeStudentStream: (
    taskId: string,
    studentName: string,
    onLog: (msg: string) => void,
    onResult: (result: GradeResult["result"]) => void,
    onError: (err: string) => void,
    forceExt?: string
  ) => {
    return new Promise<void>((resolve, reject) => {
      let url = `${API_BASE}/grade-student-stream/${taskId}/${encodeURIComponent(studentName)}`;
      if (forceExt) {
        url += `?force_ext=${forceExt}`;
      }
      const eventSource = new EventSource(url);

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "log") {
            onLog(data.msg);
          } else if (data.type === "result") {
            onResult(data.payload);
          } else if (data.type === "error") {
            onError(data.msg);
            eventSource.close();
            reject(new Error(data.msg));
          }
        } catch (e) {
          console.error("Failed to parse SSE data", e);
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        resolve(); // Normal close triggers onerror sometimes in browsers if not handled nicely by backend
      };
      
      // We manually close and resolve when we get the result
      const originalOnResult = onResult;
      onResult = (res) => {
        originalOnResult(res);
        eventSource.close();
        resolve();
      };
    });
  },
};

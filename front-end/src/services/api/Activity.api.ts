import { privateApi } from "../../utils/axiosInstance";
import type { StartAttemptResponse, ExamMode } from "../../types/attempt.types";
export interface ActivityQuizOption {
  id: string;
  title: string;
  status: "DRAFT" | "PUBLISHED";
  _count: { questions: number };
}
export interface ActivityClassOption {
  id: string;
  name: string;
  code: string;
  kind: "ACADEMIC" | "STUDY";
}
export interface StudyClass {
  id: string;
  code: string;
  name: string;
  teacherId: string;
  teacher?: { id: string; name: string };
  category?: { id: string; name: string } | null;
  _count: { members: number; activities: number };
}
export interface LearningActivity {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  quizId: string;
  teacherId: string;
  classId: string | null;
  academicClassId?: string | null;
  mode: ExamMode;
  status: string;
  duration: number | null;
  maxAttempts: number;
  startAt: string | null;
  dueAt: string | null;
  showAnswers: boolean;
  showAnswersAt: string | null;
  quiz?: { id: string; title: string; _count: { questions: number } };
  studyClass?: { id: string; name: string } | null;
  academicClass?: { id: string; name: string; code: string } | null;
  teacher?: { id: string; name: string };
  _count?: { attempts: number };
  attempts?: {
    id: string;
    status: string;
    score: number;
    resultsReleased?: boolean;
    finishedAt: string | null;
  }[];
}
export interface ActivityInput {
  title: string;
  quizId: string;
  classId?: string | null;
  academicClassId?: string | null;
  mode: ExamMode;
  duration?: number | null;
  maxAttempts?: number;
  startAt?: string | null;
  dueAt?: string | null;
  showAnswers?: boolean;
  showAnswersAt?: string | null;
}
export interface ActivityMonitor {
  activity: LearningActivity;
  items: {
    id: string;
    userId: string;
    quizId: string;
    status: string;
    score: number;
    totalQuestions: number;
    startedAt: string;
    finishedAt: string | null;
    user: { id: string; name: string; studentCode: string | null };
    _count: { answers: number };
    violations: { id: string; eventType: string; createdAt: string }[];
  }[];
}
export const activityApi = {
  async publication(id:string,published:boolean) {
    return (await privateApi.patch(`/activities/${id}/publication`,{published})).data.data;
  },
  async classOptions(): Promise<ActivityClassOption[]> {
    return (await privateApi.get("/activities/class-options")).data.data;
  },
  async quizOptions(): Promise<ActivityQuizOption[]> {
    return (await privateApi.get("/activities/quiz-options")).data.data;
  },
  async classes(): Promise<StudyClass[]> {
    return (await privateApi.get("/activities/classes")).data.data;
  },
  async createClass(name: string, categoryId?: string): Promise<StudyClass> {
    return (await privateApi.post("/activities/classes", { name, categoryId }))
      .data.data;
  },
  async joinClass(code: string): Promise<StudyClass> {
    return (await privateApi.post("/activities/classes/join", { code })).data
      .data;
  },
  async list(
    params: {
      kind?: string;
      status?: string;
      page?: number;
      classId?: string;
    } = {},
  ): Promise<{
    items: LearningActivity[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    return (await privateApi.get("/activities", { params })).data.data;
  },
  async create(input: ActivityInput): Promise<LearningActivity> {
    return (await privateApi.post("/activities", input)).data.data;
  },
  async join(code: string): Promise<LearningActivity> {
    return (await privateApi.post("/activities/join", { code })).data.data;
  },
  async start(id: string): Promise<StartAttemptResponse> {
    return (await privateApi.post(`/activities/${id}/start`)).data.data;
  },
  async status(id: string, status: string) {
    return (await privateApi.patch(`/activities/${id}/status`, { status })).data
      .data;
  },
  async monitor(id: string): Promise<ActivityMonitor> {
    return (await privateApi.get(`/activities/${id}/monitor`)).data.data;
  },
  async forceSubmit(attemptId: string) {
    return (
      await privateApi.post(`/activities/attempts/${attemptId}/force-submit`)
    ).data.data;
  },
  async violation(attemptId: string, eventType: "TAB_HIDDEN" | "WINDOW_BLUR") {
    return (
      await privateApi.post(`/activities/attempts/${attemptId}/violations`, {
        eventType,
      })
    ).data.data;
  },
};

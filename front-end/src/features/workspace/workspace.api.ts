import { privateApi } from '../../utils/axiosInstance';
export type WorkspaceSection = 'faculties' | 'users' | 'questions' | 'practice-bank' | 'subjects' | 'submissions' | 'class-analytics' | 'question-analytics' | 'reports';
export interface WorkspaceUser {
    id: string;
    name: string | null;
    email: string;
    role: string;
    status: string;
    studentCode?: string | null;
    academicClass?: {
        name: string;
    } | null;
}
export interface WorkspaceRow {
    id: string;
    name?: string;
    code?: string;
    description?: string;
    status?: string;
    email?: string;
    role?: string;
    content?: string;
    explanation?: string;
    title?: string;
    score?: number;
    totalPoints?: number;
    pointsEarned?: number;
    finishedAt?: string;
    createdAt?: string;
    _count?: {
        questions?: number;
        attempts?: number;
        userAnswers?: number;
    };
    quiz?: {
        id: string;
        title: string;
        authorId?: string;
        category?: {
            name: string;
        };
    };
    category?: {
        id: string;
        name: string;
    };
    user?: WorkspaceUser;
    majors?: Array<{
        id: string;
        name: string;
        code: string;
        _count: {
            students: number;
            classes: number;
        };
    }>;
    quizzes?: Array<{
        id: string;
        title: string;
        status: string;
        _count: {
            questions: number;
            attempts: number;
        };
    }>;
    answers?: Array<{
        id: string;
        isCorrect: boolean | null;
        points: number;
        selectedAnswerIds?: string[];
        answer?: {
            content: string;
        } | null;
        question?: {
            content: string;
            answers: Array<{
                id: string;
                content: string;
                isCorrect: boolean;
            }>;
        };
        content?: string;
    }>;
    reviews?: Array<{
        id: string;
        adminEmail: string;
        createdAt: string;
        details: {
            reason: string;
            before: {
                score: number;
            };
            after: {
                score: number;
            };
        };
    }>;
}
export interface AnalyticsGroup {
    id: string;
    name: string;
    attempts: number;
    students: number;
    averageScore: number;
    passed: number;
    distribution: number[];
}
export interface QuestionStat {
    id: string;
    content: string;
    responses: number;
    correct: number;
    wrong: number;
    unanswered: number;
    accuracy: number;
    discrimination: number | null;
    choices: Record<string, number>;
}
export interface Analytics {
    totalAttempts: number;
    averageScore: number | null;
    classes: AnalyticsGroup[];
    subjects: AnalyticsGroup[];
    questions: QuestionStat[];
}
export interface WorkspaceData {
    items: WorkspaceRow[];
    total: number;
    page: number;
    totalPages: number;
}
export const workspaceApi = {
    async majorOptions(): Promise<Array<{
        id: string;
        name: string;
        code: string;
        facultyId: string | null;
        faculty: {
            name: string;
        } | null;
    }>> { return (await privateApi.get('/workspace/major-options')).data.data; },
    async list(section: WorkspaceSection, search: string, page: number): Promise<WorkspaceData> {
        const { data } = await privateApi.get(`/workspace/${section}`, { params: { search, page, limit: 20 } });
        const result = data.data;
        return Array.isArray(result) ? { items: result, total: result.length, page: 1, totalPages: 1 } : result;
    },
    async analytics(search: string): Promise<Analytics> { return (await privateApi.get('/workspace/analytics', { params: { search } })).data.data; },
    async detail(id: string): Promise<WorkspaceRow> { return (await privateApi.get(`/workspace/submissions/${id}`)).data.data; },
    async save(section: string, id: string | undefined, payload: unknown) { return id ? (await privateApi.put(`/workspace/${section}/${id}`, payload)).data.data : (await privateApi.post(`/workspace/${section}`, payload)).data.data; },
    async patch(section: string, id: string, payload: unknown) { return (await privateApi.patch(`/workspace/${section}/${id}`, payload)).data.data; },
    async remove(section: string, id: string) { await privateApi.delete(`/workspace/${section}/${id}`); },
    async resetEmail(id: string) { return (await privateApi.post(`/workspace/users/${id}/reset-email`)).data.data; },
    async export(search: string) { const { data } = await privateApi.get('/workspace/reports/export', { params: { search }, responseType: 'blob' }); const url = URL.createObjectURL(data); const a = document.createElement('a'); a.href = url; a.download = 'quiz-results.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); },
};

import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.REACT_APP_BASE_URL,
    credentials: "include",
    prepareHeaders: (headers, { getState }) => {
      const token = getState().global.token;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  reducerPath: "stratosApi",
  tagTypes: [
    "Assessment", "Audit", "Dashboard",
    "Notification", "History", "Auth","Benchmark","Framework",
  ],
  endpoints: (build) => ({

    // ── Auth ─────────────────────────────────────────────────────────────────
    login: build.mutation({
      query: (credentials) => ({
        url:    "/api/auth/login",
        method: "POST",
        body:   credentials,
      }),
      invalidatesTags: ["Auth"],
    }),
    register: build.mutation({
      query: (data) => ({
        url:    "/api/auth/register",
        method: "POST",
        body:   data,
      }),
    }),
    logout: build.mutation({
      query: () => ({
        url:    "/api/auth/logout",
        method: "POST",
      }),
      invalidatesTags: ["Auth"],
    }),
    getMe: build.query({
      query: () => "/api/auth/me",
      transformResponse: (res) => res.data.user,
      providesTags: ["Auth"],
    }),

    // ── Assessments ───────────────────────────────────────────────────────────
    getAssessments: build.query({
      query: (params = {}) => ({ url: "/api/assessments", params }),
      transformResponse: (res) => res.data.nodes,
      providesTags: ["Assessment"],
    }),
    getCorruptNodes: build.query({
      query: () => "/api/assessments/corrupt",
      transformResponse: (res) => res.data.nodes,
      providesTags: ["Assessment"],
    }),
    getAssessmentById: build.query({
      query: (id) => `/api/assessments/${id}`,
      transformResponse: (res) => res.data,
      providesTags: ["Assessment"],
    }),
    getAssessmentHistory: build.query({
      query: (id) => `/api/assessments/${id}/history`,
      transformResponse: (res) => res.data,
      providesTags: ["History"],
    }),
    getRiskMatrixData: build.query({
      query: () => "/api/assessments/risk-matrix",
      transformResponse: (res) => res.data.nodes,
      providesTags: ["Assessment"],
    }),
    getCompareData: build.query({
      query: ({ a, b }) => `/api/assessments/compare?a=${a}&b=${b}`,
      transformResponse: (res) => res.data,
    }),
    createAssessment: build.mutation({
      query: (body) => ({
        url:    "/api/assessments",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Assessment", "Dashboard", "Notification"],
    }),
    updateAssessment: build.mutation({
      query: ({ id, ...patch }) => ({
        url:    `/api/assessments/${id}`,
        method: "PUT",
        body:   patch,
      }),
      invalidatesTags: ["Assessment", "Dashboard"],
    }),
    deleteAssessment: build.mutation({
      query: (id) => ({
        url:    `/api/assessments/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Assessment", "Audit", "Dashboard", "Notification"],
    }),
    getAssessmentInsight: build.query({
      query: (id) => `/api/assessments/${id}/insight`,
      transformResponse: (res) => res.data.insight,
    }),

    // ── Audits ────────────────────────────────────────────────────────────────
    getAudits: build.query({
      query: (params = {}) => ({ url: "/api/audits", params }),
      transformResponse: (res) => res.data.audits,
      providesTags: ["Audit"],
    }),
    getRecoveryStats: build.query({
      query: () => "/api/audits/recovery-stats",
      transformResponse: (res) => res.data.stats,
      providesTags: ["Audit"],
    }),
    createAudit: build.mutation({
      query: (body) => ({
        url:    "/api/audits",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Audit"],
    }),
    updateAudit: build.mutation({
      query: ({ id, ...patch }) => ({
        url:    `/api/audits/${id}`,
        method: "PUT",
        body:   patch,
      }),
      invalidatesTags: ["Audit"],
    }),
    resolveAudit: build.mutation({
      query: ({ id, effectivenessScore }) => ({
        url:    `/api/audits/${id}/resolve`,
        method: "PUT",
        body:   { effectivenessScore },
      }),
      invalidatesTags: ["Audit", "Assessment", "Notification", "Dashboard"],
    }),
    deleteAudit: build.mutation({
      query: (id) => ({
        url:    `/api/audits/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Audit"],
    }),

    // ── Dashboard ─────────────────────────────────────────────────────────────
    getDashboardStats: build.query({
      query: () => "/api/dashboard/stats",
      transformResponse: (res) => res.data,
      providesTags: ["Dashboard"],
    }),
    getActivityFeed: build.query({
      query: () => "/api/dashboard/activity",
      transformResponse: (res) => res.data.feed,
      providesTags: ["Dashboard", "Notification"],
    }),
    getHealthTrend: build.query({
      query: () => "/api/dashboard/health-trend",
      transformResponse: (res) => res.data.trend,
      providesTags: ["Dashboard", "History"],
    }),
    getBreakdownData: build.query({
      query: () => "/api/dashboard/breakdown",
      transformResponse: (res) => res.data,
      providesTags: ["Assessment", "Audit"],
    }),
    getFrameworks: build.query({
  query: () => "/api/frameworks",
  transformResponse: (res) => res.data,
  providesTags: ["Framework"],
}),
getBenchmarkSuggestions: build.query({
  query: (type) => `/api/frameworks/${type}/benchmark-suggestions`,
  transformResponse: (res) => res.data,
}),
// ── Benchmarks ────────────────────────────────────────────────────────────────
getBenchmarks: build.query({
  query: () => "/api/benchmarks",
  transformResponse: (res) => res.data.benchmarks,
  providesTags: ["Benchmark"],
}),
createBenchmark: build.mutation({
  query: (body) => ({
    url:    "/api/benchmarks",
    method: "POST",
    body,
  }),
  invalidatesTags: ["Benchmark"],
}),
updateBenchmark: build.mutation({
  query: ({ id, ...patch }) => ({
    url:    `/api/benchmarks/${id}`,
    method: "PUT",
    body:   patch,
  }),
  invalidatesTags: ["Benchmark"],
}),
deleteBenchmark: build.mutation({
  query: (id) => ({
    url:    `/api/benchmarks/${id}`,
    method: "DELETE",
  }),
  invalidatesTags: ["Benchmark"],
}),
// ── AI ────────────────────────────────────────────────────────────────────────
// getAssessmentInsight: build.query({
//   query: (id) => `/api/assessments/${id}/insight`,
  // transformResponse: (res) => res.data,
// }),
getAuditRecommendation: build.query({
  query: (id) => `/api/audits/${id}/recommend`,
  transformResponse: (res) => res.data,
}),
getAiAnalysis: build.query({
  query: () => "/api/dashboard/ai-analysis",
  transformResponse: (res) => res.data.analysis,
  providesTags: ["Dashboard"],
}),
    // ── Notifications ─────────────────────────────────────────────────────────
    getNotifications: build.query({
      query: (params = {}) => ({ url: "/api/notifications", params }),
      transformResponse: (res) => res.data.notifications,
      providesTags: ["Notification"],
    }),
    markNotificationRead: build.mutation({
      query: (id) => ({
        url:    `/api/notifications/${id}/read`,
        method: "PUT",
      }),
      invalidatesTags: ["Notification"],
    }),
    markAllNotificationsRead: build.mutation({
      query: () => ({
        url:    "/api/notifications/read-all",
        method: "PUT",
      }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetMeQuery,
  useGetAssessmentsQuery,
  useGetCorruptNodesQuery,
  useGetAssessmentByIdQuery,
  useGetAssessmentHistoryQuery,
  useGetRiskMatrixDataQuery,
  useGetCompareDataQuery,
  useCreateAssessmentMutation,
  useUpdateAssessmentMutation,
  useDeleteAssessmentMutation,
  useGetAuditsQuery,
  useGetRecoveryStatsQuery,
  useCreateAuditMutation,
  useUpdateAuditMutation,
  useResolveAuditMutation,
  useDeleteAuditMutation,
  useGetDashboardStatsQuery,
  useGetActivityFeedQuery,
  useGetHealthTrendQuery,
  useGetBreakdownDataQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetFrameworksQuery,          // ← ADD
  useGetBenchmarkSuggestionsQuery,
  useGetBenchmarksQuery,
  useCreateBenchmarkMutation,
  useUpdateBenchmarkMutation,
  useDeleteBenchmarkMutation,
  useGetAssessmentInsightQuery,
  useGetAuditRecommendationQuery,
  useGetAiAnalysisQuery,
} = api;
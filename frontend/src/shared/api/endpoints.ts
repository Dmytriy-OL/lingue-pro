export const API_PREFIX = "/api";

export const endpoints = {
  auth: {
    login: `${API_PREFIX}/auth/login`,
    refresh: `${API_PREFIX}/auth/refresh`,
    verifyEmail: `${API_PREFIX}/auth/verify-email`,
    resendVerification: `${API_PREFIX}/auth/resend-verification`,
    forgotPassword: `${API_PREFIX}/auth/forgot-password`,
    forgotPasswordVerify: `${API_PREFIX}/auth/forgot-password-verify`,
    createdPassword: `${API_PREFIX}/auth/created-password`,
    google: `${API_PREFIX}/auth/google`,
    logout: `${API_PREFIX}/logout`,
  },
  register: {
    user: `${API_PREFIX}/user`,
    teacher: `${API_PREFIX}/teacher`,
  },
  users: {
    list: `${API_PREFIX}/users/users`,
    me: `${API_PREFIX}/users/me`,
    friends: `${API_PREFIX}/users/me/friends`,
    friendRequests: `${API_PREFIX}/users/me/friend-requests`,
    addFriend: (id: number | string) => `${API_PREFIX}/users/${id}/friends`,
    removeFriend: (id: number | string) => `${API_PREFIX}/users/${id}/friends`,
    dashboardStats: `${API_PREFIX}/users/me/dashboard-stats`,
    byId: (id: number | string) => `${API_PREFIX}/users/${id}`,
  },
  teachers: {
    list: `${API_PREFIX}/teachers`,
    byId: (id: number | string) => `${API_PREFIX}/teachers/${id}`,
  },
  courses: {
    list: `${API_PREFIX}/courses`,
    catalog: `${API_PREFIX}/courses/catalog`,
    categories: `${API_PREFIX}/courses/categories`,
    languages: `${API_PREFIX}/courses/languages`,
    byId: (id: number | string) => `${API_PREFIX}/courses/${id}`,
    details: (id: number | string) => `${API_PREFIX}/courses/${id}/details`,
    image: (id: number | string) => `${API_PREFIX}/courses/${id}/image`,
    exerciseAttempt: (exerciseId: number | string) => `${API_PREFIX}/courses/exercises/${exerciseId}/attempts`,
    enroll: (id: number | string) => `${API_PREFIX}/courses/${id}/enroll`,
    meEnrollments: `${API_PREFIX}/courses/me/enrollments`,
    courseCertificate: (courseId: number | string) => `${API_PREFIX}/courses/${courseId}/certificate`,
    certificateFile: (id: number | string) => `${API_PREFIX}/courses/${id}/certificate-file`,
    favorites: `${API_PREFIX}/courses/me/favorites`,
    favorite: (id: number | string) => `${API_PREFIX}/courses/${id}/favorite`,
  },
  certificates: {
    verify: (code: string) => `${API_PREFIX}/certificates/verify/${code}`,
    me: `${API_PREFIX}/users/me/certificates`,
  },
  posts: {
    list: `${API_PREFIX}/posts`,
    byId: (id: number | string) => `${API_PREFIX}/posts/${id}`,
  },
  tiers: {
    list: `${API_PREFIX}/tiers`,
    byId: (id: number | string) => `${API_PREFIX}/tiers/${id}`,
    purchase: (name: string) => `${API_PREFIX}/tiers/${name}/purchase`,
    mySubscription: `${API_PREFIX}/tiers/me/subscription`,
    cancel: `${API_PREFIX}/tiers/me/cancel`,
  },
  tasks: {
    list: `${API_PREFIX}/tasks`,
    byId: (id: string) => `${API_PREFIX}/tasks/${id}`,
  },
  rateLimits: {
    list: `${API_PREFIX}/rate_limits`,
  },
  health: `${API_PREFIX}/health`,
} as const;

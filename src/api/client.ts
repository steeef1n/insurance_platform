const BASE = '/api/v1';

export interface User {
  id: number;
  email: string | null;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
  patronymic: string | null;
  balance: string;
  pending_balance: string;
  referral_code: string | null;
  status: string;
  personal_data_consent_at: string | null;
  bonus_program_consent_at: string | null;
  personal_data_consent_version: string | null;
  bonus_program_consent_version: string | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Chat {
  id: string;
  type: string;
  last_message_at: string | null;
  unread_count: number;
}

export interface ChatFile {
  file_id: string;
  name: string;
  mime: string;
  size: number;
  url: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  user_id: string;
  role: 'user' | 'support' | 'system';
  kind: 'message' | 'file';
  body: string | null;
  file: ChatFile | null;
  client_msg_id: string | null;
  created_at: string;
}

export interface TemplatePhrase {
  id: number;
  scope: string;
  text: string;
  sort_order: number;
}

export interface LegalDocument {
  document_type: 'personal_data' | 'bonus_program';
  version: string;
  title: string;
  content: string;
  effective_at: string;
}

export interface AdminUser {
  id: number;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  balance: string;
  pending_balance: string;
  referral_code: string;
  created_at: string;
}

export interface AdminAgent {
  id: number;
  login: string;
  display_name: string;
  is_active: boolean;
  role: string;
  permissions: string[];
  phone: string | null;
  is_owner: boolean;
  created_at: string;
}

export interface AdminSettings {
  bonus_level_1_percent: string;
  bonus_level_2_percent: string;
  bonus_level_3_percent: string;
  bonus_level_4_percent: string;
  bonus_accrual_delay_days: number;
  bonus_min_exchange: string;
  blocked_user_level_rule: string;
  sms_provider: string;
  sms_sender_id: string;
  sms_daily_limit_per_user: number;
  sms_templates: Record<string, string>;
  root_referral_code: string | null;
  root_referral_active: boolean;
  updated_at: string;
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = (data as { detail?: unknown }).detail;
    const reason = (data as { reason?: unknown }).reason;
    let msg: string;
    if (typeof detail === 'string') {
      msg = detail;
    } else if (typeof reason === 'string') {
      msg = reason;
    } else if (Array.isArray(detail) && detail.length > 0) {
      // Pydantic 422: [{loc, msg}, ...] → читаемая строка
      msg = detail
        .map((d: { loc?: string[]; msg?: string }) => {
          const field = d.loc?.filter(l => l !== 'body').join('.');
          return field ? `${field}: ${d.msg}` : d.msg;
        })
        .filter(Boolean)
        .join('; ') || `Ошибка ${res.status}`;
    } else {
      msg = `Ошибка ${res.status}`;
    }
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export const api = {
  // auth
  requestCode: (phone: string) =>
    request<{ message: string }>('/auth/request-code/', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),
  register: (payload: {
    phone: string; code: string; email: string; password: string;
    first_name: string; last_name: string; referral_code: string;
    personal_data_consent: boolean; bonus_program_consent: boolean;
    personal_data_consent_version: string; bonus_program_consent_version: string;
  }) =>
    request<TokenResponse>('/auth/register/', { method: 'POST', body: JSON.stringify(payload) }),
  login: (phone: string, code: string, password: string) =>
    request<TokenResponse>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ phone, code, password }),
    }),
  refresh: (refreshToken: string) =>
    request<TokenResponse>('/auth/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    }),
  logout: (refreshToken: string) =>
    request<{ message: string }>('/auth/logout/', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    }),
  getCurrentLegalDocuments: () =>
    request<Record<'personal_data' | 'bonus_program', LegalDocument>>('/legal/current/'),

  // admin
  adminListUsers: (token: string, search = '') =>
    request<AdminUser[]>(`/admin/users/?limit=100&search=${encodeURIComponent(search)}`, {}, token),
  adminBlockUser: (userId: number, reason: string, comment: string | null, token: string) =>
    request<{ id: number; status: string }>(`/admin/users/${userId}/block/`, { method: 'POST', body: JSON.stringify({ reason, comment }) }, token),
  adminUnblockUser: (userId: number, token: string) =>
    request<{ id: number; status: string }>(`/admin/users/${userId}/unblock/`, { method: 'POST' }, token),
  adminListManagers: (token: string, activeOnly = false) =>
    request<AdminAgent[]>(`/admin/managers/?limit=100${activeOnly ? '&active_only=true' : ''}`, {}, token),
  adminListPartners: (token: string) =>
    request<Partner[]>('/admin/partners/?limit=100', {}, token),
  adminGetSettings: (token: string) =>
    request<AdminSettings>('/admin/settings/', {}, token),
  adminUpdateSettings: (payload: Partial<AdminSettings>, token: string) =>
    request<AdminSettings>('/admin/settings/', { method: 'PATCH', body: JSON.stringify(payload) }, token),
  adminPublishLegalDocument: (
    documentType: 'personal_data' | 'bonus_program',
    payload: { version: string; title: string; content: string },
    token: string,
  ) => request<LegalDocument>(
    `/legal/admin/${documentType}/`,
    { method: 'POST', body: JSON.stringify(payload) },
    token,
  ),

  acceptSupportInvite: (token: string, password: string) => request<{ message: string }>('/support/invite/accept/', { method: 'POST', body: JSON.stringify({ token, password }) }),

  // owner operations
  adminDeleteSupportAgent: (agentId: number, token: string, transferToManagerId?: number) => request<void>(`/admin/support-agents/${agentId}/${transferToManagerId ? `?transfer_to_manager_id=${transferToManagerId}` : ''}`, { method: 'DELETE' }, token),
  adminListAdmins: (token: string) => request<AdminAgent[]>('/admin/admins/?limit=100', {}, token),
  adminUpdateSupportAgent: (agentId: number, permissions: string[], token: string) => request<AdminAgent>(`/admin/support-agents/${agentId}/`, { method: 'PATCH', body: JSON.stringify({ permissions }) }, token),
  adminPermanentlyDeleteSupportAgent: (agentId: number, token: string) => request<void>(`/admin/support-agents/${agentId}/permanent/`, { method: 'DELETE' }, token),
  adminCreateManager: (payload: { login: string; display_name: string; phone: string; role: 'manager' | 'admin'; permissions: string[] }, token: string) => request<{ invite_link: string }>('/admin/managers/', { method: 'POST', body: JSON.stringify(payload) }, token),
  adminCreateAdmin: (payload: { login: string; display_name: string; phone: string; permissions: string[] }, token: string) =>
    request<AdminAgent>('/admin/managers/', { method: 'POST', body: JSON.stringify({ ...payload, role: 'admin' }) }, token),
  supportListApplications: (token: string) => request<SupportApplication[]>('/support/applications/?limit=100', {}, token),
  supportListDeals: (token: string) => request<SupportDeal[]>('/support/deals/?limit=100', {}, token),
  supportCreateDeal: (payload: { user_id: number; product: string; policy_amount: string; policy_date: string; application_id: string; comment?: string }, token: string) =>
    request<SupportDeal>('/support/deals/', { method: 'POST', body: JSON.stringify(payload) }, token),
  supportChangeDealStatus: (id: string, newStatus: string, token: string) =>
    request<SupportDeal>(`/support/deals/${id}/status/`, { method: 'PATCH', body: JSON.stringify({ new_status: newStatus }) }, token),
  supportCompleteDeal: (id: string, token: string) =>
    request<SupportDeal>(`/support/deals/${id}/complete/`, { method: 'POST' }, token),
  supportListCertificates: (token: string) => request<SupportCertificate[]>('/support/certificates/?limit=100', {}, token),
  supportManagerProfile: (token: string) => request<ManagerProfile>('/support/workspace/me/', {}, token),
  supportManagerUsers: (token: string) => request<ManagerUser[]>('/support/workspace/users/', {}, token),
  supportManagerReport: (token: string) => request<ManagerReport>('/support/workspace/reports/', {}, token),
  supportChangeCertificateStatus: (id: string, newStatus: string, token: string) =>
    request<SupportCertificate>(`/support/certificates/${id}/status/`, { method: 'PATCH', body: JSON.stringify({ new_status: newStatus }) }, token),
  adminBonusCredit: (userId: number, amount: string, reason: string, token: string) =>
    request<{ id: number; balance: string; pending_balance: string }>(`/admin/users/${userId}/bonus/credit/`, { method: 'POST', body: JSON.stringify({ amount, reason }) }, token),
  adminBonusDebit: (userId: number, amount: string, reason: string, token: string) =>
    request<{ id: number; balance: string; pending_balance: string }>(`/admin/users/${userId}/bonus/debit/`, { method: 'POST', body: JSON.stringify({ amount, reason }) }, token),
  adminDealsReport: (start: string, end: string, token: string) => request<DealsReport>(`/admin/reports/deals/?start_date=${start}&end_date=${end}`, {}, token),
  adminBonusesReport: (start: string, end: string, token: string) => request<BonusesReport>(`/admin/reports/bonuses/?start_date=${start}&end_date=${end}`, {}, token),
  adminCertificatesReport: (start: string, end: string, token: string) => request<CertificatesReport>(`/admin/reports/certificates/?start_date=${start}&end_date=${end}`, {}, token),
  adminUsersReport: (start: string, end: string, token: string) => request<UsersReport>(`/admin/reports/users/?start_date=${start}&end_date=${end}`, {}, token),
  // chats
  listChats: (token: string) => request<Chat[]>('/chats/', {}, token),
  openChat: (type: 'main' | 'bonus', token: string) =>
    request<Chat>('/chats/', { method: 'POST', body: JSON.stringify({ type }) }, token),
  markChatRead: (chatId: string, lastMessageId: string | null, token: string) =>
    request<{ unread_count: number }>(
      `/chats/${chatId}/read/`,
      { method: 'POST', body: JSON.stringify({ last_message_id: lastMessageId }) },
      token,
    ),
  listMessages: (chatId: string, token: string) =>
    request<{ messages: ChatMessage[]; next_cursor: string | null }>(
      `/chats/${chatId}/messages/?limit=100`, {}, token),
  sendMessage: (chatId: string, body: string, token: string, clientMsgId?: string) =>
    request<ChatMessage>(
      `/chats/${chatId}/messages/`,
      { method: 'POST', body: JSON.stringify({ body, client_msg_id: clientMsgId ?? null }) },
      token),
  deleteMessage: (chatId: string, messageId: string, token: string) =>
    request<void>(`/chats/${chatId}/messages/${messageId}/`, { method: 'DELETE' }, token),
  uploadChatFile: (chatId: string, file: File, token: string) => {
    const form = new FormData();
    form.append('chat_id', chatId);
    form.append('file', file);
    return request<ChatFile>('/files/', { method: 'POST', body: form }, token);
  },
  sendFileMessage: (chatId: string, fileId: string, token: string, clientMsgId?: string) =>
    request<ChatMessage>(
      `/chats/${chatId}/messages/files/`,
      { method: 'POST', body: JSON.stringify({ file_id: fileId, client_msg_id: clientMsgId ?? null }) },
      token,
    ),

  // templates
  listTemplates: (scope: 'user' | 'bonus' | 'support' = 'user') =>
    request<TemplatePhrase[]>(`/templates/?scope=${scope}`),

  // support (manager)
  supportRequestLoginCode: (login: string, password: string) =>
    request<{ message: string }>('/support/login/request-code/', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    }),
  supportGetDebugCode: (login: string, password: string) =>
    request<{ code: string }>('/support/login/debug-code/', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    }),
  supportLogin: (login: string, password: string, code?: string) =>
    request<{ access_token: string; expires_in: number }>('/support/login/', {
      method: 'POST',
      body: JSON.stringify({ login, password, ...(code ? { code } : {}) }),
    }),
  supportListChats: (token: string) =>
    request<{ chats: SupportChatItem[]; next_cursor: string | null }>(
      '/support/chats/?include_empty=true', {}, token),
  supportMarkChatRead: (chatId: string, lastMessageId: string | null, token: string) =>
    request<{ unread_count: number }>(
      `/support/chats/${chatId}/read/`,
      { method: 'POST', body: JSON.stringify({ last_message_id: lastMessageId }) },
      token,
    ),
  supportAssignApplication: (applicationId: string, token: string, managerId?: number) =>
    request<Application>(
      `/support/applications/${applicationId}/assignment/`,
      {
        method: 'PATCH',
        body: JSON.stringify({ manager_id: managerId ?? null }),
      },
      token,
    ),
  supportChangeApplicationStatus: (applicationId: string, newStatus: string, token: string) =>
    request<Application>(
      `/support/applications/${applicationId}/status/`,
      { method: 'PATCH', body: JSON.stringify({ new_status: newStatus }) },
      token,
    ),

  // me / referrals / applications
  getMe: (token: string) => request<User>('/me/', {}, token),
  updateMe: (
    payload: { first_name: string; last_name: string; patronymic?: string; email: string },
    token: string,
  ) => request<User>('/me/', { method: 'PATCH', body: JSON.stringify(payload) }, token),
  requestPhoneChange: (newPhone: string, token: string) =>
    request<{ message: string }>(
      '/me/phone-change/request/',
      { method: 'POST', body: JSON.stringify({ new_phone: newPhone }) },
      token,
    ),
  verifyOldPhone: (code: string, token: string) =>
    request<{ message: string }>(
      '/me/phone-change/verify-old/',
      { method: 'POST', body: JSON.stringify({ code }) },
      token,
    ),
  confirmPhoneChange: (code: string, token: string) =>
    request<User>(
      '/me/phone-change/confirm/',
      { method: 'POST', body: JSON.stringify({ code }) },
      token,
    ),
  getPhoneChangeDebugCode: (target: 'old' | 'new', token: string) =>
    request<{ code: string }>(`/me/phone-change/debug-code/?target=${target}`, {}, token),
  resolveReferral: (code: string) =>
    request<{ name: string }>(`/referrals/resolve/?code=${encodeURIComponent(code)}`),
  getBalance: (token: string) =>
    request<{ balance: string; pending_balance: string }>('/referrals/me/balance/', {}, token),
  getStructure: (token: string) =>
    request<{ referral_code: string; referral_link: string; total: number; levels: { level: number; count: number }[] }>(
      '/referrals/me/structure/', {}, token),
  getStructureList: (token: string) =>
    request<{ levels: Record<string, StructureMember[]> }>('/referrals/me/structure/list/', {}, token),
  getAccruals: (token: string) =>
    request<Accrual[]>('/referrals/me/accruals/', {}, token),
  listPartners: (token: string) => request<Partner[]>('/partners/', {}, token),
  listCertificates: (token: string) => request<Certificate[]>('/certificates/', {}, token),
  createCertificate: (partnerId: number, amount: string, token: string) =>
    request<Certificate>(
      '/certificates/',
      { method: 'POST', body: JSON.stringify({ partner_id: partnerId, amount }) },
      token,
    ),
  downloadCertificate: (certificateId: string, token: string) =>
    request<{ url: string }>(
      `/certificates/${certificateId}/download/`,
      { method: 'POST' },
      token,
    ),
  listApplications: (token: string) =>
    request<Application[]>('/applications/', {}, token),
  createApplication: (product: string, token: string) =>
    request<Application>('/applications/', { method: 'POST', body: JSON.stringify({ product }) }, token),
};

export interface SupportChatItem {
  id: string;
  type: string;
  owner: { id: number; phone: string | null; first_name: string | null; last_name: string | null };
  last_message_at: string | null;
  unread_count: number;
  application: {
    id: string;
    product: string;
    status: string;
    assigned_manager_id: number | null;
  } | null;
}

export interface StructureMember {
  id: number;
  name: string;
  joined_at: string;
  structure_count: number;
  status: string;
}

export interface Accrual {
  id: number;
  source_user_id: number;
  level: number;
  percent: string;
  base_amount: string;
  amount: string;
  status: string;
  created_at: string;
  available_at: string;
  credited_at: string | null;
}

export interface Partner {
  id: number;
  name: string;
  logo_file_key: string | null;
  min_exchange: string;
  max_exchange: string | null;
  exchange_step: string;
  status: string;
}

export interface Certificate {
  id: string;
  partner_id: number;
  bonus_chat_id: string;
  amount: string;
  status: string;
  cancel_reason: string | null;
  certificate_file_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  user_id: number;
  chat_id: string | null;
  product: string;
  status: string;
  assigned_manager_id: number | null;
  manager_comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportApplication { id: string; user_id: number; chat_id: string | null; product: string; status: string; assigned_manager_id: number | null; created_at: string; updated_at: string; }
export interface ManagerProfile { id: number; display_name: string; permissions: string[]; }
export interface ManagerUser { id: number; first_name: string | null; last_name: string | null; phone: string | null; email: string | null; status: string; }
export interface ManagerReport { deals_count: number; deals_amount: string; certificates_count: number; certificates_amount: string; clients_count: number; }
export interface SupportDeal { id: string; user_id: number; product: string; policy_amount: string; policy_date: string; accrual_date: string; status: string; assigned_manager_id: number; comment: string | null; }
export interface SupportCertificate { id: string; user_id: number; partner_id: number; amount: string; status: string; cancel_reason: string | null; assigned_manager_id: number | null; created_at: string; }
export interface DealsReport { total_count: number; total_amount: string; average_amount: string; by_product: Record<string, { count: number; amount: string }>; by_manager: Record<string, { count: number; amount: string }>; }
export interface BonusesReport { accruals_count: number; total_credited: string; total_pending: string; total_cancelled: string; }
export interface CertificatesReport { total_count: number; total_amount: string; by_partner: Record<string, { count: number; amount: string }>; }
export interface UsersReport { new_users: number; active_users: number; inactive_users: number; }

export { ApiError };

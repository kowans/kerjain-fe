export type Role = "owner" | "admin" | "member" | "viewer";
export type Plan = "free" | "pro" | "kampus";
export type Col = "ide" | "dikerjain" | "review" | "beres" | "butuh_bantuan";

export type User = {
  id: string;
  email: string;
  displayName: string;
  avatarColor: string;
};

export type OrgSummary = {
  id: string;
  slug: string;
  name: string;
  plan: Plan;
};

export type Membership = { org: OrgSummary; role: Role };

export type AuthResponse = { token: string; user: User };
export type MeResponse = { user: User; memberships: Membership[] };

export type Features = {
  radar: boolean;
  badges: boolean;
  panic: boolean;
  guest: boolean;
  recap: boolean;
};

export type MyTask = {
  id: string;
  boardId: string;
  title: string;
  col: Col;
  size: "S" | "M" | "L";
  dueDate: string | null;
  hot: boolean;
};

export type Top3Entry = {
  rank: number;
  user: { id: string; displayName: string; avatarColor: string };
  xp: number;
};

export type NextEvent = {
  boardId: string;
  eventName: string;
  eventDate: string;
  daysLeft: number;
};

export type TenantHome = {
  org: OrgSummary;
  myRole: Role;
  features: Features;
  nextEvent: NextEvent | null;
  myTasks: MyTask[];
  top3: Top3Entry[];
  unreadNotifications: number;
};

export type Board = {
  id: string;
  name: string;
  eventName: string | null;
  eventDate: string | null;
  daysLeft: number | null;
  panicMode: boolean;
  archivedAt: string | null;
  taskCounts: Partial<Record<Col, number>>;
  recapAvailable?: boolean;
};

export type BoardsResponse = {
  items: Board[];
  usage: { used: number; limit: number | null };
};

export type Assignee = {
  id: string;
  displayName: string;
  avatarColor: string;
};

export type Task = {
  id: string;
  boardId: string;
  title: string;
  description: string | null;
  col: Col;
  size: "S" | "M" | "L";
  position: number;
  assignee: Assignee | null;
  dueDate: string | null;
  doneAt: string | null;
  hot: boolean;
  late: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BoardMember = {
  id: string;
  displayName: string;
  avatarColor: string;
  role: Role;
};

export type BoardDetail = {
  board: {
    id: string;
    name: string;
    eventName: string | null;
    eventDate: string | null;
    daysLeft: number | null;
    panicMode: boolean;
    recapAvailable?: boolean;
  };
  columns: { key: Col; label: string; tasks: Task[] }[];
  members: BoardMember[];
};

export type XpInfo = {
  awards: { userId: string; points: number; reason: string }[];
  me: {
    total: number;
    week: number;
    level: string;
    leveledUp: boolean;
    newBadges: string[];
  };
};

export type MoveResponse = { task: Task; xp: XpInfo | null };

export type LeaderboardEntry = {
  rank: number;
  user: Assignee;
  xp: number;
  level: string;
  tasksDone: number;
};

export type LeaderboardResponse = {
  period: "week" | "all";
  since: string | null;
  entries: LeaderboardEntry[];
};

export type MemberItem = {
  user: {
    id: string;
    displayName: string;
    avatarColor: string;
    email?: string;
  };
  role: Role;
  division: string | null;
  joinedAt: string;
  activeTasks: number;
};

export type MembersResponse = {
  items: MemberItem[];
  usage: { used: number; limit: number | null };
};

export type MemberProfile = {
  user: Assignee;
  role: Role;
  division: string | null;
  xp: { total: number; week: number };
  level: {
    name: string;
    min: number;
    nextName: string | null;
    nextMin: number | null;
  };
  streakDays: number;
  badges: { code: string; name: string; awardedAt: string }[];
  stats: { doneThisWeek: number; nudgedThisWeek: number; activeTasks: number };
};

export type LogItem = {
  id: number;
  actor: { id: string; displayName: string } | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
};

export type LogResponse = {
  items: LogItem[];
  nextCursor: number | null;
};

export type SettingsResponse = {
  org: OrgSummary & { inviteCode?: string };
  usage: {
    boards: { used: number; limit: number | null };
    members: { used: number; limit: number | null };
  };
  plan: { name: Plan; logDays: number; features: Features };
};

export type TaskHistoryItem = {
  id?: number | string;
  actor?: { id: string; displayName: string } | null;
  action: string;
  meta?: Record<string, unknown> | null;
  createdAt: string;
};

export type TaskDetail = Task & {
  history: TaskHistoryItem[];
  nudgesToday: number;
};

export type NudgeResponse = {
  id: number;
  taskId: string;
  from: { id: string; displayName: string };
  to: { id: string; displayName: string };
  message: string;
  remainingToday: number;
  createdAt: string;
};

export type NotificationItem = {
  id: number;
  type: string;
  from: Assignee;
  task: { id: string; title: string; boardId: string };
  message: string;
  createdAt: string;
  readAt: string | null;
};

export type NotificationsResponse = {
  unreadCount: number;
  items: NotificationItem[];
};

export type RadarRow = {
  user: Assignee;
  perDay: number[];
  activeTotal: number;
  overload: boolean;
};

export type RadarResponse = {
  days: string[];
  rows: RadarRow[];
  overloadThreshold: number;
};

export type InspectorResponse = {
  org: { id: string; name: string };
  me: { displayName: string; role: Role };
  session: { dbRole: string; appOrgId: string; rlsEnabled: boolean };
  tables: { name: string; visible: number; totalInDb: number }[];
  lastDenied: { path: string; status: number; at: string } | null;
};

export type GuestLink = {
  enabled: boolean;
  token: string | null;
  createdAt: string | null;
};

export type GuestBoardResponse = {
  org: { name: string };
  board: BoardDetail["board"];
  columns: BoardDetail["columns"];
};

export type RecapMember = {
  user: Assignee;
  tasksDone: number;
  xp: number;
  topBadge: { code: string; name: string } | null;
};

export type RecapResponse = {
  board: {
    id: string;
    name: string;
    eventName: string | null;
    eventDate: string | null;
  };
  totals: { tasksDone: number; tasksTotal: number; xp: number };
  members: RecapMember[];
};
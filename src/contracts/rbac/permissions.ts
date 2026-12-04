export enum SystemRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  TECH_LEAD = 'TECH_LEAD',
  DEVELOPER = 'DEVELOPER',
  VIEWER = 'VIEWER',
}

export enum CompanyRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  FRONTEND_ENGINEER = 'FRONTEND_ENGINEER',
  BACKEND_ENGINEER = 'BACKEND_ENGINEER',
  FULLSTACK_ENGINEER = 'FULLSTACK_ENGINEER',
  DEVOPS = 'DEVOPS',
  UI_UX_DESIGNER = 'UI_UX_DESIGNER',
  QA_ENGINEER = 'QA_ENGINEER',
  PRODUCT_MANAGER = 'PRODUCT_MANAGER',
  TECH_LEAD = 'TECH_LEAD',
  SCRUM_MASTER = 'SCRUM_MASTER',
  DATA_ENGINEER = 'DATA_ENGINEER',
}

export enum Seniority {
  JUNIOR = 'JUNIOR',
  MID = 'MID',
  SENIOR = 'SENIOR',
  LEAD = 'LEAD',
  PRINCIPAL = 'PRINCIPAL',
}

export enum MemberStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ON_LEAVE = 'ON_LEAVE',
}

export enum ProjectStatus {
  PLANNING = 'PLANNING',
  ACTIVE = 'ACTIVE',
  ON_HOLD = 'ON_HOLD',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED',
}

export enum ProjectPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum ProjectRole {
  TECH_LEAD = 'TECH_LEAD',
  DEVELOPER = 'DEVELOPER',
  QA = 'QA',
  DESIGNER = 'DESIGNER',
  DEVOPS = 'DEVOPS',
  OBSERVER = 'OBSERVER',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  IN_REVIEW = 'IN_REVIEW',
  DONE = 'DONE',
  BLOCKED = 'BLOCKED',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum NotificationType {
  TASK_ASSIGNED = 'TASK_ASSIGNED',
  TASK_COMPLETED = 'TASK_COMPLETED',
  TASK_STATUS_CHANGED = 'TASK_STATUS_CHANGED',
  PROJECT_ASSIGNED = 'PROJECT_ASSIGNED',
  PROJECT_UPDATED = 'PROJECT_UPDATED',
  STANDUP_REMINDER = 'STANDUP_REMINDER',
  SYSTEM = 'SYSTEM',
}

export enum Permission {
  auth_manage_users = 'auth:manage_users',
  role_manage = 'role:manage',
  team_read = 'team:read',
  team_write = 'team:write',
  team_manage = 'team:manage',
  project_read = 'project:read',
  project_write = 'project:write',
  project_manage = 'project:manage',
  task_read = 'task:read',
  task_write = 'task:write',
  task_assign = 'task:assign',
  task_update_own = 'task:update_own',
  task_manage = 'task:manage',
  standup_write = 'standup:write',
  analytics_read = 'analytics:read',
  audit_read = 'audit:read',
  activity_read = 'activity:read',
}

const ALL_PERMISSIONS = Object.values(Permission);

export const DEFAULT_CUSTOM_ROLE_PERMISSIONS: readonly Permission[] = [
  Permission.team_read,
  Permission.project_read,
  Permission.task_read,
  Permission.task_update_own,
  Permission.analytics_read,
];

export const ROLE_PERMISSIONS: Record<string, readonly Permission[]> = {
  [SystemRole.SUPER_ADMIN]: ALL_PERMISSIONS,
  [SystemRole.ADMIN]: ALL_PERMISSIONS.filter((p) => p !== Permission.role_manage),
  [SystemRole.MANAGER]: [
    Permission.team_read,
    Permission.team_write,
    Permission.project_read,
    Permission.project_write,
    Permission.project_manage,
    Permission.task_read,
    Permission.task_write,
    Permission.task_assign,
    Permission.task_update_own,
    Permission.task_manage,
    Permission.standup_write,
    Permission.analytics_read,
    Permission.activity_read,
  ],
  [SystemRole.TECH_LEAD]: [
    Permission.team_read,
    Permission.project_read,
    Permission.project_write,
    Permission.task_read,
    Permission.task_write,
    Permission.task_assign,
    Permission.task_update_own,
    Permission.standup_write,
    Permission.analytics_read,
    Permission.activity_read,
  ],
  [SystemRole.DEVELOPER]: [
    Permission.team_read,
    Permission.project_read,
    Permission.task_read,
    Permission.task_update_own,
    Permission.standup_write,
    Permission.analytics_read,
  ],
  [SystemRole.VIEWER]: [
    Permission.team_read,
    Permission.project_read,
    Permission.task_read,
    Permission.analytics_read,
  ],
};

export function hasPermission(
  role: string,
  permission: Permission,
  customRolePermissions?: readonly Permission[],
): boolean {
  if (role === SystemRole.SUPER_ADMIN) return true;
  if (customRolePermissions) {
    return customRolePermissions.includes(permission);
  }
  const perms = ROLE_PERMISSIONS[role];
  if (perms) return perms.includes(permission);
  // Fallback for custom DB roles when dynamic permissions map isn't provided
  return DEFAULT_CUSTOM_ROLE_PERMISSIONS.includes(permission);
}

export enum AppModule {
  GALAXY = 'GALAXY',
  PROJECTS = 'PROJECTS',
  WORK_PLANNER = 'WORK_PLANNER',
  TEAM = 'TEAM',
  TASKS = 'TASKS',
  ANALYTICS = 'ANALYTICS',
  USER_ACTIVITY = 'USER_ACTIVITY',
  AUDIT = 'AUDIT',
  ROLE_ASSIGN = 'ROLE_ASSIGN',
}

export interface ModuleMetadata {
  key: AppModule;
  label: string;
  path: string;
  description: string;
  icon: string;
}

export const ALL_APP_MODULES: readonly ModuleMetadata[] = [
  {
    key: AppModule.GALAXY,
    label: 'Overview',
    path: '/dashboard',
    description: 'Interactive project & team topology and live delivery view',
    icon: 'Orbit',
  },
  {
    key: AppModule.PROJECTS,
    label: 'Projects',
    path: '/projects',
    description: 'Manage engineering projects, timelines, priorities, and sprint teams',
    icon: 'FolderKanban',
  },
  {
    key: AppModule.WORK_PLANNER,
    label: 'Squad & Daily Work',
    path: '/work-planner',
    description: 'Form project teams in bulk and assign daily work across every team member',
    icon: 'UsersRound',
  },
  {
    key: AppModule.TEAM,
    label: 'Team Directory',
    path: '/team',
    description: 'Track developer capacity, company roles, and organizational talent',
    icon: 'Users',
  },
  {
    key: AppModule.TASKS,
    label: 'Daily Tasks',
    path: '/tasks',
    description: 'Task assignments, daily standups, progress tracking, and streaks',
    icon: 'CheckSquare',
  },
  {
    key: AppModule.ANALYTICS,
    label: 'Analytics',
    path: '/analytics',
    description: 'Performance velocity charts, delivery metrics, and insights',
    icon: 'BarChart3',
  },
  {
    key: AppModule.USER_ACTIVITY,
    label: 'User Activity',
    path: '/user-activity',
    description: 'End-to-end login/logout sessions, work assignments, and daily user progress',
    icon: 'Activity',
  },
  {
    key: AppModule.AUDIT,
    label: 'Audit Trail',
    path: '/audit',
    description: 'Immutable system compliance logs, access events, and traceability',
    icon: 'Shield',
  },
  {
    key: AppModule.ROLE_ASSIGN,
    label: 'Manage Roles',
    path: '/role-assign',
    description: 'Add, edit, delete company roles and configure module access per role',
    icon: 'ShieldCheck',
  },
];

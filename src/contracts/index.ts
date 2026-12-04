// Central re-export barrel for the contracts package.
// All consumers import from "@/contracts" and get everything below.

export * from './events/domain-events.js';
export * from './rbac/permissions.js';
export * from './dtos/common.js';
export * from './dtos/auth.js';
export * from './dtos/team.js';
export * from './dtos/project.js';
export * from './dtos/task.js';
export * from './dtos/notification.js';
export * from './dtos/analytics.js';
export * from './dtos/role-assign.js';
export * from './dtos/user-activity.js';

// Conventional Commits with the scopes listed in the daily plan (section 3.2).
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'identity', 'user', 'organization', 'report', 'workorder', 'sla', 'media', 'activity',
        'notification', 'analytics', 'audit', 'settings', 'ai', 'shared', 'web', 'mobile',
        'api-client', 'infra', 'ci', 'backend',
      ],
    ],
  },
};

export const TESTING_MODE = process.env.ADMIN_TESTING_MODE === 'true';

if (TESTING_MODE && process.env.NODE_ENV === 'production') {
  throw new Error(
    'ADMIN_TESTING_MODE must not be enabled in production — it bypasses all admin login and branch scoping.'
  );
}

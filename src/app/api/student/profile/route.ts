import { requireUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

export interface StudentProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: string;
  studentCode: string | null;
  declaredTrack: string | null;
  declaredLevel: string | null;
  assignedTracks: string[];
  paymentStatus: string;
  isVerified: boolean;
  applicationStatus: string | null;
  cohortName: string | null;
  trackName: string | null;
}

export async function GET() {
  try {
    const ctx = await requireUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    // Fetch full user record with role and student fields
    const userResult = await admin.query(
      `SELECT id, email, full_name, avatar_url, role, student_code,
         declared_track, declared_level, assigned_tracks,
         payment_status, is_verified
       FROM users
       WHERE id = $1`,
      [user.id]
    );

    if (userResult.rows.length === 0) return fail('User not found', 404);
    const userData = userResult.rows[0];

    // Fetch latest application status
    const appResult = await admin.query(
      `SELECT status, cohort_id, track_id
       FROM applications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [user.id]
    );

    const application = appResult.rows[0];

    // Fetch cohort name if linked
    let cohortName: string | null = null;
    let trackName: string | null = null;

    if (application?.cohort_id) {
      const cohortResult = await admin.query(
        'SELECT name FROM cohorts WHERE id = $1',
        [application.cohort_id]
      );
      cohortName = cohortResult.rows[0]?.name ?? null;
    }

    if (application?.track_id) {
      const trackResult = await admin.query(
        'SELECT name FROM tracks WHERE id = $1',
        [application.track_id]
      );
      trackName = trackResult.rows[0]?.name ?? null;
    }

    // If no track from application, try from user's declared_track
    if (!trackName && userData.declared_track) {
      const trackResult = await admin.query(
        'SELECT name FROM tracks WHERE slug = $1',
        [userData.declared_track]
      );
      trackName = trackResult.rows[0]?.name ?? null;
    }

    const profile: StudentProfile = {
      id: userData.id,
      email: userData.email,
      fullName: userData.full_name,
      avatarUrl: userData.avatar_url,
      role: userData.role ?? 'STUDENT',
      studentCode: userData.student_code,
      declaredTrack: userData.declared_track,
      declaredLevel: userData.declared_level,
      assignedTracks: userData.assigned_tracks ?? [],
      paymentStatus: userData.payment_status,
      isVerified: userData.is_verified,
      applicationStatus: application?.status ?? null,
      cohortName,
      trackName,
    };

    return ok(profile);
  } catch (err) {
    console.error('Student profile error:', err);
    return fail('Internal server error', 500);
  }
}
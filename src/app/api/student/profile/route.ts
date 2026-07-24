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
    const { data: userData, error: userError } = await admin
      .from('users')
      .select(`
        id, email, full_name, avatar_url, role, student_code,
        declared_track, declared_level, assigned_tracks,
        payment_status, is_verified
      `)
      .eq('id', user.id)
      .single();

    if (userError || !userData) return fail('User not found', 404);

    // Fetch latest application status
    const { data: application } = await admin
      .from('applications')
      .select('status, cohort_id, track_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // Fetch cohort name if linked
    let cohortName: string | null = null;
    let trackName: string | null = null;

    if (application?.cohort_id) {
      const { data: cohort } = await admin
        .from('cohorts')
        .select('name')
        .eq('id', application.cohort_id)
        .single();
      cohortName = cohort?.name ?? null;
    }

    if (application?.track_id) {
      const { data: track } = await admin
        .from('tracks')
        .select('name')
        .eq('id', application.track_id)
        .single();
      trackName = track?.name ?? null;
    }

    // If no track from application, try from user's declared_track
    if (!trackName && userData.declared_track) {
      const { data: track } = await admin
        .from('tracks')
        .select('name')
        .eq('slug', userData.declared_track)
        .maybeSingle();
      trackName = track?.name ?? null;
    }

    const profile: StudentProfile = {
      id: userData.id,
      email: userData.email,
      fullName: userData.full_name,
      avatarUrl: userData.avatar_url,
      role: userData.role ?? 'STUDENT',
      studentCode: userData.student_code ?? null,
      declaredTrack: userData.declared_track ?? null,
      declaredLevel: userData.declared_level ?? null,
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

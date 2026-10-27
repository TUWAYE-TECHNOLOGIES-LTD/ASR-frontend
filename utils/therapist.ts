import { getSupabase } from "../lib/supabase";
import { useAuthStore } from "../store/auth.store";
import { captureAccount } from '../services/account-storage';
import type { PracticeAttempt } from '../types/practice-attempt.types';

/** Reads the exact metadata used by patient progress; assigned-patient RLS is authoritative. */
export async function getPatientPracticeAttempts(patientId: string): Promise<PracticeAttempt[]> {
  const account = captureAccount();
  const client = getSupabase();
  if (!client) throw new Error('Practice history is not configured');
  const attempts: PracticeAttempt[] = [];
  for (let offset=0; ; offset+=500) {
    const { data, error } = await client.from('practice_attempts').select('attempt')
      .eq('user_id',patientId).is('deleted_at',null).order('id',{ ascending:true }).range(offset,offset+499);
    account.assertCurrent();
    if (error) throw new Error('Patient practice history could not be loaded');
    attempts.push(...(data ?? []).map(row => row.attempt as PracticeAttempt)
      .filter(a => a.ownerId === patientId && a.activity === 'practice' && a.schemaVersion === 1));
    if ((data?.length ?? 0)<500) break;
  }
  return attempts.sort((a,b) => b.createdAt-a.createdAt);
}

export type AssignedTask = {
  id: string;
  therapist_id: string;
  patient_id: string;
  task_type: string;
  content_reference: string;
  notes: string;
  is_completed: boolean;
  created_at: string;
  therapist?: {
    full_name: string;
    phone: string;
  };
};

export async function getPatientTasks(): Promise<AssignedTask[]> {
  const supabase = getSupabase();
  const userId = useAuthStore.getState().user?.id;
  if (!supabase || !userId) return [];

  try {
    const { data, error } = await supabase
      .from("assigned_tasks")
      .select(`
        id,
        therapist_id,
        patient_id,
        task_type,
        content_reference,
        notes,
        is_completed,
        created_at,
        therapist:profiles!assigned_tasks_therapist_id_fkey (full_name, phone)
      `)
      .eq("patient_id", userId)
      .eq("is_completed", false)
      .order("created_at", { ascending: false });

    if (error) {
      if (error.code === '42P01') return []; // table doesn't exist
      throw error;
    }
    return (data || []).map((row: any) => ({
      ...row,
      therapist: Array.isArray(row.therapist) ? row.therapist[0] : row.therapist,
    })) as AssignedTask[];
  } catch (e) {
    console.error("Error fetching patient tasks:", e);
    return [];
  }
}

export async function markTaskCompleted(taskId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from("assigned_tasks")
      .update({ is_completed: true, completed_at: new Date().toISOString() })
      .eq("id", taskId);

    if (error) throw error;
    return true;
  } catch (e) {
    console.error("Error marking task completed:", e);
    return false;
  }
}

export type TherapistDashboardData = {
  earnings: number;
  patients: {
    id: string;
    full_name: string;
    phone: string;
  }[];
};

export async function getTherapistDashboardData(): Promise<TherapistDashboardData | null> {
  const supabase = getSupabase();
  const userId = useAuthStore.getState().user?.id;
  if (!supabase || !userId) return null;

  try {
    const { data: earningsData } = await supabase
      .from("therapist_earnings")
      .select("amount_earned")
      .eq("therapist_id", userId);
    
    const earnings = earningsData?.reduce((acc, curr) => acc + Number(curr.amount_earned), 0) || 0;

    const { data: patientsData } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("assigned_therapist_id", userId);

    return {
      earnings,
      patients: patientsData || []
    };
  } catch (e) {
    console.error("Error fetching therapist dashboard:", e);
    return null;
  }
}

export async function assignTaskToPatient(patientId: string, taskType: string, reference: string, notes: string): Promise<boolean> {
  const supabase = getSupabase();
  const therapistId = useAuthStore.getState().user?.id;
  if (!supabase || !therapistId) return false;

  try {
    const { error } = await supabase.from("assigned_tasks").insert({
      therapist_id: therapistId,
      patient_id: patientId,
      task_type: taskType,
      content_reference: reference,
      notes: notes,
      task_reference: reference, // from older schema
      task_title: reference, // from older schema
    });

    if (error) throw error;
    return true;
  } catch (e) {
    console.error("Error assigning task:", e);
    return false;
  }
}

export async function getPatientDetails(patientId: string) {
  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("id", patientId)
      .single();

    if (error) throw error;
    return data;
  } catch (e) {
    console.error("Error fetching patient details:", e);
    return null;
  }
}

export async function getPatientRecordings(patientId: string): Promise<any[]> {
  const account = captureAccount();
  const supabase = getSupabase();
  if (!supabase) throw new Error('Recording service is not configured');

  try {
    const { data, error } = await supabase
      .from("speech_recordings")
      .select("*")
      .eq("user_id", patientId)
      .order("created_at", { ascending: false });
    account.assertCurrent();

    if (error) {
      throw error;
    }
    
    if (!data || data.length === 0) return [];

    // Get signed URLs for all audio paths (since the bucket is private)
    const paths = data.map(r => r.audio_path).filter(Boolean);
    if (paths.length > 0) {
      const { data: urls, error: urlError } = await supabase.storage
        .from("speech-recordings")
        .createSignedUrls(paths, 3600); // 1 hour expiry

      if (!urlError && urls) {
        return data.map(rec => {
          const match = urls.find(u => u.path === rec.audio_path);
          return { ...rec, audio_url: match?.signedUrl || null };
        });
      }
    }
    
    return data;
  } catch (e) {
    account.assertCurrent();
    throw new Error('Patient recordings could not be loaded. Please retry.');
  }
}

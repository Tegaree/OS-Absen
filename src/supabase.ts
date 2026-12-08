import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Site {
  id: string;
  nama: string;
}

export interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  site_id: string;
  sites: Site | Site[] | null; // hasil join PostgREST
}

export interface Attendance {
  id: string;
  employee_id: string;
  work_date: string;
  check_in: string | null;
  check_out: string | null;
}

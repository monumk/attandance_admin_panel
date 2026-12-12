export type AttendanceFilter = 'all' | 'present' | 'absent' | 'late' | 'on_time';

export interface UserProfile {
  id: string;
  employee_code: string;
  full_name: string;
  phone: string;
  job_role: string;
  monthly_salary: number;
  standard_hours_per_day: number;
  working_days_per_month: number;
  effective_overtime_rate: number;
  biometric_enrolled: boolean;
  has_face_photo: boolean;
  face_image_b64?: string | null;
  work_latitude?: number | null;
  work_longitude?: number | null;
  allowed_radius_meters: number;
  work_location_name?: string | null;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  work_date: string;
  punch_in_time: string;
  punch_out_time: string | null;
  punch_in_method: string;
  punch_out_method: string | null;
  punch_in_note: string | null;
  punch_out_note: string | null;
  is_late: boolean;
  late_minutes: number;
  late_display: string;
  is_half_day: boolean;
  half_day_deduction: number;
  worked_hours: number;
  regular_hours: number;
  overtime_hours: number;
  daily_regular_pay: number;
  overtime_pay: number;
  daily_total_pay: number;
  status: string;
}

export interface AdminEmployeeRow {
  user: UserProfile;
  attendance_status: 'absent' | 'on_time' | 'late';
  today_record: AttendanceRecord | null;
}

export interface AdminEmployeesSummary {
  total_employees: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  on_time_today: number;
}

export interface AdminEmployeesListResponse {
  work_date: string;
  summary: AdminEmployeesSummary;
  employees: AdminEmployeeRow[];
}

export interface HolidayItem {
  id: string;
  holiday_date: string;
  title: string;
}

export interface MonthlySalarySummary {
  year: number;
  month: number;
  month_name: string;
  days_in_month: number;
  total_holidays: number;
  working_days_in_month: number;
  employee_code: string;
  full_name: string;
  job_role: string;
  monthly_salary: number;
  working_days_per_month: number;
  standard_hours_per_day: number;
  per_day_salary: number;
  hourly_rate: number;
  overtime_rate_per_hour: number;
  total_present_days: number;
  total_completed_days: number;
  total_half_days: number;
  total_regular_hours: number;
  total_overtime_hours: number;
  total_worked_hours: number;
  earned_base_salary: number;
  holiday_hours: number;
  holiday_pay: number;
  total_half_day_deduction: number;
  total_overtime_pay: number;
  total_payment: number;
  holidays: HolidayItem[];
  records: AttendanceRecord[];
}

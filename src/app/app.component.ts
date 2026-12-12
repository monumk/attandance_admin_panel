import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AdminEmployeeRow,
  AdminEmployeesSummary,
  AttendanceFilter,
  AttendanceRecord,
  HolidayItem,
  MonthlySalarySummary,
  UserProfile,
} from './models/admin.models';
import { AdminApiService } from './services/admin-api.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  isAuthenticated = false;
  loginUsername = 'admin';
  loginPassword = '';
  loginError = '';
  loggingIn = false;

  activeFilter: AttendanceFilter = 'all';
  searchQuery = '';
  selectedDate = this.todayIso();

  loading = false;
  errorMessage = '';
  summary: AdminEmployeesSummary = {
    total_employees: 0,
    present_today: 0,
    absent_today: 0,
    late_today: 0,
    on_time_today: 0,
  };
  employees: AdminEmployeeRow[] = [];

  // Edit User Modal
  editingUser: UserProfile | null = null;
  editUserForm: Record<string, unknown> = {};
  savingUser = false;

  // Edit Punch Modal
  punchTargetUser: UserProfile | null = null;
  punchWorkDate = this.todayIso();
  punchInTimeStr = '10:00';
  punchOutTimeStr = '18:00';
  punchNote = '';
  savingPunch = false;

  // Monthly Report Modal
  monthlyUser: UserProfile | null = null;
  monthlyYear = new Date().getFullYear();
  monthlyMonth = new Date().getMonth() + 1;
  monthlySummary: MonthlySalarySummary | null = null;
  loadingMonthly = false;

  // Holidays Modal
  showHolidaysModal = false;
  holidayYear = new Date().getFullYear();
  holidayMonth = new Date().getMonth() + 1;
  holidaysList: HolidayItem[] = [];
  loadingHolidays = false;
  newHolidayDate = this.todayIso();
  newHolidayTitle = '';
  savingHoliday = false;

  constructor(private api: AdminApiService) {}

  ngOnInit(): void {
    if (this.api.getToken()) {
      this.isAuthenticated = true;
      this.loadEmployees();
    }
  }

  todayIso(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  onLogin(): void {
    this.loginError = '';
    this.loggingIn = true;
    this.api.login(this.loginUsername, this.loginPassword).subscribe({
      next: (res) => {
        this.api.setToken(res.access_token);
        this.isAuthenticated = true;
        this.loggingIn = false;
        this.loadEmployees();
      },
      error: (err) => {
        this.loginError = err?.error?.detail || 'Invalid admin credentials.';
        this.loggingIn = false;
      },
    });
  }

  logout(): void {
    this.api.clearToken();
    this.isAuthenticated = false;
    this.employees = [];
  }

  setFilter(filter: AttendanceFilter): void {
    this.activeFilter = filter;
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;
    this.errorMessage = '';
    this.api
      .getEmployees(this.activeFilter, this.searchQuery, this.selectedDate)
      .subscribe({
        next: (res) => {
          this.summary = res.summary;
          this.employees = res.employees;
          this.loading = false;
        },
        error: (err) => {
          if (err?.status === 401) {
            this.logout();
          } else {
            this.errorMessage =
              err?.error?.detail || 'Failed to load employees.';
          }
          this.loading = false;
        },
      });
  }

  avatarSrc(user: UserProfile): string | null {
    if (!user.face_image_b64) return null;
    return user.face_image_b64.startsWith('data:')
      ? user.face_image_b64
      : `data:image/jpeg;base64,${user.face_image_b64}`;
  }

  formatTime(iso?: string | null): string {
    if (!iso) return '--:--';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  formatLate(minutes?: number | null, lateDisplay?: string | null): string {
    if (lateDisplay) return lateDisplay;
    const mins = minutes || 0;
    if (mins <= 0) return '0m';
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  // --- Edit User Modal ---
  openEditUser(user: UserProfile): void {
    this.editingUser = user;
    this.editUserForm = {
      full_name: user.full_name,
      phone: user.phone,
      job_role: user.job_role,
      monthly_salary: user.monthly_salary,
      standard_hours_per_day: user.standard_hours_per_day,
      working_days_per_month: user.working_days_per_month,
      overtime_rate_per_hour: user.effective_overtime_rate,
      work_location_name: user.work_location_name || '',
      work_latitude: user.work_latitude ?? '',
      work_longitude: user.work_longitude ?? '',
      allowed_radius_meters: user.allowed_radius_meters,
      password: '',
    };
  }

  closeEditUser(): void {
    this.editingUser = null;
  }

  saveUser(): void {
    if (!this.editingUser) return;
    this.savingUser = true;
    const payload: Record<string, unknown> = {
      full_name: this.editUserForm['full_name'],
      phone: this.editUserForm['phone'],
      job_role: this.editUserForm['job_role'],
      monthly_salary: Number(this.editUserForm['monthly_salary']),
      standard_hours_per_day: Number(
        this.editUserForm['standard_hours_per_day']
      ),
      working_days_per_month: Number(
        this.editUserForm['working_days_per_month']
      ),
      overtime_rate_per_hour:
        this.editUserForm['overtime_rate_per_hour'] !== ''
          ? Number(this.editUserForm['overtime_rate_per_hour'])
          : null,
      work_location_name: this.editUserForm['work_location_name'] || null,
      allowed_radius_meters: Number(this.editUserForm['allowed_radius_meters']),
    };

    if (
      this.editUserForm['work_latitude'] !== '' &&
      this.editUserForm['work_longitude'] !== ''
    ) {
      payload['work_latitude'] = Number(this.editUserForm['work_latitude']);
      payload['work_longitude'] = Number(this.editUserForm['work_longitude']);
    }

    const pw = String(this.editUserForm['password'] || '').trim();
    if (pw) {
      payload['password'] = pw;
    }

    this.api.updateEmployee(this.editingUser.id, payload).subscribe({
      next: () => {
        this.savingUser = false;
        this.editingUser = null;
        this.loadEmployees();
      },
      error: (err) => {
        alert(err?.error?.detail || 'Could not update employee.');
        this.savingUser = false;
      },
    });
  }

  // --- Edit Punch Modal ---
  openEditPunch(
    user: UserProfile,
    record: AttendanceRecord | null,
    dateOverride?: string
  ): void {
    this.punchTargetUser = user;
    this.punchWorkDate = dateOverride || record?.work_date || this.selectedDate;
    this.punchInTimeStr = record?.punch_in_time
      ? this.extractHhMm(record.punch_in_time)
      : '10:00';
    this.punchOutTimeStr = record?.punch_out_time
      ? this.extractHhMm(record.punch_out_time)
      : '';
    this.punchNote = record?.punch_in_note || '';
  }

  private extractHhMm(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  closeEditPunch(): void {
    this.punchTargetUser = null;
  }

  savePunch(): void {
    if (!this.punchTargetUser || !this.punchInTimeStr) return;
    this.savingPunch = true;
    const punchInIso = `${this.punchWorkDate}T${this.punchInTimeStr}:00`;
    const punchOutIso = this.punchOutTimeStr.trim()
      ? `${this.punchWorkDate}T${this.punchOutTimeStr.trim()}:00`
      : null;

    this.api
      .upsertAttendance(this.punchTargetUser.id, this.punchWorkDate, {
        punch_in_time: punchInIso,
        punch_out_time: punchOutIso,
        note: this.punchNote || null,
      })
      .subscribe({
        next: () => {
          this.savingPunch = false;
          const uid = this.punchTargetUser?.id;
          this.punchTargetUser = null;
          this.loadEmployees();
          if (this.monthlyUser && uid === this.monthlyUser.id) {
            this.loadMonthly();
          }
        },
        error: (err) => {
          alert(err?.error?.detail || 'Failed to update punch times.');
          this.savingPunch = false;
        },
      });
  }

  // --- Monthly Report Modal ---
  openMonthly(user: UserProfile): void {
    this.monthlyUser = user;
    this.loadMonthly();
  }

  closeMonthly(): void {
    this.monthlyUser = null;
    this.monthlySummary = null;
  }

  changeMonth(delta: number): void {
    let m = this.monthlyMonth + delta;
    let y = this.monthlyYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    this.monthlyMonth = m;
    this.monthlyYear = y;
    this.loadMonthly();
  }

  loadMonthly(): void {
    if (!this.monthlyUser) return;
    this.loadingMonthly = true;
    this.api
      .getEmployeeMonthly(
        this.monthlyUser.id,
        this.monthlyYear,
        this.monthlyMonth
      )
      .subscribe({
        next: (res) => {
          this.monthlySummary = res;
          this.loadingMonthly = false;
        },
        error: () => {
          this.loadingMonthly = false;
        },
      });
  }

  // --- Holidays Modal ---
  openHolidaysModal(): void {
    this.showHolidaysModal = true;
    this.loadHolidays();
  }

  closeHolidaysModal(): void {
    this.showHolidaysModal = false;
  }

  changeHolidayMonth(delta: number): void {
    let m = this.holidayMonth + delta;
    let y = this.holidayYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    this.holidayMonth = m;
    this.holidayYear = y;
    this.loadHolidays();
  }

  loadHolidays(): void {
    this.loadingHolidays = true;
    this.api.getHolidays(this.holidayYear, this.holidayMonth).subscribe({
      next: (list) => {
        this.holidaysList = list;
        this.loadingHolidays = false;
      },
      error: () => {
        this.loadingHolidays = false;
      },
    });
  }

  saveHoliday(): void {
    if (!this.newHolidayDate || !this.newHolidayTitle.trim()) return;
    this.savingHoliday = true;
    this.api
      .markHoliday(this.newHolidayDate, this.newHolidayTitle.trim())
      .subscribe({
        next: () => {
          this.savingHoliday = false;
          this.newHolidayTitle = '';
          this.loadHolidays();
        },
        error: (err) => {
          alert(err?.error?.detail || 'Could not mark holiday.');
          this.savingHoliday = false;
        },
      });
  }

  removeHoliday(holidayDate: string): void {
    this.api.deleteHoliday(holidayDate).subscribe({
      next: () => this.loadHolidays(),
      error: () => alert('Could not delete holiday.'),
    });
  }
}

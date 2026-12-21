import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AdminEmployeesListResponse,
  AttendanceFilter,
  AttendanceRecord,
  HolidayItem,
  MonthlySalarySummary,
  UserProfile,
} from '../models/admin.models';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  readonly baseUrl = 'https://attandance-backend-sgkp.onrender.com/api/admin';
  private readonly tokenKey = 'alpine_admin_jwt';

  constructor(private http: HttpClient) {}

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  setToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  clearToken(): void {
    localStorage.removeItem(this.tokenKey);
  }

  private authHeaders(): HttpHeaders {
    const token = this.getToken() || '';
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  login(username: string, password: string): Observable<{ access_token: string; username: string }> {
    return this.http.post<{ access_token: string; username: string }>(
      `${this.baseUrl}/login`,
      { username, password }
    );
  }

  getEmployees(
    filter: AttendanceFilter,
    search: string,
    workDate: string
  ): Observable<AdminEmployeesListResponse> {
    let params = new HttpParams()
      .set('filter', filter)
      .set('work_date', workDate);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<AdminEmployeesListResponse>(`${this.baseUrl}/employees`, {
      headers: this.authHeaders(),
      params,
    });
  }

  updateEmployee(
    userId: string,
    payload: Record<string, unknown>
  ): Observable<UserProfile> {
    return this.http.patch<UserProfile>(
      `${this.baseUrl}/employees/${userId}`,
      payload,
      { headers: this.authHeaders() }
    );
  }

  getEmployeeMonthly(
    userId: string,
    year: number,
    month: number
  ): Observable<MonthlySalarySummary> {
    const params = new HttpParams().set('year', year).set('month', month);
    return this.http.get<MonthlySalarySummary>(
      `${this.baseUrl}/employees/${userId}/monthly`,
      { headers: this.authHeaders(), params }
    );
  }

  upsertAttendance(
    userId: string,
    workDate: string,
    payload: {
      punch_in_time: string;
      punch_out_time: string | null;
      note: string | null;
    }
  ): Observable<AttendanceRecord> {
    return this.http.put<AttendanceRecord>(
      `${this.baseUrl}/employees/${userId}/attendance/${workDate}`,
      payload,
      { headers: this.authHeaders() }
    );
  }

  getHolidays(year: number, month: number): Observable<HolidayItem[]> {
    const params = new HttpParams().set('year', year).set('month', month);
    return this.http.get<HolidayItem[]>(`${this.baseUrl}/holidays`, {
      headers: this.authHeaders(),
      params,
    });
  }

  markHoliday(holiday_date: string, title: string): Observable<HolidayItem> {
    return this.http.post<HolidayItem>(
      `${this.baseUrl}/holidays`,
      { holiday_date, title },
      { headers: this.authHeaders() }
    );
  }

  deleteHoliday(holidayDate: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/holidays/${holidayDate}`, {
      headers: this.authHeaders(),
    });
  }
}

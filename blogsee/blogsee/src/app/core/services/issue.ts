import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment.development';

import { CreateIssueDto } from '../../ServiceModels/v1/Issue/CreateIssueDto';
import { IssueDto } from '../../ServiceModels/v1/Issue/IssueDto';
import { UpdateIssueDto } from '../../ServiceModels/v1/Issue/UpdateIssueDto';
import { IssueStatus } from '../../Enums_TypeScript/IssueStatus';

@Injectable({
  providedIn: 'root'
})
export class IssueService {

  private apiUrl = `${environment.apiUrl}/Issue`;

  constructor(
    private http: HttpClient
  ) {}

  getIssues(): Observable<IssueDto[]> {

    return this.http.get<IssueDto[]>(
      this.apiUrl
    );

  }

  getIssueById(
    issueId: number
  ): Observable<IssueDto> {

    return this.http.get<IssueDto>(
      `${this.apiUrl}/${issueId}`
    );

  }

  createIssue(
    issue: CreateIssueDto
  ): Observable<IssueDto> {

    return this.http.post<IssueDto>(
      this.apiUrl,
      issue
    );

  }

  updateIssue(
    issueId: number,
    issue: UpdateIssueDto
  ): Observable<IssueDto> {

    return this.http.put<IssueDto>(
      `${this.apiUrl}/${issueId}`,
      issue
    );

  }

  deleteIssue(
    issueId: number
  ): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}/${issueId}`
    );

  }

  getIssueStatus(
    issueId: number
  ): Observable<IssueStatus> {

    return this.http.get<IssueStatus>(
      `${this.apiUrl}/${issueId}/status`
    );

  }

}
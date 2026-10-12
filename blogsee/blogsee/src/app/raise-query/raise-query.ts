import { IonContent } from '@ionic/angular';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IssueService } from '../core/services/issue';

import { CreateIssueDto } from '../ServiceModels/v1/Issue/CreateIssueDto';
import { IssueDto } from '../ServiceModels/v1/Issue/IssueDto';
import { UpdateIssueDto } from '../ServiceModels/v1/Issue/UpdateIssueDto';
import { IssueStatus } from '../Enums_TypeScript/IssueStatus';


interface Query {

  id: string;

  issueId: number;

  title: string;

  description: string;

  status: 'Pending' | 'In-progress' | 'Resolved' | 'Reach Soon';

  date: string;

}


@Component({

  selector: 'app-raise-query',

  standalone: true,

  imports: [
    IonContent,
    CommonModule,
    FormsModule
  ],

  templateUrl: './raise-query.html',

  styleUrl: './raise-query.css'

})


export class RaiseQueryComponent implements OnInit {


  /* =========================================
     MODALS
  ========================================= */

  showModal = false;

  showDeleteModal = false;


  /* =========================================
     EDIT
  ========================================= */

  isEditing = false;

  editingQueryId: number | null = null;


  /* =========================================
     DELETE
  ========================================= */

  queryToDelete: Query | null = null;


  /* =========================================
     SEARCH / FILTER
  ========================================= */

  searchText = '';

  selectedStatus = 'All';


  /* =========================================
     FORM
  ========================================= */

  newQuery = {

    title: '',

    description: ''

  };


  /* =========================================
     QUERIES
  ========================================= */

  queries: Query[] = [];


  constructor(
    private issueService: IssueService
  ) {}


  /* =========================================
     INITIALIZE
  ========================================= */

  ngOnInit(): void {

    this.loadIssues();

  }


  /* =========================================
     GET ALL ISSUES
  ========================================= */

  loadIssues(): void {

    this.issueService.getIssues().subscribe({

      next: (issues: IssueDto[]) => {

        this.queries = [];

        if (!issues) {

          return;

        }

        for (const issue of issues) {

          this.queries.push(
            this.convertIssueToQuery(issue)
          );

        }

      },

      error: (error) => {

        console.error(
          'Error loading issues:',
          error
        );

      }

    });

  }


  /* =========================================
     CONVERT API DATA FOR EXISTING HTML
  ========================================= */

  convertIssueToQuery(
    issue: IssueDto
  ): Query {

    return {

      id: `QRY-${issue.issueId}`,

      issueId: issue.issueId,

      title: issue.subject,

      description: issue.description,

      status: this.convertStatus(issue.status),

      date: this.formatDate(issue.createdAt)

    };

  }


  /* =========================================
     BACK
  ========================================= */

  goBack(): void {

    window.history.back();

  }


  /* =========================================
     OPEN NEW QUERY
  ========================================= */

  openQueryModal(): void {

    this.isEditing = false;

    this.editingQueryId = null;

    this.newQuery = {

      title: '',

      description: ''

    };

    this.showModal = true;

  }


  /* =========================================
     EDIT QUERY
  ========================================= */

  editQuery(
    query: Query
  ): void {

    this.isEditing = true;

    this.editingQueryId = query.issueId;

    this.newQuery = {

      title: query.title,

      description: query.description

    };

    this.showModal = true;

  }


  /* =========================================
     CLOSE MODAL
  ========================================= */

  closeQueryModal(): void {

    this.showModal = false;

    this.isEditing = false;

    this.editingQueryId = null;

    this.newQuery = {

      title: '',

      description: ''

    };

  }


  /* =========================================
     SUBMIT QUERY
  ========================================= */

  submitQuery(): void {

    const title =
      this.newQuery.title.trim();

    const description =
      this.newQuery.description.trim();


    if (
      !title ||
      !description
    ) {

      return;

    }


    /* =====================================
       UPDATE EXISTING ISSUE
    ===================================== */

    if (
      this.isEditing &&
      this.editingQueryId !== null
    ) {

      const updateData: UpdateIssueDto = {

        subject: title,

        description: description

      };


      this.issueService.updateIssue(

        this.editingQueryId,

        updateData

      ).subscribe({

        next: (updatedIssue: IssueDto) => {

          const index =
            this.queries.findIndex(

              query =>
                query.issueId ===
                this.editingQueryId

            );


          if (index !== -1) {

            this.queries[index] =
              this.convertIssueToQuery(
                updatedIssue
              );

          }


          this.closeQueryModal();

        },

        error: (error) => {

          console.error(
            'Error updating issue:',
            error
          );

        }

      });


      return;

    }


    /* =====================================
       CREATE NEW ISSUE
    ===================================== */

    const createData: CreateIssueDto = {

      subject: title,

      description: description

    };


    this.issueService.createIssue(

      createData

    ).subscribe({

      next: (createdIssue: IssueDto) => {

        const query =
          this.convertIssueToQuery(
            createdIssue
          );


        this.queries.unshift(
          query
        );


        this.closeQueryModal();

      },

      error: (error) => {

        console.error(
          'Error creating issue:',
          error
        );

      }

    });

  }


  /* =========================================
     DELETE CONFIRMATION
  ========================================= */

  confirmDelete(
    query: Query
  ): void {

    this.queryToDelete = query;

    this.showDeleteModal = true;

  }


  /* =========================================
     DELETE ISSUE
  ========================================= */

  deleteQuery(): void {

    if (!this.queryToDelete) {

      return;

    }


    const issueId =
      this.queryToDelete.issueId;


    this.issueService.deleteIssue(

      issueId

    ).subscribe({

      next: () => {

        this.queries =
          this.queries.filter(

            query =>
              query.issueId !== issueId

          );


        this.queryToDelete = null;

        this.showDeleteModal = false;

      },

      error: (error) => {

        console.error(
          'Error deleting issue:',
          error
        );

      }

    });

  }


  /* =========================================
     CANCEL DELETE
  ========================================= */

  cancelDelete(): void {

    this.queryToDelete = null;

    this.showDeleteModal = false;

  }


  /* =========================================
     FILTER
  ========================================= */

  filterQueries(
    status: string
  ): void {

    this.selectedStatus = status;

  }


  /* =========================================
     SEARCH + FILTER
  ========================================= */

  filteredQueries(): Query[] {

    return this.queries.filter(

      query => {

        const matchesStatus =

          this.selectedStatus === 'All' ||

          query.status ===
          this.selectedStatus;


        const search =
          this.searchText
            .toLowerCase()
            .trim();


        const matchesSearch =

          query.title
            .toLowerCase()
            .includes(search)

          ||

          query.description
            .toLowerCase()
            .includes(search)

          ||

          query.id
            .toLowerCase()
            .includes(search);


        return (
          matchesStatus &&
          matchesSearch
        );

      }

    );

  }


  /* =========================================
     API STATUS → UI STATUS
  ========================================= */

  convertStatus(
    status: IssueStatus
  ):
    'Pending' |
    'In-progress' |
    'Resolved' |
    'Reach Soon' {

    if (
      status === IssueStatus.Pending
    ) {

      return 'Pending';

    }


    if (
      status === IssueStatus.InProgress
    ) {

      return 'In-progress';

    }


    if (
      status === IssueStatus.Resolved
    ) {

      return 'Resolved';

    }


    if (
      status === IssueStatus.Closed
    ) {

      return 'Reach Soon';

    }


    return 'Pending';

  }


  /* =========================================
     STATUS CLASS
  ========================================= */

  getStatusClass(
    status: string
  ): string {

    if (
      status === 'Pending'
    ) {

      return 'pending';

    }


    if (
      status === 'In-progress'
    ) {

      return 'In-progress';

    }


    if (
      status === 'Resolved'
    ) {

      return 'resolved';

    }


    if (
      status === 'Reach Soon'
    ) {

      return 'Reach Soon';

    }


    return '';

  }


  /* =========================================
     COUNT
  ========================================= */

  getCount(
    status: string
  ): number {

    let count = 0;


    for (
      const query of this.queries
    ) {

      if (
        query.status === status
      ) {

        count++;

      }

    }


    return count;

  }


  /* =========================================
     FORMAT DATE
  ========================================= */

  formatDate(
    date: string
  ): string {

    if (!date) {

      return '';

    }


    const parsedDate =
      new Date(date);


    if (
      isNaN(
        parsedDate.getTime()
      )
    ) {

      return date;

    }


    return parsedDate.toLocaleDateString(

      'en-US',

      {

        month: 'short',

        day: 'numeric',

        year: 'numeric'

      }

    );

  }

}
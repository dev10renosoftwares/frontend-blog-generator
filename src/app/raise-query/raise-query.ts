import { IonContent } from '@ionic/angular/ion-content';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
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
  loadingQueries = false;
  savingQuery = false;
  queryLoadError = '';
  queryMessage = '';
  private hasEnteredPage = false;


  constructor(
    private issueService: IssueService,
    private changeDetector: ChangeDetectorRef
  ) {}


  /* =========================================
     INITIALIZE
  ========================================= */

  ngOnInit(): void {

    this.loadIssues();

  }

  // Ionic keeps routed pages alive. Refresh whenever the user returns to this page.
  ionViewWillEnter(): void {
    if (this.hasEnteredPage) {
      this.loadIssues();
    }
    this.hasEnteredPage = true;
  }


  /* =========================================
     GET ALL ISSUES
  ========================================= */

  loadIssues(): void {

    this.loadingQueries = true;
    this.queryLoadError = '';
    this.changeDetector.markForCheck();

    this.issueService.getIssues().subscribe({

      next: (issues: IssueDto[]) => {

        this.queries = Array.isArray(issues)
          ? issues.map(issue => this.convertIssueToQuery(issue))
          : [];
        this.loadingQueries = false;
        this.changeDetector.markForCheck();

      },

      error: (error) => {

        console.error(
          'Error loading issues:',
          error
        );
        this.loadingQueries = false;
        this.queryLoadError = 'Unable to load your queries. Please try again.';
        this.changeDetector.markForCheck();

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

    this.queryMessage = '';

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

    if (this.savingQuery) return;
    this.queryMessage = '';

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

      this.savingQuery = true;
      this.changeDetector.markForCheck();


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
          this.savingQuery = false;
          this.queryMessage = 'Query updated.';
          this.changeDetector.markForCheck();

        },

        error: (error) => {

          console.error(
            'Error updating issue:',
            error
          );
          this.savingQuery = false;
          this.queryMessage = 'Unable to update the query. Please try again.';
          this.changeDetector.markForCheck();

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

    this.savingQuery = true;
    this.changeDetector.markForCheck();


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
        this.savingQuery = false;
        this.queryMessage = 'Your query was submitted.';
        this.changeDetector.markForCheck();

      },

      error: (error) => {

        console.error(
          'Error creating issue:',
          error
        );
        this.savingQuery = false;
        this.queryMessage = 'Unable to submit the query. Please try again.';
        this.changeDetector.markForCheck();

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
        this.changeDetector.markForCheck();

      },

      error: (error) => {

        console.error(
          'Error deleting issue:',
          error
        );
        this.changeDetector.markForCheck();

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

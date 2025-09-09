import { AfterViewInit, Component, OnInit, ViewChild, TemplateRef } from '@angular/core';
import { FormControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { GlobalFormBuilder } from 'src/app/core/globalFormBuilder';
import { NotificationService } from 'src/app/core/services/notification.service';
import { UserResponseDto } from 'src/app/mavoyantebackend/models';
import { RoleService, UsersService } from 'src/app/mavoyantebackend/services';
import { CommonService } from 'src/app/core/services/common.service';
import Swal from 'sweetalert2';

// Update the StaffFilters interface to match the API types
export interface StaffFilters {
  page?: number;
  limit?: number;
  email?: string;
  phone?: string;
  isPhoneVerified?: boolean;
  isVerified?: boolean;
  roleId?: number;
  orderBy?: 'createdAt:desc' | 'createdAt:asc' | 'deliveryDate:asc' | 'deliveryDate:desc' | 'pricePerKg:asc' | 'pricePerKg:desc';
}

@Component({
  selector: 'app-staff',
  templateUrl: './staff.component.html',
  styleUrls: ['./staff.component.scss']
})
export class StaffComponent implements OnInit, AfterViewInit {
  breadCrumbItems: Array<{}>;
  // Table properties
  displayedColumns: string[] = ['firstName', 'email','phone', 'role', 'status','isVerified', 'isPhoneVerified', 'actions'];
  dataSource: MatTableDataSource<UserResponseDto> = new MatTableDataSource<UserResponseDto>([]);
 
   // Pagination properties
   totalItems = 0;
   currentPage = 1;
   pageSize = 10;
   pageSizeOptions = [5, 10, 25, 50];
   
  // Loading state
  isLoading = false;
  
  // Filters
  filters: StaffFilters = {
    page: 1,
    limit: 10,
    roleId:3,
    orderBy: 'createdAt:desc' as const
  };
  
  // Search controls
  emailSearchControl = new FormControl('');
  phoneSearchControl = new FormControl('');
  
  // Filter controls
  isVerifiedFilter = new FormControl<boolean | null>(null);
  isPhoneVerifiedFilter = new FormControl<boolean | null>(null);
  roleFilter = new FormControl<number | null>(null);
  
  // Role options (you can fetch this from your backend)
  roleOptions = [];

  Math = Math;

  // Modal properties
  staffForm: FormGroup;
  selectedUser: UserResponseDto | null = null;
  isSubmitting = false;
  isEditMode = false;

  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild('modalTemplate') modalTemplate: TemplateRef<any>;

  private currentDialogRef: MatDialogRef<any> | null = null;

 constructor(
   private userService: UsersService,
   private userRoleService: RoleService,
   private globalFormBuilder: GlobalFormBuilder, 
     private notificationService: NotificationService,
     private dialog: MatDialog,
     private fb: FormBuilder,
     private commonService: CommonService
 ){
  this.staffForm = this.globalFormBuilder.staffForm()

 }



  ngOnInit(): void {
    this.breadCrumbItems = [{ label: 'Tables' }, { label: 'Staff Management', active: true }];
  this.staffForm = this.globalFormBuilder.staffForm()

 // Set up search debouncing
 this.setupSearchDebouncing();
    
 // Load initial data
 this.loadStaff();

 //load user roles
 this.loadUserRoles()
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

 

  /**
   * Load staff data from API
   */
  loadStaff(): void {
    this.isLoading = true;
    
    this.userService.userControllerGetAllOperators(this.filters).subscribe({
      next: (response: any) => {
        console.log('Staff data:', response);
        
        // Handle the actual response structure: {items: Array, meta: Object}
        if (response && response.items) {
          this.dataSource.data = response.items;
          this.totalItems = response.meta?.totalItems || 0;
          this.currentPage = response.meta?.currentPage || 1;
          this.pageSize = response.meta?.itemsPerPage || 10;
        } else {
          this.dataSource.data = [];
          this.totalItems = 0;
        }
        
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading staff:', error);
        this.notificationService.error('Failed to load staff data. Please try again.');
        this.isLoading = false;
      }
    });
  }

    /**
   * Load user roles data from API
   */

  loadUserRoles(): void {
    const requestParams = {
      page:1,
      limit:10 as number,
      code:''
    }
    this.userRoleService.roleControllerGetAllRoles(requestParams).subscribe({
      next: (response: any) => {
        console.log("user roles", response.items);
      // Filter out multiple roles
      const excludedRoles = ['USER']; // Add more roles to exclude if needed
      this.roleOptions = response.items.filter((role: any) => 
        !excludedRoles.includes(role.code.toUpperCase())
      );
      console.log(this.roleOptions)
      },
      error: (error) => {
        console.error('Error loading user roles:', error);
        this.notificationService.error('Failed to load user roles. Please try again.');
      }
    });
  }

  /**
   * Handle pagination changes
   */
  onPageChange(event: PageEvent): void {
    this.filters.page = event.pageIndex + 1;
    this.filters.limit = event.pageSize;
    this.currentPage = event.pageIndex + 1;
    this.pageSize = event.pageSize;
    this.loadStaff();
  }

  /**
   * Handle sorting changes
   */
  onSortChange(event: Sort): void {
    if (event.direction && event.active === 'createdAt') {
      this.filters.orderBy = `createdAt:${event.direction}` as 'createdAt:asc' | 'createdAt:desc';
    } else {
      this.filters.orderBy = 'createdAt:desc';
    }
    this.loadStaff();
  }

  /**
   * Apply filters
   */
  applyFilters(): void {
    this.filters.isVerified = this.isVerifiedFilter.value || undefined;
    this.filters.isPhoneVerified = this.isPhoneVerifiedFilter.value || undefined;
    this.filters.roleId = this.roleFilter.value || undefined;
    this.filters.page = 1; // Reset to first page
    this.loadStaff();
  }

  /**
   * Clear all filters
   */
  clearFilters(): void {
    this.emailSearchControl.setValue('');
    this.phoneSearchControl.setValue('');
    this.isVerifiedFilter.setValue(null);
    this.isPhoneVerifiedFilter.setValue(null);
    this.roleFilter.setValue(null);
    
    this.filters = {
      page: 1,
      roleId:3,
      limit: this.pageSize,
      orderBy: 'createdAt:desc'
    };
    
    this.loadStaff();
  }


  /**
   * Format date for display
   */
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }



    /**
   * Set up search input debouncing
   */
    private setupSearchDebouncing(): void {
      // Email search debouncing
      this.emailSearchControl.valueChanges.pipe(
        debounceTime(500),
        distinctUntilChanged()
      ).subscribe(value => {
        this.filters.email = value || undefined;
        this.filters.page = 1; // Reset to first page
        this.loadStaff();
      });
  
      // Phone search debouncing
      this.phoneSearchControl.valueChanges.pipe(
        debounceTime(500),
        distinctUntilChanged()
      ).subscribe(value => {
        this.filters.phone = value || undefined;
        this.filters.page = 1; // Reset to first page
        this.loadStaff();
      });
    }

     /**
   * Open create modal
   */
  onCreateStaff(): void {
    this.isEditMode = false;
    this.selectedUser = null;
    this.commonService.resetForm(this.staffForm)
    
    this.currentDialogRef = this.dialog.open(this.modalTemplate, {
      width: '600px',
      maxWidth: '90vw',
      disableClose: true,
      data: { mode: 'create' }
    });

    this.currentDialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log('Refresh the table')
        this.loadStaff(); 
      }
      this.currentDialogRef = null;
    });
  }



  /**
   * Open edit modal
   */
  onEditStaff(user: UserResponseDto): void {
    this.isEditMode = true;
    this.selectedUser = user;
    this.populateEditForm(user);
    
    this.currentDialogRef = this.dialog.open(this.modalTemplate, {
      width: '600px',
      maxWidth: '90vw',
      disableClose: true,
      data: { mode: 'edit', user }
    });

    this.currentDialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log('Refresh the table')
        this.loadStaff(); 
      }
      this.currentDialogRef = null;
    });
  }





/**
 * Populate the form with user data
 */
private populateEditForm(user: UserResponseDto): void {
  this.staffForm.patchValue({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    roleId: user.role?.id,
   
  });
}

/**
 * Submit the form (create or update)
 */
onSubmitForm(): void {
  if (this.staffForm.invalid) {
    return;
  }
  console.log("edit mode")

  this.isSubmitting = true;
  //deactivate form
  this.commonService.disableForm(this.staffForm)
  const formData = {
    email: this.staffForm.value.email,
    firstName: this.staffForm.value.firstName,
    lastName: this.staffForm.value.lastName,
    phoneNumber: this.staffForm.value.phone,
    roleId: this.staffForm.value.roleId
  }

  if (this.isEditMode && this.selectedUser) {
    // Update existing user
    this.userService.userControllerUpdateStaff({
      idUser: this.selectedUser.id, 
      body: formData 
    }).subscribe({
      next: (response) => {
        console.log("edit", response)
        this.notificationService.success('Staff member updated successfully!');
        this.isSubmitting = false;
        this.commonService.enableForm(this.staffForm)
        
        // Close the specific dialog with success result
        if (this.currentDialogRef) {
          this.currentDialogRef.close(true);
        }
      },
      error: (error) => {
        console.error('Error updating staff:', error);
        this.notificationService.error('Failed to update staff member. Please try again.');
        this.isSubmitting = false;
        this.commonService.enableForm(this.staffForm)
      }
    });
  } else {
    // Create new user
    this.userService.userControllerCreateStaff({
      body: formData
    }).subscribe({
      next: (response) => {
        this.notificationService.success('Staff member created successfully!');
        this.isSubmitting = false;
        this.commonService.enableForm(this.staffForm)
        
        // Close the specific dialog with success result
        if (this.currentDialogRef) {
          this.currentDialogRef.close(true);
        }
      },
      error: (error) => {
        console.error('Error creating staff:', error);
        this.notificationService.error('Failed to create staff member. Please try again.');
        this.isSubmitting = false;
        this.commonService.enableForm(this.staffForm)
      }
    });
  }
}



/**
 * Get modal title based on mode
 */
getModalTitle(): string {
  return this.isEditMode ? 'Edit Staff Member' : 'Create New Staff Member';
}

/**
 * Get submit button text based on mode
 */
getSubmitButtonText(): string {
  return this.isEditMode ? 'Update Staff' : 'Create Staff';
}

  /**
   * Deactivate staff member with confirmation
   */
  onDeactivateStaff(staff: UserResponseDto): void {
    Swal.fire({
      title: 'Deactivate Staff Member?',
      text: `Are you sure you want to deactivate ${staff.firstName} ${staff.lastName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f46a6a',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, deactivate!',
      cancelButtonText: 'Cancel',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.toggleStaffActivation(staff, true);
      }
    });
  }

  /**
   * Activate staff member with confirmation
   */
  onActivateStaff(staff: UserResponseDto): void {
    Swal.fire({
      title: 'Activate Staff Member?',
      text: `Are you sure you want to activate ${staff.firstName} ${staff.lastName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#34c38f',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, activate!',
      cancelButtonText: 'Cancel',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.toggleStaffActivation(staff, false);
      }
    });
  }

  /**
   * Delete staff member with confirmation
   */
  onDeleteStaff(staff: UserResponseDto): void {
    Swal.fire({
      title: 'Delete Staff Member?',
      text: `Are you sure you want to permanently delete ${staff.firstName} ${staff.lastName}? This action cannot be undone!`,
      icon: 'error',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, delete permanently!',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      customClass: {
        confirmButton: 'btn btn-danger',
        cancelButton: 'btn btn-secondary ms-2'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.deleteStaff(staff);
      }
    });
  }

  /**
   * View staff member details
   */
  onViewStaff(staff: UserResponseDto): void {
    Swal.fire({
      title: `${staff.firstName} ${staff.lastName}`,
      html: `
        <div class="text-start">
          <p><strong>Email:</strong> ${staff.email}</p>
          <p><strong>Phone:</strong> ${staff.phone}</p>
          <p><strong>Role:</strong> ${staff.role?.code || 'N/A'}</p>
          <p><strong>Status:</strong> ${staff.isDeactivated ? 'Deactivated' : 'Active'}</p>
          <p><strong>Created:</strong> ${this.formatDate(staff.createdAt)}</p>
        </div>
      `,
      icon: 'info',
      confirmButtonColor: '#556ee6',
      confirmButtonText: 'Close'
    });
  }

  /**
   * Execute deactivate staff API call
   */
  private toggleStaffActivation(staff: UserResponseDto, isDeactivated: boolean): void {
    this.userService.userControllerToggleStaffActivation({
      id: staff.id,
      body: { isDeactivated }
    }).subscribe({
      next: (response) => {
        const action = isDeactivated ? 'deactivated' : 'activated';
        Swal.fire({
          title: `${action.charAt(0).toUpperCase() + action.slice(1)}!`,
          text: `${staff.firstName} ${staff.lastName} has been ${action} successfully.`,
          icon: 'success',
          confirmButtonColor: '#34c38f'
        });
        this.loadStaff();
      },
      error: (error) => {
        console.error(`Error ${isDeactivated ? 'deactivating' : 'activating'} staff:`, error);
        Swal.fire({
          title: 'Error!',
          text: `Failed to ${isDeactivated ? 'deactivate' : 'activate'} staff member. Please try again.`,
          icon: 'error',
          confirmButtonColor: '#f46a6a'
        });
      }
    });
  }

  /**
   * Execute delete staff API call
   */
  private deleteStaff(staff: UserResponseDto): void {
    this.isLoading = true;
    
    // Show loading state
    Swal.fire({
      title: 'Deleting...',
      text: 'Please wait while we delete the staff member.',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    // Call your API to delete the staff member
    this.userService.userControllerDeleteStaff({
      id: staff.id
    }).subscribe({
      next: (response) => {
        Swal.fire({
          title: 'Deleted!',
          text: `${staff.firstName} ${staff.lastName} has been deleted permanently.`,
          icon: 'success',
          confirmButtonColor: '#34c38f'
        });
        this.loadStaff(); // Refresh the table
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error deleting staff:', error);
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete staff member. Please try again.',
          icon: 'error',
          confirmButtonColor: '#f46a6a'
        });
        this.isLoading = false;
      }
    });
  }
}


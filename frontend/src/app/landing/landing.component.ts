import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OwlOptions } from 'ngx-owl-carousel-o';
import { interval, map } from 'rxjs';
import { FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { NotificationService } from 'src/app/core/services/notification.service';
import Swal from 'sweetalert2';
import { PsychicProfilesService } from '../mavoyantebackend/services';
import { PsychicProfileResponseDto } from '../mavoyantebackend/models';

export interface PsychicFilters {
  page?: number;
  limit?: number;
  name?: string;
  status?: 'active' | 'inactive' | 'suspended';
  language?: string;
  displayName?: string;
  bio?: string;
  specialization?: number;
  orderBy?: 'createdAt:asc' | 'createdAt:desc' | 'deliveryDate:asc' | 'deliveryDate:desc' | 'pricePerKg:asc' | 'pricePerKg:desc';
}

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements OnInit {

  constructor(
    private router: Router,
    private formBuilder: FormBuilder,
    private psychicService: PsychicProfilesService,
    private notificationService: NotificationService
  ) {}

  goToLogin() {
    this.router.navigate(['/login'])
  }

  // set the current year
  year: number = new Date().getFullYear();
  currentSection: any = 'home';

  // Psychic listing properties
  psychics: any[] = [];
  isLoading = false;
  currentPage = 1;
  pageSize = 12;
  totalItems = 0;

  // Filters
  filters: PsychicFilters = {
    page: 1,
    limit: 12,
    status: 'active', // Only show active psychics on landing page
    orderBy: 'createdAt:desc'
  };

  // Filter form
  filterForm: FormGroup;

  // Status options
  statusOptions = [
    { value: 'active', label: 'En ligne' },
    { value: 'inactive', label: 'Hors ligne' },
    { value: 'suspended', label: 'En consultation' }
  ];

  carouselOption: OwlOptions = {
    items: 1,
    loop: false,
    margin: 24,
    nav: false,
    dots: false,
    responsive: {
      672: {
        items: 3
      },
      912: {
        items: 4
      },
    }
  }

  timelineCarousel: OwlOptions = {
    items: 1,
    loop: false,
    margin: 0,
    nav: true,
    navText: ["<i class='mdi mdi-chevron-left'></i>", "<i class='mdi mdi-chevron-right'></i>"],
    dots: false,
    responsive: {
      672: {
        items: 3
      },
      576: {
        items: 2
      },
      936: {
        items: 4
      },
    }
  }

  private _trialEndsAt;
  private _diff: number;
  _days: number;
  _hours: number;
  _minutes: number;
  _seconds: number;

  ngOnInit() {
    this.initializeFilterForm();
    this.loadPsychics();
    this.setupFilterSubscription();

    this._trialEndsAt = "2025-06-31";

    interval(1000).pipe(
      map((x) => {
        this._diff = Date.parse(this._trialEndsAt) - Date.parse(new Date().toString());
      })).subscribe((x) => {
        this._days = this.getDays(this._diff);
        this._hours = this.getHours(this._diff);
        this._minutes = this.getMinutes(this._diff);
        this._seconds = this.getSeconds(this._diff);
      });
  }

  private initializeFilterForm(): void {
    this.filterForm = this.formBuilder.group({
      name: [''],
      status: ['active'],
      language: [''],
      specialization: ['']
    });
  }

  private setupFilterSubscription(): void {
    this.filterForm.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe(() => {
        this.currentPage = 1;
        this.filters.page = 1;
        this.loadPsychics();
      });
  }

  loadPsychics(): void {
    this.isLoading = true;
    
    // Update filters from form
    const formValue = this.filterForm.value;
    this.filters = {
      ...this.filters,
      ...formValue,
      page: this.currentPage,
      limit: this.pageSize
    };

    // Remove empty values
    Object.keys(this.filters).forEach(key => {
      if (this.filters[key] === '' || this.filters[key] === null || this.filters[key] === undefined) {
        delete this.filters[key];
      }
    });

    this.psychicService.psychicProfileControllerGetAll(this.filters).subscribe({
      next: (response: any) => {
        this.psychics = response.data || [];
        this.totalItems = response.meta?.totalItems || 0;
        this.isLoading = false;
        console.log(response);
      },
      error: (error) => {
        console.error('Error loading psychics:', error);
        this.notificationService.error('Erreur lors du chargement des voyants');
        this.isLoading = false;
      }
    });
  }

  loadMorePsychics(): void {
    this.currentPage++;
    this.filters.page = this.currentPage;
    this.loadPsychics();
  }

  clearFilters(): void {
    this.filterForm.patchValue({
      name: '',
      status: 'active',
      language: '',
      specialization: ''
    });
    this.currentPage = 1;
    this.filters = {
      page: 1,
      limit: this.pageSize,
      status: 'active',
      orderBy: 'createdAt:desc'
    };
    this.loadPsychics();
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'active':
        return 'status-online';
      case 'inactive':
        return 'status-offline';
      case 'suspended':
        return 'status-busy';
      default:
        return 'status-offline';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'active':
        return 'En ligne';
      case 'inactive':
        return 'Hors ligne';
      case 'suspended':
        return 'En consultation';
      default:
        return 'Hors ligne';
    }
  }

  getSpecialtyIcon(specialtyName: string): string {
    const iconMap: { [key: string]: string } = {
      'Numerology': '',
      'Tarot': '',
      'Astrology': '⭐',
      'Palmistry': '✋',
      'Crystal Ball': '',
      'Runes': 'ᚱ',
      'Love': '💖',
      'Career': '💼',
      'Health': '❤️',
      'Cartes': '',
      'Amour': '',
      'Pendule': '',
      'Rune': 'ᚱ'
    };
    return iconMap[specialtyName] || '✨';
  }

  startConsultation(psychic: PsychicProfileResponseDto): void {
    Swal.fire({
      title: 'Commencer la discussion',
      text: `Voulez-vous commencer une consultation avec ${psychic.displayName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Oui, commencer',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (result.isConfirmed) {
        // TODO: Implement consultation start logic
        this.notificationService.success(`Consultation démarrée avec ${psychic.displayName}`);
      }
    });
  }

  viewProfile(psychic: PsychicProfileResponseDto): void {
    // TODO: Navigate to psychic profile detail page
    console.log('View profile for:', psychic.displayName);
  }

  getDays(t) {
    return Math.floor(t / (1000 * 60 * 60 * 24));
  }

  getHours(t) {
    return Math.floor((t / (1000 * 60 * 60)) % 24);
  }

  getMinutes(t) {
    return Math.floor((t / 1000 / 60) % 60);
  }

  getSeconds(t) {
    return Math.floor((t / 1000) % 60);
  }

  ngOnDestroy(): void {
    // this.subscription.unsubscribe();
  }

  /**
   * Window scroll method
   */
  windowScroll() {
    const navbar = document.getElementById('navbar');
    if (document.body.scrollTop >= 50 || document.documentElement.scrollTop >= 50) {
      navbar.classList.add('nav-sticky')
    } else {
      navbar.classList.remove('nav-sticky')
    }
  }

  /**
   * Toggle navbar
   */
  toggleMenu() {
    document.getElementById('topnav-menu-content').classList.toggle('show');
  }

  /**
   * Section changed method
   * @param sectionId specify the current sectionID
   */
  onSectionChange(sectionId: string) {
    this.currentSection = sectionId;
  }
}

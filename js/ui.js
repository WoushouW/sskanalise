// ============================================
// UI Management Module
// ============================================

const UIManager = {
    currentPage: 'dashboard',
    
    /**
     * Initialize UI
     */
    init() {
        this.setupNavigation();
        this.setupThemeToggle();
        this.setupSearch();
        this.setupFilters();
        this.setupDateSelector();
        this.loadThemePreference();
    },
    
    /**
     * Setup date selector
     */
    setupDateSelector() {
        const dateSelector = document.getElementById('dateSelector');
        const applyDateBtn = document.getElementById('applyDateBtn');
        const refreshBtn = document.getElementById('refreshBtn');
        
        // Set available dates range after data loads
        if (DataManager.availableDates.length > 0) {
            const minDate = DataManager.availableDates[0];
            const maxDate = DataManager.availableDates[DataManager.availableDates.length - 1];
            
            dateSelector.min = minDate;
            dateSelector.max = maxDate;
            
            // Set to current date if selected by DataManager
            if (DataManager.selectedDate) {
                dateSelector.value = DataManager.selectedDate;
            }
        }
        
        // Apply date button
        if (applyDateBtn) {
            applyDateBtn.addEventListener('click', async () => {
                const selectedDate = dateSelector.value;
                
                if (DataManager.setSelectedDate(selectedDate)) {
                    showToast(`Дані оновлено за ${selectedDate}`, 'success');
                    this.renderPageContent(this.currentPage);
                } else {
                    showToast('Дані за цю дату відсутні', 'warning');
                }
            });
        }
        
        // Refresh button - loads latest data and sets to current date
        if (refreshBtn) {
            refreshBtn.addEventListener('click', async () => {
                showLoading(true);
                try {
                    await DataManager.fetchData();
                    
                    // Update date selector to current date (as set by DataManager)
                    if (DataManager.selectedDate) {
                        dateSelector.value = DataManager.selectedDate;
                    }
                    
                    this.renderPageContent(this.currentPage);
                    showToast('Дані оновлено', 'success');
                } catch (error) {
                    showToast('Помилка оновлення', 'error');
                } finally {
                    showLoading(false);
                }
            });
        }
        
        // Mobile date selector
        const mobileDateSelector = document.getElementById('mobileDateSelector');
        const mobileApplyDateBtn = document.getElementById('mobileApplyDateBtn');
        const mobileRefreshBtn = document.getElementById('mobileRefreshBtn');
        
        if (mobileDateSelector && DataManager.availableDates.length > 0) {
            const minDate = DataManager.availableDates[0];
            const maxDate = DataManager.availableDates[DataManager.availableDates.length - 1];
            
            mobileDateSelector.min = minDate;
            mobileDateSelector.max = maxDate;
            
            if (DataManager.selectedDate) {
                mobileDateSelector.value = DataManager.selectedDate;
            }
        }
        
        if (mobileApplyDateBtn) {
            mobileApplyDateBtn.addEventListener('click', async () => {
                const selectedDate = mobileDateSelector.value;
                
                if (DataManager.setSelectedDate(selectedDate)) {
                    // Close mobile menu
                    const nav = document.querySelector('.nav');
                    const overlay = document.querySelector('.mobile-overlay');
                    if (nav) nav.classList.remove('active');
                    if (overlay) overlay.classList.remove('active');
                    
                    showToast(`Дані оновлено за ${selectedDate}`, 'success');
                    this.renderPageContent(this.currentPage);
                    
                    // Sync with desktop date selector
                    if (dateSelector) {
                        dateSelector.value = selectedDate;
                    }
                } else {
                    showToast('Дані за цю дату відсутні', 'warning');
                }
            });
        }
        
        if (mobileRefreshBtn) {
            mobileRefreshBtn.addEventListener('click', async () => {
                showLoading(true);
                try {
                    await DataManager.fetchData();
                    
                    // Update both date selectors
                    if (DataManager.selectedDate) {
                        if (dateSelector) dateSelector.value = DataManager.selectedDate;
                        if (mobileDateSelector) mobileDateSelector.value = DataManager.selectedDate;
                    }
                    
                    // Close mobile menu
                    const nav = document.querySelector('.nav');
                    const overlay = document.querySelector('.mobile-overlay');
                    if (nav) nav.classList.remove('active');
                    if (overlay) overlay.classList.remove('active');
                    
                    this.renderPageContent(this.currentPage);
                    showToast('Дані оновлено', 'success');
                } catch (error) {
                    showToast('Помилка оновлення', 'error');
                } finally {
                    showLoading(false);
                }
            });
        }
    },
    
    /**
     * Setup navigation
     */
    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.navigateToPage(page);
            });
        });
    },
    
    /**
     * Navigate to a specific page
     */
    navigateToPage(pageName) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === pageName) {
                link.classList.add('active');
            }
        });
        
        // Update pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        
        const targetPage = document.getElementById(`${pageName}Page`);
        if (targetPage) {
            targetPage.classList.add('active');
            
            // Hide date selector on Analytics page
            const dateSelector = document.querySelector('.date-selector');
            if (dateSelector) {
                dateSelector.style.display = pageName === 'analytics' ? 'none' : 'flex';
            }
            this.currentPage = pageName;
            
            // Render page content
            this.renderPageContent(pageName);
        }
    },
    
    /**
     * Render page content based on current page
     */
    renderPageContent(pageName) {
        switch (pageName) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'regions':
                this.renderRegionsPage();
                break;
            case 'analytics':
                this.renderAnalyticsPage();
                break;
            case 'stations':
                this.renderStationsPage();
                break;
        }
    },
    
    /**
     * Render Dashboard Page
     */
    renderDashboard() {
        const kpis = DataManager.getOverallKPIs();
        const regionalStats = DataManager.getRegionalStats();
        const topStations = DataManager.getTopStations(5);
        
        // Update KPIs
        document.getElementById('totalPower').textContent = kpis.totalPowerMW.toFixed(2);
        document.getElementById('todayProduction').textContent = kpis.selectedDateProduction.toFixed(0);
        document.getElementById('avgEfficiency').textContent = kpis.avgEfficiency.toFixed(1);
        document.getElementById('activeStations').textContent = `${kpis.activeStations}/${kpis.totalStations}`;
        
        // Render regions grid
        this.renderRegionsGrid(regionalStats);
        
        // Render charts
        ChartsManager.createRegionProductionChart(regionalStats);
        ChartsManager.createPowerDistributionChart(regionalStats);
        
        // Render top stations table
        this.renderTopStationsTable(topStations);
    },
    
    /**
     * Render regions grid
     */
    renderRegionsGrid(regionalStats) {
        const container = document.getElementById('regionsGrid');
        if (!container) return;
        
        container.innerHTML = '';
        
        Object.entries(regionalStats).forEach(([regionId, region]) => {
            const card = document.createElement('div');
            card.className = 'region-card';
            card.onclick = () => this.showRegionDetail(regionId);
            
            const statusClass = region.activeStations === region.stationsCount ? 'active' : 
                               region.activeStations > 0 ? 'warning' : 'error';
            
            card.innerHTML = `
                <div class="region-header">
                    <div class="region-name">
                        <div>${region.name}</div>
                        <div style="font-size: 0.75rem; color: var(--text-tertiary); font-weight: normal; margin-top: 0.25rem;">
                            ${region.location}
                        </div>
                    </div>
                    <div class="region-badge">${region.stationsCount} станцій</div>
                </div>
                
                <div class="region-stats">
                    <div class="region-stat">
                        <div class="region-stat-value">${(region.totalPower / 1000).toFixed(1)}</div>
                        <div class="region-stat-label">МВт потужність</div>
                    </div>
                    <div class="region-stat">
                        <div class="region-stat-value">${region.dailyProduction.toFixed(0)}</div>
                        <div class="region-stat-label">кВт·год за дату</div>
                    </div>
                    <div class="region-stat">
                        <div class="region-stat-value">${region.avgEfficiency.toFixed(1)}%</div>
                        <div class="region-stat-label">Ефективність</div>
                    </div>
                    <div class="region-stat">
                        <div class="region-stat-value">${region.activeStations}/${region.stationsCount}</div>
                        <div class="region-stat-label">Активні</div>
                    </div>
                </div>
            `;
            
            container.appendChild(card);
        });
    },
    
    /**
     * Render top stations table
     */
    renderTopStationsTable(stations) {
        const container = document.getElementById('topStationsTable');
        if (!container) return;
        
        let html = `
            <div class="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Назва станції</th>
                            <th>Локація</th>
                            <th>Потужність (кВт)</th>
                            <th>Виробництво за дату</th>
                            <th>Ефективність</th>
                            <th>Статус</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        stations.forEach((station, index) => {
            const statusBadge = this.getStatusBadge(station.status);
            html += `
                <tr onclick="showStationModal('${station.id}')">
                    <td>${index + 1}</td>
                    <td><strong>${station.name}</strong></td>
                    <td>${station.region ? station.region.name : '-'}</td>
                    <td>${station.totalNominalPower.toFixed(0)}</td>
                    <td>${station.totalDailyProduction.toFixed(1)} кВт·год</td>
                    <td><strong>${station.avgEfficiency.toFixed(1)}%</strong></td>
                    <td>${statusBadge}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table></div>';
        container.innerHTML = html;
    },
    
    /**
     * Render Regions Page
     */
    renderRegionsPage() {
        const container = document.getElementById('regionsDetailContent');
        if (!container) return;
        
        container.innerHTML = '';
        
        Object.keys(CONFIG.REGIONS).forEach(regionId => {
            const stations = DataManager.getStationsByRegion(regionId);
            const region = CONFIG.REGIONS[regionId];
            
            if (stations.length === 0) return;
            
            const section = document.createElement('div');
            section.className = 'section';
            section.innerHTML = `
                <div class="section-header">
                    <h2 style="color: ${region.color}">
                        <i class="fas fa-map-marker-alt"></i> ${region.name}
                        <span style="font-size: 1rem; color: var(--text-tertiary); font-weight: normal; margin-left: 1rem;">
                            ${region.location}
                        </span>
                    </h2>
                </div>
                <div class="stations-grid" id="region-${regionId}-stations"></div>
            `;
            
            container.appendChild(section);
            
            const stationsContainer = section.querySelector(`#region-${regionId}-stations`);
            this.renderStationsCards(stations, stationsContainer);
        });
    },
    
    /**
     * Render Analytics Page
     */
    renderAnalyticsPage() {
        let stations = DataManager.getStations();
        
        // Apply region filter
        const regionFilter = document.getElementById('regionFilter');
        if (regionFilter && regionFilter.value !== 'all') {
            stations = stations.filter(s => s.region && s.region.id === regionFilter.value);
        }
        
        // Get selected period (use analytics-specific dates or defaults)
        const startDate = DataManager.analyticsStartDate || DataManager.availableDates[0];
        const endDate = DataManager.analyticsEndDate || DataManager.availableDates[DataManager.availableDates.length - 1];
        
        ChartsManager.createProductionTimelineChart(stations, startDate, endDate);
        ChartsManager.createEfficiencyChart(stations, startDate, endDate);
        ChartsManager.createDeviationChart(stations, startDate, endDate);
    },
    
    /**
     * Render Stations Page
     */
    renderStationsPage() {
        const container = document.getElementById('stationsGrid');
        const stations = DataManager.getStations();
        
        // Sort alphabetically by name
        const sortedStations = [...stations].sort((a, b) => a.name.localeCompare(b.name, 'uk'));
        
        this.renderStationsCards(sortedStations, container);
    },
    
    /**
     * Render station cards in a container
     */
    renderStationsCards(stations, container) {
        if (!container) return;
        
        container.innerHTML = '';
        
        stations.forEach(station => {
            const card = document.createElement('div');
            card.className = 'station-card';
            card.onclick = () => this.showStationModal(station.id);
            
            const statusDot = this.getStatusDot(station.status);
            
            card.innerHTML = `
                <div class="station-card-header">
                    <div class="station-card-title">${station.name}</div>
                    ${statusDot}
                </div>
                
                <div class="station-card-metrics">
                    <div class="metric">
                        <div class="metric-value">${station.totalNominalPower.toFixed(1)}</div>
                        <div class="metric-label">кВт потужність</div>
                    </div>
                    <div class="metric">
                        <div class="metric-value">${station.totalDailyProduction.toFixed(0)}</div>
                        <div class="metric-label">кВт·год за дату</div>
                    </div>
                    <div class="metric">
                        <div class="metric-value">${station.totalInverters}</div>
                        <div class="metric-label">Інвертори</div>
                    </div>
                    <div class="metric">
                        <div class="metric-value">${station.avgEfficiency.toFixed(1)}%</div>
                        <div class="metric-label">Ефективність</div>
                    </div>
                </div>
                
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color); font-size: 0.875rem; color: var(--text-secondary);">
                    📍 ${station.region ? station.region.name : 'Локація невідома'}
                </div>
            `;
            
            container.appendChild(card);
        });
    },
    
    /**
     * Show station detail modal
     */
    showStationModal(stationId) {
        const station = DataManager.getStationById(stationId);
        if (!station) return;
        
        const modal = document.getElementById('stationModal');
        const modalName = document.getElementById('modalStationName');
        const modalContent = document.getElementById('modalStationContent');
        
        modalName.textContent = station.name;
        
        const statusBadge = this.getStatusBadge(station.status);
        
        // Create chains/inverters table HTML
        let chainsHTML = '';
        if (station.chains && station.chains.length > 0) {
            chainsHTML = `
                <div style="margin-bottom: 2rem;">
                    <h3 style="margin-bottom: 1rem;">
                        <i class="fas fa-th-list"></i> Ланцюги та інвертори (${station.chains.length})
                    </h3>
                    <div class="table-responsive" style="max-height: 400px; overflow-y: auto;">
                        <table style="font-size: 0.875rem;">
                            <thead style="position: sticky; top: 0; background: var(--bg-tertiary); z-index: 10;">
                                <tr>
                                    <th>Інвертор/Ланцюг</th>
                                    <th>Потужність (кВт)</th>
                                    <th>Виробництво (кВт·год)</th>
                                    <th>Ефективність (%)</th>
                                </tr>
                            </thead>
                            <tbody>
            `;
            
            station.chains.forEach((chain, index) => {
                const efficiency = chain.nominalPower > 0 ? (chain.dailyProduction / (chain.nominalPower * 8)) * 100 : 0;
                chainsHTML += `
                    <tr>
                        <td><strong>${index + 1}.</strong> ${chain.name}</td>
                        <td>${chain.nominalPower.toFixed(1)}</td>
                        <td>${chain.dailyProduction.toFixed(1)} кВт·год</td>
                        <td style="color: ${efficiency >= 15 ? 'var(--success)' : efficiency >= 10 ? 'var(--text-primary)' : 'var(--warning)'}">
                            ${efficiency.toFixed(1)}%
                        </td>
                    </tr>
                `;
            });
            
            chainsHTML += `
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }
        
        modalContent.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
                <div class="metric">
                    <div class="metric-value">${station.totalNominalPower.toFixed(0)}</div>
                    <div class="metric-label">${addTooltipToLabel('Загальна потужність (кВт)', 'nominalPower')}</div>
                </div>
                <div class="metric">
                    <div class="metric-value">${(station.totalNominalPower / 1000).toFixed(2)}</div>
                    <div class="metric-label">Потужність (МВт)</div>
                </div>
                <div class="metric">
                    <div class="metric-value">${station.totalDailyProduction.toFixed(1)}</div>
                    <div class="metric-label">Виробництво за ${DataManager.selectedDate} (кВт·год)</div>
                </div>
                <div class="metric">
                    <div class="metric-value">${station.totalInverters}</div>
                    <div class="metric-label">Кількість інверторів</div>
                </div>
            </div>
            
            ${chainsHTML}
            
            <div style="background: var(--bg-tertiary); padding: 1.5rem; border-radius: var(--radius-lg); margin-bottom: 2rem;">
                <h3 style="margin-bottom: 1rem;">Показники ефективності</h3>
                <div style="display: grid; gap: 1rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span>Середня ефективність станції</span>
                        <strong style="font-size: 1.25rem; color: ${station.avgEfficiency >= 15 ? 'var(--success)' : station.avgEfficiency >= 10 ? 'var(--text-primary)' : 'var(--warning)'}">
                            ${station.avgEfficiency.toFixed(1)}%
                        </strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span>Регіон</span>
                        <strong>${station.region ? station.region.name : '-'}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span>${addTooltipToLabel('Статус', 'status')}</span>
                        ${statusBadge}
                    </div>
                </div>
            </div>
            
            <div style="margin-bottom: 1rem;">
                <h3 style="margin-bottom: 1rem;">Додаткова інформація</h3>
                <div style="display: grid; gap: 0.5rem; color: var(--text-secondary);">
                    <div><strong>ID:</strong> ${station.id}</div>
                    <div><strong>Повна назва:</strong> ${station.fullName}</div>
                    <div><strong>Локація:</strong> ${station.region ? `${station.region.name}, ${station.region.location}` : 'Невідомо'}</div>
                    <div><strong>Кількість ланцюгів:</strong> ${station.chains.length}</div>
                    <div><strong>Останнє оновлення:</strong> ${station.lastUpdate.toLocaleString('uk-UA')}</div>
                </div>
            </div>
        `;
        
        modal.classList.add('active');
    },
    
    /**
     * Show region detail
     */
    showRegionDetail(regionId) {
        this.navigateToPage('regions');
        
        setTimeout(() => {
            const regionSection = document.querySelector(`#region-${regionId}-stations`);
            if (regionSection) {
                regionSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 300);
    },
    
    /**
     * Setup theme toggle
     */
    setupThemeToggle() {
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.addEventListener('click', () => {
            const body = document.body;
            const isDark = body.classList.contains('dark-theme');
            
            if (isDark) {
                body.classList.remove('dark-theme');
                body.classList.add('light-theme');
                themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
                localStorage.setItem('theme', 'light');
            } else {
                body.classList.remove('light-theme');
                body.classList.add('dark-theme');
                themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
                localStorage.setItem('theme', 'dark');
            }
            
            // Update charts theme
            ChartsManager.updateTheme();
        });
    },
    
    /**
     * Load theme preference
     */
    loadThemePreference() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        const body = document.body;
        const themeToggle = document.getElementById('themeToggle');
        
        body.className = savedTheme + '-theme';
        themeToggle.innerHTML = savedTheme === 'dark' ? 
            '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    },
    
    /**
     * Setup search functionality
     */
    setupSearch() {
        const searchInput = document.getElementById('searchInput');
        let searchTimeout;
        
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            
            const query = e.target.value.trim();
            
            // Debounce search
            searchTimeout = setTimeout(() => {
                if (query.length === 0) {
                    // Clear search - show all stations
                    this.navigateToPage('stations');
                } else if (query.length >= 2) {
                    const results = DataManager.searchStations(query);
                    this.displaySearchResults(results);
                    showToast(`Знайдено ${results.length} станцій`, 'info');
                }
            }, 300);
        });
        
        // Clear search on Escape key
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                searchInput.value = '';
                this.navigateToPage('stations');
            }
        });
    },
    
    /**
     * Display search results
     */
    displaySearchResults(stations) {
        this.navigateToPage('stations');
        const container = document.getElementById('stationsGrid');
        this.renderStationsCards(stations, container);
    },
    
    /**
     * Setup filters
     */
    setupFilters() {
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const startDate = DataManager.analyticsStartDate || DataManager.availableDates[0];
                const endDate = DataManager.analyticsEndDate || DataManager.availableDates[DataManager.availableDates.length - 1];
                DataManager.exportToXLSX(startDate, endDate);
            });
        }
        
        // Period selection button
        const selectPeriodBtn = document.getElementById('selectPeriodBtn');
        if (selectPeriodBtn) {
            selectPeriodBtn.addEventListener('click', () => {
                this.openPeriodModal();
            });
        }
        
        // Region filter
        const regionFilter = document.getElementById('regionFilter');
        if (regionFilter) {
            regionFilter.innerHTML = '<option value="all">Всі регіони</option>';
            Object.values(CONFIG.REGIONS).forEach(region => {
                const option = document.createElement('option');
                option.value = region.id;
                option.textContent = region.name;
                regionFilter.appendChild(option);
            });
            
            regionFilter.addEventListener('change', () => {
                this.renderAnalyticsPage();
            });
        }
    },
    
    /**
     * Get status badge HTML
     */
    getStatusBadge(status) {
        const badges = {
            excellent: '<span class="badge badge-success">Відмінно</span>',
            good: '<span class="badge badge-info">Добре</span>',
            warning: '<span class="badge badge-warning">Увага</span>',
            error: '<span class="badge badge-danger">Помилка</span>'
        };
        return badges[status] || badges.warning;
    },
    
    /**
     * Get status dot HTML
     */
    getStatusDot(status) {
        const dots = {
            excellent: '<span class="status-dot active"></span>',
            good: '<span class="status-dot active"></span>',
            warning: '<span class="status-dot warning"></span>',
            error: '<span class="status-dot error"></span>'
        };
        return dots[status] || dots.warning;
    },
    
    /**
     * Update last update time
     */
    updateLastUpdateTime() {
        // Removed - last update display removed from header
    },
    
    /**
     * Open period selection modal
     */
    openPeriodModal() {
        const modal = document.getElementById('periodModal');
        const modalStartDate = document.getElementById('modalStartDate');
        const modalEndDate = document.getElementById('modalEndDate');
        
        if (DataManager.availableDates.length > 0) {
            // Set min/max
            modalStartDate.min = DataManager.availableDates[0];
            modalStartDate.max = DataManager.availableDates[DataManager.availableDates.length - 1];
            modalEndDate.min = DataManager.availableDates[0];
            modalEndDate.max = DataManager.availableDates[DataManager.availableDates.length - 1];
            
            // Set default values if not set
            if (!modalStartDate.value) {
                modalStartDate.value = DataManager.availableDates[0];
            }
            if (!modalEndDate.value) {
                modalEndDate.value = DataManager.availableDates[DataManager.availableDates.length - 1];
            }
        }
        
        modal.classList.add('active');
    },
    
    /**
     * Close period selection modal
     */
    closePeriodModal() {
        const modal = document.getElementById('periodModal');
        modal.classList.remove('active');
    },
    
    /**
     * Apply selected period
     */
    applyPeriod() {
        const modalStartDate = document.getElementById('modalStartDate');
        const modalEndDate = document.getElementById('modalEndDate');
        const startDate = modalStartDate.value;
        const endDate = modalEndDate.value;
        
        if (!startDate || !endDate) {
            showToast('Будь ласка, виберіть обидві дати', 'error');
            return;
        }
        
        if (startDate > endDate) {
            showToast('Початкова дата не може бути пізніше кінцевої', 'error');
            return;
        }
        
        // Update period label
        const periodLabel = document.getElementById('periodLabel');
        if (periodLabel) {
            const start = new Date(startDate).toLocaleDateString('uk-UA');
            const end = new Date(endDate).toLocaleDateString('uk-UA');
            periodLabel.textContent = `${start} — ${end}`;
        }
        
        // Store in data manager
        DataManager.analyticsStartDate = startDate;
        DataManager.analyticsEndDate = endDate;
        
        // Close modal
        this.closePeriodModal();
        
        // Re-render analytics
        this.renderAnalyticsPage();
        
        showToast(`Період застосовано: ${startDate} — ${endDate}`, 'success');
    }
};

// ============================================
// Utility Functions
// ============================================

/**
 * Create tooltip HTML for metrics
 */
function createTooltip(metricKey) {
    const info = CONFIG.getMetricInfo(metricKey);
    if (!info) return '';
    
    let tooltipHTML = `
        <span class="tooltip-wrapper">
            <span class="tooltip-icon">i</span>
            <div class="tooltip-content">
                <div class="tooltip-title">${info.title}</div>
                <div class="tooltip-description">${info.description}</div>
    `;
    
    if (info.unit) {
        tooltipHTML += `<div style="font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--border-color);">
            <strong>Одиниці вимірювання:</strong> ${info.unit}
        </div>`;
    }
    
    if (info.interpretation) {
        tooltipHTML += `<div style="font-size: 0.75rem; color: var(--success); margin-top: 0.5rem; padding: 0.5rem; background: var(--bg-tertiary); border-radius: 4px;">
            <strong>💡 Інтерпретація:</strong><br>${info.interpretation}
        </div>`;
    }
    
    if (info.values) {
        tooltipHTML += `<div class="tooltip-values" style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--border-color);">`;
        for (const [key, value] of Object.entries(info.values)) {
            tooltipHTML += `<div style="margin: 4px 0;">${value}</div>`;
        }
        tooltipHTML += `</div>`;
    }
    
    if (info.source) {
        tooltipHTML += `<div class="tooltip-source" style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--border-color);">
            📊 <strong>Джерело:</strong> ${info.source}
        </div>`;
    }
    
    tooltipHTML += `
            </div>
        </span>
    `;
    
    return tooltipHTML;
}

/**
 * Add tooltip to element
 */
function addTooltipToLabel(label, metricKey) {
    return `<span style="display: inline-flex; align-items: center; gap: 4px;">${label}${createTooltip(metricKey)}</span>`;
}

/**
 * Show/hide loading overlay
 */
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.toggle('active', show);
    }
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
    const toastId = type === 'success' ? 'successToast' : 'errorToast';
    const toast = document.getElementById(toastId);
    const messageElement = document.getElementById(type === 'success' ? 'successMessage' : 'errorMessage');
    
    if (toast && messageElement) {
        messageElement.textContent = message;
        toast.classList.add('active');
        
        setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    }
}

/**
 * Close station modal
 */
function closeStationModal() {
    const modal = document.getElementById('stationModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Show station modal (global function)
 */
function showStationModal(stationId) {
    UIManager.showStationModal(stationId);
}

/**
 * Close period modal (global function)
 */
function closePeriodModal() {
    UIManager.closePeriodModal();
}

/**
 * Apply period selection (global function)
 */
function applyPeriod() {
    UIManager.applyPeriod();
}

// Close modal on outside click
document.addEventListener('click', (e) => {
    const stationModal = document.getElementById('stationModal');
    const periodModal = document.getElementById('periodModal');
    
    if (e.target === stationModal) {
        closeStationModal();
    }
    if (e.target === periodModal) {
        closePeriodModal();
    }
});

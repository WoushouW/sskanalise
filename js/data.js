// ============================================
// Data Management Module (v2.0 - Date-based columns)
// ============================================

const DataManager = {
    rawData: null,
    stations: [],
    lastUpdate: null,
    availableDates: [],
    selectedDate: null, // For Dashboard/Locations/Stations
    analyticsStartDate: null, // For Analytics page
    analyticsEndDate: null, // For Analytics page
    dateColumnMap: {}, // Map: "2025-11-24" -> column index
    
    /**
     * Fetch data from Google Sheets
     */
    async fetchData() {
        try {
            showLoading(true);
            
            const response = await fetch(CONFIG.getSheetUrl());
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.rawData = data.values;
            
            // Parse date columns from header
            this.parseDateColumns();
            
            // Set default selected date to TODAY if available, otherwise most recent
            if (this.availableDates.length > 0 && !this.selectedDate) {
                const today = new Date().toISOString().split('T')[0];
                
                // Check if today is in available dates
                if (this.availableDates.includes(today)) {
                    this.selectedDate = today;
                } else {
                    // Find the closest date that is <= today
                    let closestDate = this.availableDates[0];
                    
                    for (let i = this.availableDates.length - 1; i >= 0; i--) {
                        if (this.availableDates[i] <= today) {
                            closestDate = this.availableDates[i];
                            break;
                        }
                    }
                    
                    this.selectedDate = closestDate;
                }
            }
            
            // Parse station data
            this.parseData();
            this.lastUpdate = new Date();
            
            showLoading(false);
            showToast('Дані успішно оновлено', 'success');
            
            console.log(`✅ Loaded ${this.stations.length} stations, ${this.availableDates.length} dates available`);
            console.log(`📅 Selected date: ${this.selectedDate}`);
            
            return this.stations;
        } catch (error) {
            console.error('❌ Error fetching data:', error);
            showLoading(false);
            showToast('Помилка завантаження даних', 'error');
            throw error;
        }
    },
    
    /**
     * Parse date columns from header row
     */
    parseDateColumns() {
        if (!this.rawData || this.rawData.length < 1) {
            console.error('No header row found');
            return;
        }
        
        const headerRow = this.rawData[0];
        this.availableDates = [];
        this.dateColumnMap = {};
        
        // Skip first 3 columns (Station, Inverter, Power)
        for (let i = 3; i < headerRow.length; i++) {
            const cellValue = headerRow[i];
            
            if (cellValue && cellValue.trim()) {
                // Parse date in format "DD-MM-YYYY"
                const match = cellValue.match(/(\d{2})-(\d{2})-(\d{4})/);
                
                if (match) {
                    const day = match[1];
                    const month = match[2];
                    const year = match[3];
                    const dateStr = `${year}-${month}-${day}`; // ISO format: YYYY-MM-DD
                    
                    this.availableDates.push(dateStr);
                    this.dateColumnMap[dateStr] = i;
                }
            }
        }
        
        // Sort dates chronologically
        this.availableDates.sort();
        
        console.log(`📅 Found ${this.availableDates.length} dates:`, this.availableDates);
    },
    
    /**
     * Parse raw sheet data into structured station objects
     */
    parseData() {
        if (!this.rawData || this.rawData.length < 2) {
            console.error('Invalid data structure');
            return;
        }
        
        const stationsMap = new Map();
        
        // Skip header row and empty second row, start from row 2
        for (let i = 2; i < this.rawData.length; i++) {
            const row = this.rawData[i];
            
            // Column A: Station name
            const stationCell = row[0];
            if (!stationCell || !stationCell.trim()) {
                continue; // Skip empty rows
            }
            
            // Skip SSK Dnipro
            if (stationCell.includes('SSK Dnipro') || stationCell.includes('Dnipro')) {
                continue;
            }
            
            // Try to extract station ID and name
            // Format 1: "1_1 KvartaSolar (Новоархангельськ 1)" - old stations
            // Format 2: "Astrida Solar (Златопільська 2)" - new stations without ID
            // Format 3: "Tovtry Berezhanka" - new stations without ID or location
            
            let stationId = null;
            let stationNameFull = null;
            
            // Try format with ID first: "X_X Name..."
            const idMatch = stationCell.match(/^(\d+)_(\d+)\s*(.*)$/);
            if (idMatch) {
                stationId = `${idMatch[1]}_${idMatch[2]}`;
                stationNameFull = idMatch[3].replace(/\s*\([^)]*\)\s*$/, '').trim();
                if (!stationNameFull) {
                    stationNameFull = CONFIG.getStationName(stationId);
                }
            } else {
                // No ID in name - extract just the name
                // Remove location in parentheses if exists
                stationNameFull = stationCell.replace(/\s*\([^)]*\)\s*$/, '').trim();
                
                // Generate station ID from name (for mapping to regions)
                // Try to match with known station names in config
                let foundId = null;
                for (const [id, configName] of Object.entries(CONFIG.STATION_NAMES)) {
                    if (configName === stationNameFull || 
                        stationNameFull.includes(configName) || 
                        configName.includes(stationNameFull)) {
                        foundId = id;
                        break;
                    }
                }
                
                if (foundId) {
                    stationId = foundId;
                } else {
                    // Generate unique ID from name
                    const sanitized = stationNameFull.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                    stationId = `station_${sanitized}`;
                }
            }
            
            console.log(`✅ Parsing station ${stationId}: "${stationNameFull}"`);
            
            // Create station if doesn't exist
            if (!stationsMap.has(stationId)) {
                stationsMap.set(stationId, {
                    id: stationId,
                    fullName: stationCell,
                    name: stationNameFull,
                    chains: [],
                    region: CONFIG.getRegionByStation(stationId),
                    lastUpdate: new Date()
                });
            }
            
            const station = stationsMap.get(stationId);
            
            // Column B: Inverter/Chain name
            const inverterName = row[1] || '';
            
            // Check for duplicate inverters (skip if already exists)
            const existingChain = station.chains.find(c => c.name === inverterName);
            if (existingChain && inverterName) {
                console.warn(`⚠️ Skipping duplicate inverter "${inverterName}" for station ${stationId}`);
                continue;
            }
            
            // Column C: Nominal power (kW)
            const nominalPower = this.parseNumber(row[2]);
            
            // Get production for selected date
            const dateColumnIndex = this.dateColumnMap[this.selectedDate];
            const dailyProduction = dateColumnIndex ? this.parseNumber(row[dateColumnIndex]) : 0;
            
            // Create chain object
            const chain = {
                name: inverterName,
                fullName: stationCell,
                nominalPower: nominalPower,
                dailyProduction: dailyProduction,
                productionByDate: {} // Store all dates
            };
            
            // Store production for all available dates
            this.availableDates.forEach(date => {
                const colIndex = this.dateColumnMap[date];
                if (colIndex && row[colIndex]) {
                    chain.productionByDate[date] = this.parseNumber(row[colIndex]);
                }
            });
            
            station.chains.push(chain);
        }
        
        // Convert map to array and calculate station totals
        this.stations = [];
        for (const station of stationsMap.values()) {
            // Calculate totals
            station.totalNominalPower = station.chains.reduce((sum, c) => sum + c.nominalPower, 0);
            station.totalDailyProduction = station.chains.reduce((sum, c) => sum + c.dailyProduction, 0);
            station.totalInverters = station.chains.length; // Each chain = 1 inverter
            
            // Calculate Performance Ratio (PR) - industry standard metric
            // PR = (Actual Energy / (Nominal Power * Peak Sun Hours * Days)) * 100
            // Using 4.5 peak sun hours as average for Ukraine
            const peakSunHours = 4.5;
            const theoreticalProduction = station.totalNominalPower * peakSunHours; // kWh
            station.avgEfficiency = theoreticalProduction > 0 
                ? (station.totalDailyProduction / theoreticalProduction) * 100 
                : 0;
            
            // Determine status based on efficiency
            station.status = this.calculateStationStatus(station);
            
            this.stations.push(station);
        }
        
        // Sort stations by ID
        this.stations.sort((a, b) => a.id.localeCompare(b.id));
        
        // Recalculate statuses based on regional comparison
        this.recalculateStationStatuses();
        
        console.log(`📊 Parsed ${this.stations.length} stations:`, this.stations);
    },
    
    /**
     * Set selected date and re-parse data
     */
    setSelectedDate(dateStr) {
        if (!this.availableDates.includes(dateStr)) {
            console.error(`Date ${dateStr} not available in data`);
            return false;
        }
        
        this.selectedDate = dateStr;
        this.parseData(); // Re-parse with new selected date
        
        console.log(`📅 Date changed to: ${dateStr}`);
        return true;
    },
    
    /**
     * Get closest available date to input date
     */
    getClosestAvailableDate(targetDate) {
        if (this.availableDates.length === 0) {
            return null;
        }
        
        // Find the closest date that is <= target date
        for (let i = this.availableDates.length - 1; i >= 0; i--) {
            if (this.availableDates[i] <= targetDate) {
                return this.availableDates[i];
            }
        }
        
        // If no date is <= target, return earliest available
        return this.availableDates[0];
    },
    
    /**
     * Parse number from string
     */
    parseNumber(value) {
        if (typeof value === 'number') return value;
        if (!value) return 0;
        
        // Remove spaces and convert comma to dot
        const cleaned = String(value).replace(/\s/g, '').replace(',', '.');
        const num = parseFloat(cleaned);
        return isNaN(num) ? 0 : num;
    },
    
    /**
     * Calculate station status based on efficiency RELATIVE to region average
     */
    calculateStationStatus(station) {
        // Will be recalculated after all stations are parsed
        return 'good'; // Default
    },
    
    /**
     * Recalculate all station statuses based on regional averages
     */
    recalculateStationStatuses() {
        // Calculate regional averages
        const regionalAverages = {};
        
        Object.keys(CONFIG.REGIONS).forEach(regionId => {
            const regionStations = this.stations.filter(s => s.region && s.region.id === regionId);
            if (regionStations.length > 0) {
                const avgProduction = regionStations.reduce((sum, s) => sum + s.totalDailyProduction, 0) / regionStations.length;
                regionalAverages[regionId] = avgProduction;
            }
        });
        
        // Update station statuses and relative efficiency
        this.stations.forEach(station => {
            if (!station.region) {
                station.status = 'error';
                station.relativeEfficiency = 0;
                return;
            }
            
            const regionAvg = regionalAverages[station.region.id] || 0;
            
            if (regionAvg === 0) {
                station.relativeEfficiency = 0;
                station.status = 'error';
                return;
            }
            
            // Calculate relative efficiency (% from regional average)
            station.relativeEfficiency = (station.totalDailyProduction / regionAvg) * 100;
            
            // Determine status based on relative efficiency
            if (station.totalDailyProduction === 0) {
                station.status = 'error'; // No production = error
            } else if (station.relativeEfficiency >= 100) {
                station.status = 'excellent'; // Above average
            } else if (station.relativeEfficiency >= 80) {
                station.status = 'good'; // Close to average
            } else if (station.relativeEfficiency >= 50) {
                station.status = 'warning'; // Below average
            } else {
                station.status = 'error'; // Significantly below average
            }
        });
    },
    
    /**
     * Get all stations
     */
    getStations() {
        return this.stations;
    },
    
    /**
     * Get station by ID
     */
    getStationById(id) {
        return this.stations.find(s => s.id === id);
    },
    
    /**
     * Get stations by region
     */
    getStationsByRegion(regionId) {
        return this.stations.filter(s => s.region && s.region.id === String(regionId));
    },
    
    /**
     * Get regional statistics
     */
    getRegionalStats() {
        const stats = {};
        
        Object.keys(CONFIG.REGIONS).forEach(regionId => {
            const stations = this.getStationsByRegion(regionId);
            
            // Active stations = production > 0
            const activeStations = stations.filter(s => s.totalDailyProduction > 0);
            
            // Average efficiency only for active stations
            const avgEfficiency = activeStations.length > 0
                ? activeStations.reduce((sum, s) => sum + s.avgEfficiency, 0) / activeStations.length
                : 0;
            
            stats[regionId] = {
                ...CONFIG.REGIONS[regionId],
                stationsCount: stations.length,
                totalPower: stations.reduce((sum, s) => sum + s.totalNominalPower, 0),
                dailyProduction: stations.reduce((sum, s) => sum + s.totalDailyProduction, 0),
                avgEfficiency: avgEfficiency,
                activeStations: activeStations.length,
                totalInverters: stations.reduce((sum, s) => sum + s.totalInverters, 0)
            };
        });
        
        return stats;
    },
    
    /**
     * Get overall KPIs
     */
    getOverallKPIs() {
        const totalPower = this.stations.reduce((sum, s) => sum + s.totalNominalPower, 0);
        const dailyProduction = this.stations.reduce((sum, s) => sum + s.totalDailyProduction, 0);
        
        // Active station = has production > 0
        const activeStations = this.stations.filter(s => s.totalDailyProduction > 0).length;
        
        // Calculate average efficiency only for ACTIVE stations
        const activeStationsArray = this.stations.filter(s => s.totalDailyProduction > 0);
        const avgEfficiency = activeStationsArray.length > 0
            ? activeStationsArray.reduce((sum, s) => sum + s.avgEfficiency, 0) / activeStationsArray.length
            : 0;
        
        return {
            totalPower: totalPower,
            totalPowerMW: totalPower / 1000, // Convert to MW
            selectedDateProduction: dailyProduction,
            avgEfficiency: avgEfficiency,
            activeStations: activeStations,
            totalStations: this.stations.length,
            totalInverters: this.stations.reduce((sum, s) => sum + s.totalInverters, 0)
        };
    },
    
    /**
     * Get production time series for a station
     */
    getStationTimeSeries(stationId) {
        const station = this.getStationById(stationId);
        if (!station) return [];
        
        const timeSeries = [];
        
        this.availableDates.forEach(date => {
            const totalProduction = station.chains.reduce((sum, chain) => {
                return sum + (chain.productionByDate[date] || 0);
            }, 0);
            
            timeSeries.push({
                date: date,
                production: totalProduction
            });
        });
        
        return timeSeries;
    },
    
    /**
     * Get production time series for all stations
     */
    getAllStationsTimeSeries() {
        const timeSeries = [];
        
        this.availableDates.forEach(date => {
            const totalProduction = this.stations.reduce((sum, station) => {
                const stationProduction = station.chains.reduce((chainSum, chain) => {
                    return chainSum + (chain.productionByDate[date] || 0);
                }, 0);
                return sum + stationProduction;
            }, 0);
            
            timeSeries.push({
                date: date,
                production: totalProduction
            });
        });
        
        return timeSeries;
    },
    
    /**
     * Get top stations by daily production
     */
    getTopStations(count = 10) {
        return [...this.stations]
            .sort((a, b) => b.totalDailyProduction - a.totalDailyProduction)
            .slice(0, count);
    },
    
    /**
     * Get bottom stations by daily production
     */
    getBottomStations(count = 5) {
        return [...this.stations]
            .filter(s => s.totalDailyProduction > 0) // Exclude stations with no production
            .sort((a, b) => a.totalDailyProduction - b.totalDailyProduction)
            .slice(0, count);
    },
    
    /**
     * Search stations by name
     */
    searchStations(query) {
        if (!query || query.trim() === '') {
            return this.stations;
        }
        
        const lowerQuery = query.toLowerCase();
        return this.stations.filter(s => 
            s.name.toLowerCase().includes(lowerQuery) ||
            s.fullName.toLowerCase().includes(lowerQuery) ||
            s.id.includes(lowerQuery)
        );
    },
    
    /**
     * Get statistics for a period
     */
    getPeriodStatistics(startDate, endDate) {
        const datesInPeriod = this.availableDates.filter(d => d >= startDate && d <= endDate);
        const daysCount = datesInPeriod.length;
        
        // Calculate station statistics for the period
        const stations = this.stations.map(station => {
            let totalProduction = 0;
            const productionByDate = {};
            
            datesInPeriod.forEach(date => {
                let dayProduction = 0;
                station.chains.forEach(chain => {
                    const production = chain.productionByDate[date] || 0;
                    dayProduction += production;
                });
                productionByDate[date] = dayProduction;
                totalProduction += dayProduction;
            });
            
            const avgDailyProduction = daysCount > 0 ? totalProduction / daysCount : 0;
            const avgEfficiency = station.totalNominalPower > 0 
                ? (avgDailyProduction / (station.totalNominalPower * 4.5)) * 100 
                : 0;
            
            return {
                id: station.id,
                name: station.name,
                regionName: station.region ? station.region.name : '',
                nominalPower: station.totalNominalPower,
                totalProduction: totalProduction,
                avgDailyProduction: avgDailyProduction,
                avgEfficiency: avgEfficiency,
                invertersCount: station.totalInverters,
                productionByDate: productionByDate
            };
        });
        
        // Calculate regional statistics
        const regionalStats = {};
        
        Object.entries(CONFIG.REGIONS).forEach(([regionId, region]) => {
            const regionStations = stations.filter(s => s.regionName === region.name);
            
            if (regionStations.length === 0) return;
            
            const totalPower = regionStations.reduce((sum, s) => sum + s.nominalPower, 0);
            const totalProduction = regionStations.reduce((sum, s) => sum + s.totalProduction, 0);
            const avgDailyProduction = daysCount > 0 ? totalProduction / daysCount : 0;
            const avgEfficiency = regionStations.reduce((sum, s) => sum + s.avgEfficiency, 0) / regionStations.length;
            
            regionalStats[regionId] = {
                name: region.name,
                stationsCount: regionStations.length,
                totalPower: totalPower,
                totalProduction: totalProduction,
                avgDailyProduction: avgDailyProduction,
                avgEfficiency: avgEfficiency
            };
        });
        
        // Calculate overall statistics
        const totalPower = stations.reduce((sum, s) => sum + s.nominalPower, 0);
        const totalProduction = stations.reduce((sum, s) => sum + s.totalProduction, 0);
        const avgDailyProduction = daysCount > 0 ? totalProduction / daysCount : 0;
        const avgEfficiency = stations.reduce((sum, s) => sum + s.avgEfficiency, 0) / stations.length;
        
        // Calculate average active stations per day
        let totalActiveStationsCount = 0;
        datesInPeriod.forEach(date => {
            let activeCount = 0;
            stations.forEach(s => {
                if (s.productionByDate[date] > 0) activeCount++;
            });
            totalActiveStationsCount += activeCount;
        });
        const avgActiveStations = daysCount > 0 ? Math.round(totalActiveStationsCount / daysCount) : 0;
        
        return {
            totalPowerMW: totalPower / 1000,
            totalProduction: totalProduction,
            avgDailyProduction: avgDailyProduction,
            avgEfficiency: avgEfficiency,
            daysCount: daysCount,
            totalStations: stations.length,
            avgActiveStations: avgActiveStations,
            totalInverters: stations.reduce((sum, s) => sum + s.invertersCount, 0),
            regionalStats: regionalStats,
            stations: stations
        };
    },
    
    /**
     * Export data to XLSX (Excel format)
     */
    exportToXLSX(startDate = null, endDate = null) {
        // Prepare data for export
        const data = [];
        
        // Determine period for report
        const start = startDate || this.availableDates[0];
        const end = endDate || this.availableDates[this.availableDates.length - 1];
        const period = `${start} — ${end}`;
        
        // Add title row
        data.push([`SSK Analise - Звіт за період: ${period}`]);
        data.push([]); // Empty row
        
        // Calculate period statistics
        const periodStats = this.getPeriodStatistics(start, end);
        
        // Add summary
        data.push(['ЗАГАЛЬНА ІНФОРМАЦІЯ ЗА ПЕРІОД']);
        data.push(['Загальна потужність (МВт):', periodStats.totalPowerMW.toFixed(2)]);
        data.push([`Виробництво за період (кВт·год):`, periodStats.totalProduction.toFixed(1)]);
        data.push(['Середнє виробництво за день (кВт·год):', periodStats.avgDailyProduction.toFixed(1)]);
        data.push(['Середня ефективність (%):', periodStats.avgEfficiency.toFixed(2)]);
        data.push(['Кількість днів у періоді:', periodStats.daysCount]);
        data.push(['Активні станції (середнє):', `${periodStats.avgActiveStations}/${periodStats.totalStations}`]);
        data.push(['Загальна кількість інверторів:', periodStats.totalInverters]);
        data.push([]); // Empty row
        
        // Add regional breakdown
        data.push(['СТАТИСТИКА ПО РЕГІОНАХ ЗА ПЕРІОД']);
        data.push(['Регіон', 'Станцій', 'Потужність (МВт)', 'Виробництво за період (кВт·год)', 'Середнє за день (кВт·год)', 'Середня ефективність (%)']);
        
        Object.values(periodStats.regionalStats).forEach(region => {
            data.push([
                region.name,
                region.stationsCount,
                (region.totalPower / 1000).toFixed(2),
                region.totalProduction.toFixed(1),
                region.avgDailyProduction.toFixed(1),
                region.avgEfficiency.toFixed(2)
            ]);
        });
        
        data.push([]); // Empty row
        
        // Add detailed station data
        data.push(['ДЕТАЛЬНА ІНФОРМАЦІЯ ПО СТАНЦІЯХ ЗА ПЕРІОД']);
        data.push([
            'ID',
            'Назва станції',
            'Регіон',
            'Номінальна потужність (кВт)',
            'Виробництво за період (кВт·год)',
            'Середнє за день (кВт·год)',
            'Середня ефективність (%)',
            'Кількість інверторів'
        ]);
        
        // Sort stations alphabetically
        const sortedStations = [...periodStats.stations].sort((a, b) => a.name.localeCompare(b.name, 'uk'));
        
        sortedStations.forEach(s => {
            data.push([
                s.id,
                s.name,
                s.regionName || '-',
                s.nominalPower.toFixed(2),
                s.totalProduction.toFixed(2),
                s.avgDailyProduction.toFixed(2),
                s.avgEfficiency.toFixed(2),
                s.invertersCount
            ]);
        });
        
        data.push([]); // Empty row
        
        // Add daily breakdown for each station
        data.push(['ЩОДЕННЕ ВИРОБНИЦТВО ПО СТАНЦІЯХ']);
        
        // Header: Station ID | Station Name | Date1 | Date2 | ... | Total
        const datesInPeriod = this.availableDates.filter(d => d >= start && d <= end);
        const headerRow = ['ID', 'Назва станції', ...datesInPeriod, 'Всього за період'];
        data.push(headerRow);
        
        sortedStations.forEach(s => {
            const row = [s.id, s.name];
            let total = 0;
            
            datesInPeriod.forEach(date => {
                const production = s.productionByDate[date] || 0;
                row.push(production.toFixed(2));
                total += production;
            });
            
            row.push(total.toFixed(2));
            data.push(row);
        });
        
        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(data);
        
        // Set column widths
        const cols = [
            { wch: 12 }, // ID
            { wch: 25 }  // Station Name
        ];
        
        // Add width for each date column
        datesInPeriod.forEach(() => cols.push({ wch: 12 }));
        cols.push({ wch: 18 }); // Total column
        
        ws['!cols'] = cols;
        
        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, 'Звіт');
        
        // Generate filename
        const filename = `SSK_Analise_${start}_${end}.xlsx`;
        
        // Save file
        XLSX.writeFile(wb, filename);
        
        showToast('Звіт експортовано в Excel', 'success');
    },
    
    /**
     * Get status text in Ukrainian
     */
    getStatusText(status) {
        const statusMap = {
            'excellent': 'Відмінно',
            'good': 'Добре',
            'warning': 'Увага',
            'error': 'Помилка'
        };
        return statusMap[status] || status;
    },
    
    /**
     * Get formatted last update time
     */
    getLastUpdateFormatted() {
        if (!this.lastUpdate) return 'Немає даних';
        
        const now = new Date();
        const diff = Math.floor((now - this.lastUpdate) / 1000); // seconds
        
        if (diff < 60) return `${diff} сек тому`;
        if (diff < 3600) return `${Math.floor(diff / 60)} хв тому`;
        if (diff < 86400) return `${Math.floor(diff / 3600)} год тому`;
        
        return this.lastUpdate.toLocaleString('uk-UA');
    }
};

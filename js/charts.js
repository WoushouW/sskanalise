// ============================================
// Charts Module - Chart.js Integration
// ============================================

const ChartsManager = {
    charts: {},
    
    /**
     * Initialize all charts
     */
    init() {
        this.setupChartDefaults();
    },
    
    /**
     * Setup Chart.js default configuration
     */
    setupChartDefaults() {
        Chart.defaults.font.family = "'Inter', sans-serif";
        Chart.defaults.color = getComputedStyle(document.body).getPropertyValue('--text-secondary');
        Chart.defaults.borderColor = getComputedStyle(document.body).getPropertyValue('--border-color');
        
        // Mobile optimizations
        if (window.innerWidth <= 768) {
            Chart.defaults.font.size = 10;
            Chart.defaults.plugins.legend.labels.boxWidth = 10;
            Chart.defaults.plugins.legend.labels.padding = 8;
        }
    },
    
    /**
     * Destroy existing chart if it exists
     */
    destroyChart(chartId) {
        if (this.charts[chartId]) {
            this.charts[chartId].destroy();
            delete this.charts[chartId];
        }
    },
    
    /**
     * Create Region Production Bar Chart
     */
    createRegionProductionChart(regionalStats) {
        this.destroyChart('regionProduction');
        
        const ctx = document.getElementById('regionProductionChart');
        if (!ctx) return;
        
        const regions = Object.values(regionalStats);
        const labels = regions.map(r => r.name);
        const data = regions.map(r => r.dailyProduction);
        const colors = regions.map(r => r.color);
        
        this.charts.regionProduction = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Виробництво сьогодні (кВт·год)',
                    data: data,
                    backgroundColor: colors,
                    borderRadius: 8,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: window.innerWidth > 768,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        titleFont: {
                            size: 14,
                            weight: 'bold'
                        },
                        bodyFont: {
                            size: 13
                        },
                        callbacks: {
                            label: function(context) {
                                return `Виробництво: ${context.parsed.y.toFixed(2)} кВт·год`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: getComputedStyle(document.body).getPropertyValue('--border-color')
                        },
                        ticks: {
                            callback: function(value) {
                                return value.toFixed(0) + ' кВт·год';
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    },
    
    /**
     * Create Power Distribution Pie Chart
     */
    createPowerDistributionChart(regionalStats) {
        this.destroyChart('powerDistribution');
        
        const ctx = document.getElementById('powerDistributionChart');
        if (!ctx) return;
        
        const regions = Object.values(regionalStats);
        const labels = regions.map(r => r.name);
        const data = regions.map(r => r.totalPower);
        const colors = regions.map(r => r.color);
        
        this.charts.powerDistribution = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: window.innerWidth > 768,
                aspectRatio: window.innerWidth <= 768 ? 1.2 : 1.8,
                layout: {
                    padding: {
                        top: 10,
                        bottom: window.innerWidth <= 768 ? 10 : 20,
                        left: 10,
                        right: 10
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: {
                                size: 12
                            },
                            boxWidth: 12,
                            boxHeight: 12
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${(value/1000).toFixed(1)} МВт (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    },
    
    /**
     * Create Production Timeline Chart (Time Series)
     */
    createProductionTimelineChart(stations, startDate = null, endDate = null) {
        this.destroyChart('productionTimeline');
        
        const ctx = document.getElementById('productionTimelineChart');
        if (!ctx) return;
        
        // Get time series data for all stations combined
        let timeSeries = DataManager.getAllStationsTimeSeries();
        
        // Filter by date range if provided
        if (startDate && endDate) {
            timeSeries = timeSeries.filter(item => {
                return item.date >= startDate && item.date <= endDate;
            });
        }
        
        if (timeSeries.length === 0) {
            console.warn('No time series data available');
            return;
        }
        
        // Prepare data for chart
        const chartData = timeSeries.map(item => ({
            x: item.date,
            y: item.production
        }));
        
        this.charts.productionTimeline = new Chart(ctx, {
            type: 'line',
            data: {
                datasets: [{
                    label: 'Загальне виробництво (кВт·год)',
                    data: chartData,
                    borderColor: 'rgba(22, 163, 74, 1)',
                    backgroundColor: 'rgba(22, 163, 74, 0.1)',
                    tension: 0.3,
                    fill: true,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: 'rgba(22, 163, 74, 1)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: {
                                size: 13,
                                weight: '500'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        titleFont: {
                            size: 14,
                            weight: 'bold'
                        },
                        bodyFont: {
                            size: 13
                        },
                        callbacks: {
                            title: function(context) {
                                return context[0].label;
                            },
                            label: function(context) {
                                return `Виробництво: ${context.parsed.y.toFixed(1)} кВт·год`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'category',
                        grid: {
                            display: true,
                            color: getComputedStyle(document.body).getPropertyValue('--border-color')
                        },
                        ticks: {
                            maxRotation: 45,
                            minRotation: 45,
                            font: {
                                size: 11
                            }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: getComputedStyle(document.body).getPropertyValue('--border-color')
                        },
                        ticks: {
                            callback: function(value) {
                                return value.toFixed(0) + ' кВт·год';
                            }
                        }
                    }
                }
            }
        });
    },
    
    /**
     * Create Efficiency Bar Chart
     */
    createEfficiencyChart(stations, startDate = null, endDate = null) {
        this.destroyChart('efficiency');
        
        const ctx = document.getElementById('efficiencyChart');
        if (!ctx) return;
        
        // Calculate efficiency for period if dates provided
        const stationsWithPeriodEfficiency = stations.map(station => {
            if (startDate && endDate) {
                // Calculate average efficiency for the period
                const datesInPeriod = DataManager.availableDates.filter(d => d >= startDate && d <= endDate);
                let totalProduction = 0;
                
                datesInPeriod.forEach(date => {
                    station.chains.forEach(chain => {
                        totalProduction += chain.productionByDate[date] || 0;
                    });
                });
                
                const avgDailyProduction = datesInPeriod.length > 0 ? totalProduction / datesInPeriod.length : 0;
                const periodEfficiency = station.totalNominalPower > 0 
                    ? (avgDailyProduction / (station.totalNominalPower * 4.5)) * 100 
                    : 0;
                
                return { ...station, periodEfficiency };
            }
            return { ...station, periodEfficiency: station.avgEfficiency };
        });
        
        const topStations = [...stationsWithPeriodEfficiency]
            .sort((a, b) => b.periodEfficiency - a.periodEfficiency)
            .slice(0, 10);
        
        const labels = topStations.map(s => s.name);
        const data = topStations.map(s => s.periodEfficiency);
        const colors = topStations.map(s => {
            if (s.periodEfficiency >= 80) return '#10b981';
            if (s.periodEfficiency >= 60) return '#3b82f6';
            if (s.periodEfficiency >= 40) return '#f59e0b';
            return '#ef4444';
        });
        
        this.charts.efficiency = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Ефективність (%)',
                    data: data,
                    backgroundColor: colors,
                    borderRadius: 6
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                return `Ефективність: ${context.parsed.x.toFixed(1)}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        max: 130,
                        grid: {
                            color: getComputedStyle(document.body).getPropertyValue('--border-color')
                        },
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    },
                    y: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    },
    
    /**
     * Create Production by Station Chart
     */
    createDeviationChart(stations, startDate = null, endDate = null) {
        this.destroyChart('deviation');
        
        const ctx = document.getElementById('deviationChart');
        if (!ctx) return;
        
        // Calculate relative efficiency for period
        const stationsWithPeriodData = stations.map(station => {
            if (startDate && endDate && station.region) {
                // Calculate average efficiency for the period
                const datesInPeriod = DataManager.availableDates.filter(d => d >= startDate && d <= endDate);
                let totalProduction = 0;
                
                datesInPeriod.forEach(date => {
                    station.chains.forEach(chain => {
                        totalProduction += chain.productionByDate[date] || 0;
                    });
                });
                
                const avgDailyProduction = datesInPeriod.length > 0 ? totalProduction / datesInPeriod.length : 0;
                const stationEfficiency = station.totalNominalPower > 0 
                    ? (avgDailyProduction / (station.totalNominalPower * 4.5)) * 100 
                    : 0;
                
                // Calculate regional average for this period
                const regionalStations = stations.filter(s => s.region && s.region.id === station.region.id);
                let regionalTotalEfficiency = 0;
                let regionalCount = 0;
                
                regionalStations.forEach(rs => {
                    let rsTotalProduction = 0;
                    datesInPeriod.forEach(date => {
                        rs.chains.forEach(chain => {
                            rsTotalProduction += chain.productionByDate[date] || 0;
                        });
                    });
                    const rsAvgDaily = datesInPeriod.length > 0 ? rsTotalProduction / datesInPeriod.length : 0;
                    const rsEfficiency = rs.totalNominalPower > 0 
                        ? (rsAvgDaily / (rs.totalNominalPower * 4.5)) * 100 
                        : 0;
                    if (rsEfficiency > 0) {
                        regionalTotalEfficiency += rsEfficiency;
                        regionalCount++;
                    }
                });
                
                const regionalAvg = regionalCount > 0 ? regionalTotalEfficiency / regionalCount : 0;
                const relativeEfficiency = regionalAvg > 0 ? (stationEfficiency / regionalAvg) * 100 : 0;
                
                return { ...station, periodRelativeEfficiency: relativeEfficiency };
            }
            return { ...station, periodRelativeEfficiency: station.relativeEfficiency || 0 };
        });
        
        // Sort stations by relative efficiency (compared to regional average)
        const activeStations = stationsWithPeriodData.filter(s => s.periodRelativeEfficiency > 0);
        const topStations = [...activeStations]
            .sort((a, b) => b.periodRelativeEfficiency - a.periodRelativeEfficiency)
            .slice(0, 10);
        
        const labels = topStations.map(s => s.name);
        const data = topStations.map(s => s.periodRelativeEfficiency);
        
        // Color based on performance: >100% green, 80-100% blue, <80% yellow
        const colors = data.map(value => {
            if (value >= 100) return '#10b981'; // Green - above average
            if (value >= 80) return '#3b82f6';  // Blue - near average
            return '#f59e0b';                    // Yellow - below average
        });
        
        this.charts.deviation = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Відносна ефективність (%)',
                    data: data,
                    backgroundColor: colors,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: window.innerWidth > 768,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                const value = context.parsed.y;
                                const deviation = value - 100;
                                return [
                                    `Відносна ефективність: ${value.toFixed(1)}%`,
                                    `Відхилення від середнього: ${deviation > 0 ? '+' : ''}${deviation.toFixed(1)}%`
                                ];
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: getComputedStyle(document.body).getPropertyValue('--border-color')
                        },
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            maxRotation: 45,
                            minRotation: 45
                        }
                    }
                }
            }
        });
    },
    
    /**
     * Create Station Detail Chart
     */
    createStationDetailChart(station) {
        const canvasId = 'stationDetailChart';
        this.destroyChart(canvasId);
        
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;
        
        const data = {
            labels: ['Виробництво', 'Ефективність', 'Втрати'],
            datasets: [{
                label: 'Показники',
                data: [
                    station.dailyProduction,
                    station.percentage2,
                    Math.abs(station.losses)
                ],
                backgroundColor: [
                    '#3b82f6',
                    '#10b981',
                    '#ef4444'
                ],
                borderWidth: 0
            }]
        };
        
        this.charts[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: window.innerWidth > 768,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    },
    
    /**
     * Update chart theme (for dark/light mode)
     */
    updateTheme() {
        const textColor = getComputedStyle(document.body).getPropertyValue('--text-secondary');
        const borderColor = getComputedStyle(document.body).getPropertyValue('--border-color');
        
        Object.values(this.charts).forEach(chart => {
            chart.options.scales.x.grid.color = borderColor;
            chart.options.scales.y.grid.color = borderColor;
            chart.options.scales.x.ticks.color = textColor;
            chart.options.scales.y.ticks.color = textColor;
            chart.update();
        });
    }
};

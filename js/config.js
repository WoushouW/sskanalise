// ============================================
// Configuration
// ============================================

const CONFIG = {
    // Google Sheets Configuration
    SHEET_ID: '14HFTjqAmVLdDkcfQIFmzGEBBRNFMemYvPyBrxJ5gSus',
    SHEET_NAME: 'Output',
    API_KEY: 'AIzaSyAFcN656m4F2ZQIAw2urUIfrnHH7uBVQkw', // Working Google Sheets API key
    
    // Demo mode (when API key is not available)
    USE_DEMO_DATA: false, // Set to false when using real API
    
    // Data refresh interval (in milliseconds)
    REFRESH_INTERVAL: 300000, // 5 minutes
    
    // Selected date for data viewing
    SELECTED_DATE: null, // null = latest data, or Date object for specific date
    
    // Regional Groups Configuration (Real locations)
    REGIONS: {
        1: {
            name: 'Новоархангельськ',
            location: 'Кіровоградська область',
            color: '#166534',
            stations: ['1_1', '1_2', '1_3', '1_4']
        },
        2: {
            name: 'Добровеличківка',
            location: 'Кіровоградська область',
            color: '#15803d',
            stations: ['2_1', '2_2', '2_3']
        },
        3: {
            name: 'Підлісне',
            location: 'Кіровоградська область',
            color: '#16a34a',
            stations: ['3_1', '3_2']
        },
        4: {
            name: 'Новомиргород',
            location: 'Кіровоградська область',
            color: '#22c55e',
            stations: ['4_1', '4_2', '4_3']
        },
        5: {
            name: 'Долинська',
            location: 'Кіровоградська область',
            color: '#4ade80',
            stations: ['5_1', '5_2']
        },
        6: {
            name: 'Олександрія',
            location: 'Кіровоградська область',
            color: '#86efac',
            stations: ['6_1', '6_2']
        },
        7: {
            name: 'Бережанка',
            location: 'Кіровоградська область',
            color: '#bbf7d0',
            stations: ['7_1']
        },
        8: {
            name: 'Златопільськ',
            location: 'Кіровоградська область',
            color: '#dcfce7',
            stations: ['8_1']
        }
    },
    
    // Station name mappings
    STATION_NAMES: {
        '1_1': 'KvartaSolar',
        '1_2': 'AgadaPower',
        '1_3': 'Lirasolar',
        '1_4': 'Oktantapivi',
        '2_1': 'VelichkivskaSolar',
        '2_2': 'RevutskaSolar',
        '2_3': 'CentralnaSolar',
        '3_1': 'ENERGOINVEST GROUP',
        '3_2': 'TK SAN ENERGO',
        '4_1': 'SekundaSolar',
        '4_2': 'TihaPV',
        '4_3': 'Kvinta Solar',
        '5_1': 'Altair PV',
        '5_2': 'Pegas Solar',
        '6_1': 'OrionPivi',
        '6_2': 'AntaresSolar',
        '7_1': 'Tovtry Berezhanka',
        '8_1': 'Astrida Solar'
    },
    
    // Thresholds for status indicators
    THRESHOLDS: {
        efficiency: {
            excellent: 100,
            good: 90,
            warning: 80
        },
        production: {
            excellent: 100,
            good: 85,
            warning: 70
        }
    },
    
    // Metrics descriptions for tooltips
    METRICS_INFO: {
        nominalPower: {
            title: 'Номінальна потужність',
            description: 'Максимальна встановлена потужність станції згідно проектної документації',
            unit: 'кВт',
            source: 'Колонка B - Nom Power'
        },
        totalProduction: {
            title: 'Загальне виробництво',
            description: 'Сумарна енергія, вироблена станцією з початку експлуатації',
            unit: 'кВт·год',
            source: 'Колонка C - Total Production'
        },
        dailyProduction: {
            title: 'Виробництво сьогодні',
            description: 'Енергія, вироблена за поточну добу',
            unit: 'кВт·год',
            source: 'Колонка L - Daily kWh'
        },
        percentage1: {
            title: 'Показник 1',
            description: 'Відсоток виконання місячного плану виробництва',
            unit: '%',
            source: 'Колонка D'
        },
        percentage2: {
            title: 'Ефективність',
            description: 'Фактична ефективність станції відносно теоретичної. Значення >100% означає перевиконання плану',
            unit: '%',
            source: 'Колонка E - Efficiency'
        },
        percentage3: {
            title: 'Показник 3',
            description: 'Додатковий показник продуктивності системи',
            unit: '%',
            source: 'Колонка F'
        },
        invertersCount: {
            title: 'Кількість інверторів',
            description: 'Загальна кількість працюючих інверторів на станції',
            unit: 'шт',
            source: 'Колонка G - Inverters'
        },
        dailyEfficiency: {
            title: 'Денна ефективність',
            description: 'Ефективність виробництва за поточну добу',
            unit: '%',
            source: 'Колонка M'
        },
        losses: {
            title: 'Втрати',
            description: 'Втрати енергії через технічні та експлуатаційні фактори (деградація панелей, температура, забруднення тощо)',
            unit: '%',
            source: 'Колонка N - Losses'
        },
        relativeEfficiency: {
            title: 'Відносна ефективність',
            description: 'Порівняння ефективності станції з середнім значенням по регіону. 100% = середнє значення',
            unit: '%',
            source: 'Розраховується автоматично',
            interpretation: '≥100% - вище середнього, 80-100% - близько до середнього, <80% - нижче середнього'
        },
        deviation: {
            title: 'Відхилення від норми',
            description: 'Відхилення фактичного виробництва від очікуваного. Негативне значення означає недовиконання, позитивне - перевиконання',
            unit: '%',
            source: 'Колонка O - Deviation',
            interpretation: 'від -10% до +10% - норма, більше - потребує уваги'
        },
        status: {
            title: 'Статус станції',
            description: 'Розраховується автоматично на основі ефективності та відхилення',
            values: {
                excellent: '🟢 Відмінно - ефективність ≥100% від середнього по регіону',
                good: '🔵 Добре - ефективність ≥80% від середнього',
                warning: '🟡 Увага - ефективність ≥50% від середнього',
                error: '🔴 Помилка - ефективність <80% або критичне відхилення'
            }
        }
    }
};

// Build Google Sheets API URL
CONFIG.getSheetUrl = () => {
    return `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SHEET_ID}/values/${CONFIG.SHEET_NAME}?key=${CONFIG.API_KEY}`;
};

// Get region by station code
CONFIG.getRegionByStation = (stationCode) => {
    for (const [regionId, region] of Object.entries(CONFIG.REGIONS)) {
        if (region.stations.includes(stationCode)) {
            return { id: regionId, ...region };
        }
    }
    return null;
};

// Get full station name
CONFIG.getStationName = (stationCode) => {
    return CONFIG.STATION_NAMES[stationCode] || stationCode;
};

// Get metric information for tooltips
CONFIG.getMetricInfo = (metricKey) => {
    return CONFIG.METRICS_INFO[metricKey] || null;
};

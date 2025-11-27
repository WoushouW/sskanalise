// ============================================
// Main Application Entry Point
// ============================================

/**
 * Application initialization
 */
async function initApp() {
    console.log('🚀 SSK Analise - Initializing...');
    
    try {
        // Initialize modules
        ChartsManager.init();
        UIManager.init();
        
        // Show demo banner if using demo data
        if (CONFIG.USE_DEMO_DATA || !CONFIG.API_KEY) {
            const demoBanner = document.getElementById('demoBanner');
            if (demoBanner) demoBanner.style.display = 'block';
        }
        
        // Fetch initial data
        await DataManager.fetchData();
        
        // Render initial page
        UIManager.renderDashboard();
        
        // Update last update time
        UIManager.updateLastUpdateTime();
        
        // Setup auto-refresh
        setupAutoRefresh();
        
        // Setup refresh button
        setupRefreshButton();
        
        console.log('✅ Application initialized successfully');
    } catch (error) {
        console.error('❌ Error initializing application:', error);
        showToast('Помилка ініціалізації додатку', 'error');
    }
}

/**
 * Setup auto-refresh functionality
 */
function setupAutoRefresh() {
    setInterval(async () => {
        try {
            await DataManager.fetchData();
            UIManager.renderPageContent(UIManager.currentPage);
            UIManager.updateLastUpdateTime();
            console.log('🔄 Data refreshed automatically');
        } catch (error) {
            console.error('Error during auto-refresh:', error);
        }
    }, CONFIG.REFRESH_INTERVAL);
}

/**
 * Setup manual refresh button
 */
function setupRefreshButton() {
    const refreshBtn = document.getElementById('refreshBtn');
    
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            // Add spinning animation
            refreshBtn.classList.add('spinning');
            
            try {
                await DataManager.fetchData();
                UIManager.renderPageContent(UIManager.currentPage);
                UIManager.updateLastUpdateTime();
                showToast('Дані успішно оновлено', 'success');
            } catch (error) {
                console.error('Error refreshing data:', error);
                showToast('Помилка оновлення даних', 'error');
            } finally {
                // Remove spinning animation
                setTimeout(() => {
                    refreshBtn.classList.remove('spinning');
                }, 1000);
            }
        });
    }
}

/**
 * Handle keyboard shortcuts
 */
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + R - Refresh data
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        document.getElementById('refreshBtn')?.click();
    }
    
    // Ctrl/Cmd + K - Focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
    }
    
    // Escape - Close modal
    if (e.key === 'Escape') {
        closeStationModal();
    }
});

/**
 * Handle window resize for responsive charts
 */
let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        Object.values(ChartsManager.charts).forEach(chart => {
            if (chart) chart.resize();
        });
    }, 250);
});

/**
 * Service worker registration (for PWA support - optional)
 */
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // Uncomment to enable PWA
        // navigator.serviceWorker.register('/sw.js')
        //     .then(registration => console.log('SW registered:', registration))
        //     .catch(error => console.log('SW registration failed:', error));
    });
}

/**
 * Handle online/offline status
 */
window.addEventListener('online', () => {
    showToast('З\'єднання відновлено', 'success');
    DataManager.fetchData();
});

window.addEventListener('offline', () => {
    showToast('Немає з\'єднання з інтернетом', 'error');
});

/**
 * Performance monitoring (optional)
 */
if (window.performance && window.performance.timing) {
    window.addEventListener('load', () => {
        setTimeout(() => {
            const perfData = window.performance.timing;
            const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
            console.log(`📊 Page load time: ${pageLoadTime}ms`);
        }, 0);
    });
}

/**
 * Error handling for uncaught errors
 */
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
    showToast('Виникла непередбачена помилка', 'error');
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
});

// ============================================
// Initialize app when DOM is ready
// ============================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// ============================================
// Export for debugging (development only)
// ============================================

if (typeof window !== 'undefined') {
    window.SSKAnalise = {
        DataManager,
        ChartsManager,
        UIManager,
        CONFIG,
        version: '2.4.0'
    };
    
    console.log('%c🌞 SSK Analise v2.7.0', 'font-size: 20px; font-weight: bold; color: #16a34a;');
    console.log('%cДля доступу до API використовуйте: window.SSKAnalise', 'color: #16a34a;');
}

/**
 * Setup mobile menu
 */
function setupMobileMenu() {
    const toggle = document.getElementById('mobileMenuToggle');
    const nav = document.querySelector('.nav');
    
    if (!toggle || !nav) return;
    
    // Create mobile overlay
    const overlay = document.createElement('div');
    overlay.className = 'mobile-overlay';
    document.body.appendChild(overlay);
    
    // Toggle menu
    const toggleMenu = () => {
        nav.classList.toggle('active');
        overlay.classList.toggle('active');
        document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
    };
    
    toggle.addEventListener('click', toggleMenu);
    overlay.addEventListener('click', toggleMenu);
    
    // Close menu when nav link is clicked
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                toggleMenu();
            }
        });
    });
}

// Initialize mobile menu when DOM is ready
document.addEventListener('DOMContentLoaded', setupMobileMenu);

// Configuração do Portal
const CONFIG = {
    updateIntervals: [
        { minutes: 1, label: '1 minuto' },
        { minutes: 5, label: '5 minutos' },
        { minutes: 10, label: '10 minutos' },
        { minutes: 30, label: '30 minutos' }
    ],
    currentIntervalIndex: 1,
    autoUpdate: true
};

// Estado da aplicação
const APP_STATE = {
    news: [],
    filteredNews: [],
    activeFilter: 'all',
    updateTimer: null,
    nextUpdateTime: null,
    isUpdating: false,
    lastUpdate: null
};

// Elementos DOM
const DOM = {
    // Data e Hora
    currentDate: document.getElementById('current-date'),
    currentTime: document.getElementById('current-time'),
    
    // Status
    statusIndicator: document.querySelector('.status-dot'),
    statusText: document.querySelector('.status-text'),
    
    // Controles
    btnUpdateNow: document.getElementById('btn-update-now'),
    btnToggleAuto: document.getElementById('btn-toggle-auto'),
    btnChangeInterval: document.getElementById('btn-change-interval'),
    
    // Filtros
    filterButtons: document.querySelectorAll('.filter-btn'),
    
    // Notícias
    newsGrid: document.getElementById('news-grid'),
    newsCount: document.getElementById('news-count'),
    
    // Estatísticas
    statNews: document.getElementById('stat-news'),
    statLastUpdate: document.getElementById('stat-last-update'),
    statNextUpdate: document.getElementById('stat-next-update'),
    
    // Notificação
    notification: document.getElementById('notification'),
    notificationTitle: document.getElementById('notification-title'),
    notificationMessage: document.getElementById('notification-message'),
    notificationClose: document.getElementById('notification-close')
};

// Funções de Utilidade
const Utils = {
    formatDate: (date) => {
        const options = { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long', 
            year: 'numeric' 
        };
        return date.toLocaleDateString('pt-BR', options);
    },
    
    formatTime: (date) => {
        return date.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        });
    },
    
    formatShortTime: (date) => {
        return date.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit'
        });
    },
    
    showNotification: (title, message, type = 'info', duration = 5000) => {
        DOM.notificationTitle.textContent = title;
        DOM.notificationMessage.textContent = message;
        
        // Remover classes anteriores
        DOM.notification.classList.remove('success', 'error');
        if (type !== 'info') {
            DOM.notification.classList.add(type);
        }
        
        // Mostrar notificação
        DOM.notification.classList.add('show');
        
        // Auto-fechar
        if (duration > 0) {
            setTimeout(() => {
                DOM.notification.classList.remove('show');
            }, duration);
        }
    }
};

// Sistema de Data e Hora
class DateTimeSystem {
    static update() {
        const now = new Date();
        
        // Atualizar data
        DOM.currentDate.textContent = Utils.formatDate(now);
        
        // Atualizar hora
        DOM.currentTime.textContent = Utils.formatTime(now);
        
        // Atualizar contador de próxima atualização
        if (APP_STATE.nextUpdateTime) {
            const diff = APP_STATE.nextUpdateTime - now;
            if (diff > 0) {
                const minutes = Math.floor(diff / 60000);
                const seconds = Math.floor((diff % 60000) / 1000);
                DOM.statNextUpdate.textContent = 
                    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        }
        
        // Chamar novamente em 1 segundo
        setTimeout(() => DateTimeSystem.update(), 1000);
    }
}

// Sistema de Atualização
class UpdateSystem {
    static start() {
        if (APP_STATE.updateTimer) {
            clearInterval(APP_STATE.updateTimer);
        }
        
        const interval = CONFIG.updateIntervals[CONFIG.currentIntervalIndex];
        const intervalMs = interval.minutes * 60 * 1000;
        
        APP_STATE.nextUpdateTime = new Date(Date.now() + intervalMs);
        
        // Atualizar contador a cada segundo
        APP_STATE.updateTimer = setInterval(() => {
            const now = new Date();
            if (now >= APP_STATE.nextUpdateTime) {
                NewsSystem.fetch();
                APP_STATE.nextUpdateTime = new Date(now.getTime() + intervalMs);
            }
        }, 1000);
        
        // Atualizar UI
        DOM.statusIndicator.classList.remove('inactive');
        DOM.statusText.textContent = 'ATIVO';
        DOM.btnToggleAuto.innerHTML = '<i class="fas fa-power-off"></i><span>Desativar Auto</span>';
        
        // Primeira atualização
        setTimeout(() => NewsSystem.fetch(), 1000);
        
        Utils.showNotification('Sistema Ativado', 'Atualização automática iniciada.', 'success');
    }
    
    static stop() {
        if (APP_STATE.updateTimer) {
            clearInterval(APP_STATE.updateTimer);
            APP_STATE.updateTimer = null;
        }
        
        // Atualizar UI
        DOM.statusIndicator.classList.add('inactive');
        DOM.statusText.textContent = 'INATIVO';
        DOM.btnToggleAuto.innerHTML = '<i class="fas fa-power-off"></i><span>Ativar Auto</span>';
        DOM.statNextUpdate.textContent = '--:--';
        
        Utils.showNotification('Sistema Pausado', 'Atualização automática desativada.', 'error');
    }
    
    static toggle() {
        CONFIG.autoUpdate = !CONFIG.autoUpdate;
        
        if (CONFIG.autoUpdate) {
            UpdateSystem.start();
        } else {
            UpdateSystem.stop();
        }
    }
    
    static changeInterval() {
        CONFIG.currentIntervalIndex = 
            (CONFIG.currentIntervalIndex + 1) % CONFIG.updateIntervals.length;
        
        const newInterval = CONFIG.updateIntervals[CONFIG.currentIntervalIndex];
        DOM.btnChangeInterval.innerHTML = 
            `<i class="fas fa-clock"></i><span>${newInterval.label}</span>`;
        
        if (CONFIG.autoUpdate) {
            UpdateSystem.start();
        }
        
        Utils.showNotification('Intervalo Alterado', 
            `Atualizando a cada ${newInterval.label.toLowerCase()}.`, 'success');
    }
}

// Sistema de Notícias
class NewsSystem {
    static async fetch() {
        if (APP_STATE.isUpdating) return;
        
        APP_STATE.isUpdating = true;
        DOM.btnUpdateNow.disabled = true;
        DOM.btnUpdateNow.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Atualizando...</span>';
        
        Utils.showNotification('Atualizando', 'Buscando novas notícias...', 'info');
        
        try {
            // Dados de exemplo
            APP_STATE.news = NewsSystem.generateSampleNews();
            APP_STATE.lastUpdate = new Date();
            
            // Atualizar estatísticas
            DOM.statNews.textContent = APP_STATE.news.length;
            DOM.statLastUpdate.textContent = Utils.formatShortTime(APP_STATE.lastUpdate);
            
            // Renderizar notícias
            NewsSystem.render();
            
            Utils.showNotification('Atualização Concluída', 
                `${APP_STATE.news.length} notícias carregadas.`, 'success');
            
        } catch (error) {
            console.error('Erro ao buscar notícias:', error);
            Utils.showNotification('Erro na Atualização', 
                'Não foi possível buscar notícias.', 'error');
        } finally {
            APP_STATE.isUpdating = false;
            DOM.btnUpdateNow.disabled = false;
            DOM.btnUpdateNow.innerHTML = '<i class="fas fa-redo"></i><span>Atualizar Agora</span>';
        }
    }
    
    static generateSampleNews() {
        const portals = [
            { id: 'icl', name: 'ICL Notícias', color: '#2196f3' },
            { id: 'farol', name: 'Farol Brasil', color: '#4caf50' },
            { id: 'brasil247', name: 'Brasil 247', color: '#9c27b0' },
            { id: 'metropolis', name: 'Metrópolis', color: '#ff9800' }
        ];
        
        const topics = [
            'Análise política revela novas tendências',
            'Economia mostra sinais de recuperação',
            'Cultura urbana ganha espaço nacional',
            'Tecnologia transforma relações sociais',
            'Saúde pública em debate no Congresso',
            'Educação recebe novos investimentos',
            'Meio Ambiente em pauta internacional',
            'Esportes unem comunidades',
            'Relações internacionais se intensificam'
        ];
        
        const summaries = [
            'Especialistas analisam os últimos desenvolvimentos no cenário político nacional.',
            'Dados econômicos recentes indicam uma tendência positiva em vários setores.',
            'Manifestações culturais das periferias conquistam reconhecimento nacional.',
            'Novas tecnologias estão redefinindo como nos relacionamos socialmente.',
            'Propostas para melhorar o sistema de saúde são discutidas por especialistas.',
            'Recursos adicionais serão destinados à educação básica e superior.',
            'Conferência internacional discute medidas para preservação ambiental.',
            'Projetos esportivos sociais mostram resultados positivos em diversas comunidades.',
            'Diplomacia brasileira fortalece laços com países estratégicos.'
        ];
        
        const news = [];
        const now = new Date();
        
        portals.forEach(portal => {
            for (let i = 0; i < 3; i++) {
                const hoursAgo = Math.floor(Math.random() * 24);
                const date = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
                
                news.push({
                    id: `${portal.id}-${Date.now()}-${i}`,
                    portal: portal.id,
                    portalName: portal.name,
                    portalColor: portal.color,
                    title: topics[Math.floor(Math.random() * topics.length)],
                    summary: summaries[Math.floor(Math.random() * summaries.length)],
                    date: hoursAgo < 1 ? 'Agora há pouco' : 
                          hoursAgo < 24 ? `Hoje, ${Utils.formatShortTime(date)}` :
                          `${Math.floor(hoursAgo / 24)} dias atrás`,
                    timestamp: date.getTime(),
                    link: `https://${portal.id}.com.br/noticia-${i}`,
                    isHighlight: Math.random() < 0.15 && i === 0
                });
            }
        });
        
        // Ordenar por data (mais recentes primeiro)
        return news.sort((a, b) => b.timestamp - a.timestamp);
    }
    
    static filter(portal = 'all') {
        APP_STATE.activeFilter = portal;
        
        if (portal === 'all') {
            APP_STATE.filteredNews = [...APP_STATE.news];
        } else {
            APP_STATE.filteredNews = APP_STATE.news.filter(news => news.portal === portal);
        }
        
        DOM.newsCount.textContent = `${APP_STATE.filteredNews.length} notícias`;
        return APP_STATE.filteredNews;
    }
    
    static render() {
        const newsToRender = NewsSystem.filter(APP_STATE.activeFilter);
        
        if (newsToRender.length === 0) {
            DOM.newsGrid.innerHTML = `
                <div class="loading-state">
                    <div class="spinner"></div>
                    <p>Nenhuma notícia encontrada para este filtro.</p>
                </div>
            `;
            return;
        }
        
        let newsHTML = '';
        
        newsToRender.forEach(news => {
            const highlightClass = news.isHighlight ? 'highlight' : '';
            const portalClass = news.portal;
            
            newsHTML += `
                <article class="news-card ${highlightClass}" data-portal="${news.portal}">
                    <div class="news-image">
                        <div class="portal-badge" style="background-color: ${news.portalColor}">
                            ${news.portalName}
                        </div>
                        <div class="news-image-content">
                            <i class="fas fa-newspaper"></i>
                        </div>
                    </div>
                    <div class="news-content">
                        <div class="news-meta">
                            <i class="far fa-clock"></i>
                            <span>${news.date}</span>
                        </div>
                        <h3 class="news-title">${news.title}</h3>
                        <p class="news-summary">${news.summary}</p>
                        <a href="${news.link}" target="_blank" rel="noopener noreferrer" class="news-link">
                            <span>Ler matéria completa</span>
                            <i class="fas fa-arrow-right"></i>
                        </a>
                    </div>
                </article>
            `;
        });
        
        DOM.newsGrid.innerHTML = newsHTML;
    }
}

// Inicialização da Aplicação
class App {
    static init() {
        // Inicializar data e hora
        DateTimeSystem.update();
        
        // Configurar eventos
        this.setupEvents();
        
        // Iniciar sistema de atualização
        if (CONFIG.autoUpdate) {
            UpdateSystem.start();
        }
        
        // Carregar notícias iniciais
        NewsSystem.fetch();
        
        console.log('Gueto Portal inicializado com sucesso!');
    }
    
    static setupEvents() {
        // Botões de controle
        DOM.btnUpdateNow.addEventListener('click', () => NewsSystem.fetch());
        DOM.btnToggleAuto.addEventListener('click', () => UpdateSystem.toggle());
        DOM.btnChangeInterval.addEventListener('click', () => UpdateSystem.changeInterval());
        
        // Filtros
        DOM.filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Remover classe active de todos
                DOM.filterButtons.forEach(btn => btn.classList.remove('active'));
                
                // Adicionar classe active ao clicado
                button.classList.add('active');
                
                // Filtrar notícias
                const portal = button.dataset.portal;
                NewsSystem.filter(portal);
                NewsSystem.render();
            });
        });
        
        // Notificação
        DOM.notificationClose.addEventListener('click', () => {
            DOM.notification.classList.remove('show');
        });
        
        // Prevenir múltiplas atualizações simultâneas
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && CONFIG.autoUpdate) {
                UpdateSystem.start();
            }
        });
    }
}

// Inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => App.init());
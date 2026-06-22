// ===== 粒子背景 =====
function createParticles() {
    const container = document.getElementById('particles-bg');
    const count = 60;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particle.style.animationDelay = Math.random() * 10 + 's';
        const size = (Math.random() * 3 + 1) + 'px';
        particle.style.width = size;
        particle.style.height = size;
        particle.style.background = Math.random() > 0.5 ? 'var(--accent)' : 'var(--accent2)';
        fragment.appendChild(particle);
    }
    container.appendChild(fragment);
}
createParticles();

// ===== 导航栏滚动效果（节流优化） =====
const navbar = document.querySelector('.navbar');
const navLinks = document.querySelectorAll('.nav-links a');
const allSections = document.querySelectorAll('section[id]');

// 预缓存 section 的 offsetTop，避免滚动时反复查询
const sectionTops = [];
function cacheSectionTops() {
    sectionTops.length = 0;
    allSections.forEach(section => {
        sectionTops.push({
            id: section.getAttribute('id'),
            top: section.offsetTop - 100
        });
    });
}
cacheSectionTops();

// 使用 requestAnimationFrame 节流滚动事件
let ticking = false;
let lastScrollY = 0;

window.addEventListener('scroll', () => {
    lastScrollY = window.scrollY;
    if (!ticking) {
        requestAnimationFrame(() => {
            handleScroll(lastScrollY);
            ticking = false;
        });
        ticking = true;
    }
});

// 监听窗口大小变化，重新缓存位置
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(cacheSectionTops, 200);
});

function handleScroll(scrollY) {
    if (scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }

    // 更新导航激活状态（使用预缓存的 offsetTop）
    let current = '';
    for (let i = sectionTops.length - 1; i >= 0; i--) {
        if (scrollY >= sectionTops[i].top) {
            current = sectionTops[i].id;
            break;
        }
    }

    navLinks.forEach(link => {
        if (link.getAttribute('href') === '#' + current) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// ===== 数字滚动动画 =====
function animateNumbers() {
    const statNumbers = document.querySelectorAll('.stat-number');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.getAttribute('data-target'));
                const duration = 2000;
                const startTime = performance.now();

                function update(currentTime) {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                    const current = Math.floor(eased * target);

                    el.textContent = target >= 1000 ? current.toLocaleString() : current;

                    if (progress < 1) {
                        requestAnimationFrame(update);
                    } else {
                        el.textContent = target >= 1000 ? target.toLocaleString() : target;
                    }
                }

                requestAnimationFrame(update);
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.5 });

    statNumbers.forEach(el => observer.observe(el));
}
animateNumbers();

// ===== 超级电容计算器 =====
const capacitanceInput = document.getElementById('capacitance');
const voltageInput = document.getElementById('voltage');
const esrInput = document.getElementById('esr');
const capValueSpan = document.getElementById('capValue');
const voltValueSpan = document.getElementById('voltValue');
const esrValueSpan = document.getElementById('esrValue');

function updateCalculator() {
    const C = parseFloat(capacitanceInput.value);
    const V = parseFloat(voltageInput.value);
    const ESR = parseFloat(esrInput.value) / 1000; // 转换为欧姆

    capValueSpan.textContent = C;
    voltValueSpan.textContent = V;
    esrValueSpan.textContent = parseFloat(esrInput.value);

    const energy = 0.5 * C * V * V;
    const powerMax = (V * V) / (4 * ESR);
    const timeConst = ESR * C * 1000;

    document.getElementById('energyResult').textContent = energy >= 1000
        ? (energy / 1000).toFixed(2) + ' kJ'
        : energy.toFixed(3) + ' J';

    document.getElementById('powerResult').textContent = powerMax >= 1000
        ? (powerMax / 1000).toFixed(2) + ' kW'
        : powerMax.toFixed(2) + ' W';

    document.getElementById('timeConstResult').textContent = timeConst.toFixed(2) + ' ms';
    document.getElementById('chargeTimeResult').textContent = timeConst.toFixed(2) + ' ms';

    updateChartData(C, V, ESR);
}

// 使用 debounce 优化滑动条输入
let calcDebounce;
[capacitanceInput, voltageInput, esrInput].forEach(input => {
    input.addEventListener('input', () => {
        clearTimeout(calcDebounce);
        calcDebounce = setTimeout(updateCalculator, 16); // ~60fps
    });
});

// ===== Chart.js 能量图表（优化：避免频繁 destroy） =====
let energyChart = null;
let chartInitialized = false;

function updateChartData(C, V, ESR) {
    const tau = ESR * C;
    const totalTime = tau * 5;
    const steps = 100;

    const timePoints = [];
    const voltagePoints = [];

    for (let i = 0; i <= steps; i++) {
        const t = (totalTime / steps) * i;
        timePoints.push(t * 1000);
        voltagePoints.push(V * (1 - Math.exp(-t / tau)));
    }

    if (!energyChart) {
        const ctx = document.getElementById('energyChart').getContext('2d');
        energyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: timePoints,
                datasets: [{
                    label: '充电电压 (V)',
                    data: voltagePoints,
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 5,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 }, // 禁用动画，提升更新速度
                plugins: {
                    legend: {
                        labels: {
                            color: '#8888aa',
                            font: { size: 13 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(ctx) {
                                return '电压: ' + ctx.parsed.y.toFixed(2) + ' V';
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: '时间 (ms)', color: '#8888aa' },
                        ticks: { color: '#6666aa' },
                        grid: { color: 'rgba(255,255,255,0.03)' }
                    },
                    y: {
                        title: { display: true, text: '电压 (V)', color: '#8888aa' },
                        ticks: { color: '#6666aa' },
                        grid: { color: 'rgba(255,255,255,0.03)' },
                        beginAtZero: true
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    } else {
        // 直接更新数据，不 destroy
        energyChart.data.labels = timePoints;
        energyChart.data.datasets[0].data = voltagePoints;
        energyChart.update('none'); // 'none' 跳过动画，更快
    }
}

// 初始计算
updateCalculator();

// ===== 雷达图（延迟初始化） =====
let radarCreated = false;
function createRadarChart() {
    if (radarCreated) return;
    radarCreated = true;

    const canvas = document.getElementById('radarChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['能量密度', '功率密度', '循环寿命', '充电速度', '安全性', '温度范围'],
            datasets: [{
                label: '超级电容',
                data: [35, 95, 98, 98, 100, 90],
                borderColor: '#00d4ff',
                backgroundColor: 'rgba(0, 212, 255, 0.15)',
                borderWidth: 2,
                pointBackgroundColor: '#00d4ff',
                pointBorderColor: '#fff',
                pointHoverRadius: 6,
            }, {
                label: '锂电池',
                data: [85, 40, 30, 20, 55, 50],
                borderColor: '#ff2d95',
                backgroundColor: 'rgba(255, 45, 149, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#ff2d95',
                pointBorderColor: '#fff',
                pointHoverRadius: 6,
            }, {
                label: '电解电容',
                data: [5, 100, 100, 100, 80, 85],
                borderColor: '#7b2fff',
                backgroundColor: 'rgba(123, 47, 255, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#7b2fff',
                pointBorderColor: '#fff',
                pointHoverRadius: 6,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            animation: { duration: 500 },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#8888aa',
                        font: { size: 12 },
                        padding: 20,
                        usePointStyle: true,
                    }
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    ticks: { display: false, stepSize: 20 },
                    grid: { color: 'rgba(255,255,255,0.08)' },
                    angleLines: { color: 'rgba(255,255,255,0.08)' },
                    pointLabels: { color: '#8888aa', font: { size: 12 } }
                }
            }
        }
    });
}

// 延迟初始化雷达图
const radarObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            // 延迟 200ms 避免和其他动画竞争
            setTimeout(createRadarChart, 200);
            radarObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.3 });

const radarEl = document.getElementById('radarChart');
if (radarEl) {
    radarObserver.observe(radarEl);
}

// ===== 平滑滚动 =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// ===== 应用卡片滚动动画（合并观察器） =====
const animateOnScroll = (selector, delayPerItem) => {
    const cards = document.querySelectorAll(selector);
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }, index * delayPerItem);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });

    cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'all 0.6s ease-out';
        observer.observe(card);
    });
};

animateOnScroll('.app-card', 100);
animateOnScroll('.principle-card', 150);

console.log('⚡ 超级电容互动网站已就绪！');

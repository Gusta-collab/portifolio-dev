/* Inicialização da página. As classes de animação são definidas em shark-effects.js. */
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    const syncThemeButton = () => {
      const light = root.dataset.theme === 'light';
      const action = light ? 'Ativar tema escuro' : 'Ativar tema claro';
      themeToggle.setAttribute('aria-pressed', String(light));
      themeToggle.setAttribute('aria-label', action);
      themeToggle.title = action;
      const label = themeToggle.querySelector('.theme-toggle-label');
      if (label) label.textContent = light ? 'Tema escuro' : 'Tema claro';
    };
    syncThemeButton();
    themeToggle.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem('portfolio-theme', root.dataset.theme);
      } catch (_) {
        // A troca de tema também funciona quando o armazenamento está bloqueado.
      }
      syncThemeButton();
    });
  }

  const contributionsGrid = document.getElementById('contributions-grid');
  const contributionsStatus = document.getElementById('contributions-status');
  const contributionsTotal = document.getElementById('contributions-total');
  const contributionsFallback = document.getElementById('contributions-fallback');
  const contributionsTooltip = document.getElementById('contributions-tooltip');
  if (contributionsGrid && contributionsStatus && contributionsFallback && contributionsTooltip) {
    const svgNamespace = 'http://www.w3.org/2000/svg';
    const contributionUrl = 'https://github-contributions-api.jogruber.de/v4/Gusta-collab?y=last';
    const requestTimeoutMs = 8000;
    const dayLabels = [
      { row: 0, label: 'Dom' },
      { row: 2, label: 'Ter' },
      { row: 4, label: 'Qui' },
    ];
    const hideContributionTooltip = () => { contributionsTooltip.hidden = true; };
    window.addEventListener('scroll', hideContributionTooltip, true);
    window.addEventListener('blur', hideContributionTooltip);
    const showContributionTooltip = (cell, event) => {
      const count = Number(cell.dataset.count);
      const date = new Date(`${cell.dataset.date}T00:00:00Z`);
      const countLabel = `${count.toLocaleString('pt-BR')} ${count === 1 ? 'contribuição' : 'contribuições'}`;
      const dateLabel = date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
      contributionsTooltip.textContent = `${countLabel} em ${dateLabel}`;
      contributionsTooltip.hidden = false;
      const tooltipRect = contributionsTooltip.getBoundingClientRect();
      const halfWidth = tooltipRect.width / 2;
      const left = Math.max(halfWidth + 8, Math.min(event.clientX, window.innerWidth - halfWidth - 8));
      const top = Math.max(tooltipRect.height + 16, event.clientY - 8);
      contributionsTooltip.style.left = `${left}px`;
      contributionsTooltip.style.top = `${top}px`;
    };

    let gridLoaded = false;
    let fallbackLoaded = false;
    const fallbackTimeout = window.setTimeout(() => {
      if (gridLoaded || fallbackLoaded) return;
      contributionsFallback.hidden = true;
      contributionsStatus.classList.remove('sr-only');
      contributionsStatus.textContent = 'O gráfico não carregou. Consulte as contribuições diretamente no GitHub.';
    }, 12000);

    const showFallback = () => {
      fallbackLoaded = true;
      window.clearTimeout(fallbackTimeout);
      if (gridLoaded) return;
      contributionsStatus.textContent = 'Gráfico de contribuições carregado.';
      contributionsStatus.classList.add('sr-only');
    };

    const handleFallbackError = () => {
      if (gridLoaded) return;
      window.clearTimeout(fallbackTimeout);
      contributionsFallback.hidden = true;
      contributionsStatus.classList.remove('sr-only');
      contributionsStatus.textContent = 'O gráfico não carregou. Consulte as contribuições diretamente no GitHub.';
    };

    contributionsFallback.addEventListener('load', showFallback, { once: true });
    contributionsFallback.addEventListener('error', handleFallbackError, { once: true });
    if (contributionsFallback.complete) {
      if (contributionsFallback.naturalWidth > 0) showFallback();
      else handleFallbackError();
    }

    const loadContributions = async () => {
      const controller = new AbortController();
      const requestTimeout = window.setTimeout(() => controller.abort(), requestTimeoutMs);
      try {
        const response = await fetch(contributionUrl, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`GitHub contributions API returned ${response.status}`);
        const payload = await response.json();
        if (!Array.isArray(payload.contributions) || payload.contributions.length === 0) {
          throw new Error('GitHub contributions API returned no contribution days');
        }

        const days = payload.contributions.map(day => {
          const date = new Date(`${day.date}T00:00:00Z`);
          if (!Number.isFinite(date.getTime()) || !Number.isFinite(day.count) || !Number.isInteger(day.level) || day.level < 0 || day.level > 4) {
            throw new Error('GitHub contributions API returned invalid day data');
          }
          return { date, count: day.count, level: day.level };
        });
        const firstDate = days[0].date;
        const sundayOffset = firstDate.getUTCDay();
        const gridStart = new Date(firstDate);
        gridStart.setUTCDate(gridStart.getUTCDate() - sundayOffset);
        const dayWidth = 13;
        const cellSize = 10;
        const leftOffset = 28;
        const topOffset = 20;
        const weekCount = Math.floor((days[days.length - 1].date - gridStart) / (7 * 24 * 60 * 60 * 1000)) + 1;
        const width = leftOffset + weekCount * dayWidth + 4;
        const height = topOffset + 7 * dayWidth + 4;
        contributionsGrid.setAttribute('viewBox', `0 0 ${width} ${height}`);
        contributionsGrid.setAttribute('width', String(width));
        contributionsGrid.setAttribute('height', String(height));

        dayLabels.forEach(({ row, label }) => {
          const text = document.createElementNS(svgNamespace, 'text');
          text.setAttribute('x', '0');
          text.setAttribute('y', String(topOffset + row * dayWidth + cellSize - 1));
          text.textContent = label;
          contributionsGrid.append(text);
        });

        let lastMonthLabelX = -Infinity;
        days.forEach(({ date, count, level }) => {
          const dayOffset = Math.floor((date - gridStart) / (24 * 60 * 60 * 1000));
          const week = Math.floor(dayOffset / 7);
          const row = date.getUTCDay();
          const x = leftOffset + week * dayWidth;
          const y = topOffset + row * dayWidth;

          if (date.getUTCDate() === 1 && x - lastMonthLabelX >= 24) {
            const month = document.createElementNS(svgNamespace, 'text');
            month.setAttribute('x', String(x));
            month.setAttribute('y', '11');
            month.textContent = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' }).format(date).replace('.', '');
            contributionsGrid.append(month);
            lastMonthLabelX = x;
          }

          const cell = document.createElementNS(svgNamespace, 'rect');
          cell.setAttribute('class', 'contribution-day');
          cell.setAttribute('data-level', String(level));
          cell.setAttribute('x', String(x));
          cell.setAttribute('y', String(y));
          cell.setAttribute('width', String(cellSize));
          cell.setAttribute('height', String(cellSize));
          cell.setAttribute('rx', '3');
          cell.setAttribute('ry', '3');
          cell.dataset.count = String(count);
          cell.dataset.date = date.toISOString().slice(0, 10);
          const accessibleLabel = `${count} ${count === 1 ? 'contribuição' : 'contribuições'} em ${date.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}`;
          cell.setAttribute('aria-label', accessibleLabel);
          cell.addEventListener('pointerenter', event => showContributionTooltip(cell, event));
          cell.addEventListener('pointermove', event => showContributionTooltip(cell, event));
          cell.addEventListener('pointerleave', hideContributionTooltip);
          contributionsGrid.append(cell);
        });

        if (contributionsTotal && Number.isFinite(payload.total?.lastYear)) {
          contributionsTotal.textContent = `${payload.total.lastYear.toLocaleString('pt-BR')} contribuições no último ano`;
          contributionsTotal.hidden = false;
        }
        gridLoaded = true;
        window.clearTimeout(fallbackTimeout);
        contributionsFallback.hidden = true;
        contributionsGrid.removeAttribute('hidden');
        contributionsStatus.textContent = 'Gráfico de contribuições carregado.';
        contributionsStatus.classList.add('sr-only');
      } catch (error) {
        console.error('Não foi possível carregar as contribuições do GitHub.', error);
      } finally {
        window.clearTimeout(requestTimeout);
      }
    };

    loadContributions();
  }

  document.querySelectorAll('.project-card').forEach(card => {
    const button = card.querySelector('.project-toggle');
    const details = button && document.getElementById(button.getAttribute('aria-controls'));
    if (!button || !details) return;

    let hovering = false;
    let focused = false;
    let pinned = false;
    let dismissed = false;
    let expandedOnPress = null;

    const render = () => {
      const expanded = !dismissed && (hovering || focused || pinned);
      card.classList.toggle('is-expanded', expanded);
      button.setAttribute('aria-expanded', String(expanded));
      details.inert = !expanded;
      details.setAttribute('aria-hidden', String(!expanded));
    };

    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hovering = true;
      dismissed = false;
      render();
    });
    card.addEventListener('pointerleave', () => {
      hovering = false;
      if (!focused) dismissed = false;
      render();
    });
    card.addEventListener('focusin', () => {
      focused = true;
      dismissed = false;
      render();
    });
    card.addEventListener('focusout', event => {
      if (card.contains(event.relatedTarget)) return;
      focused = false;
      dismissed = false;
      render();
    });
    button.addEventListener('pointerdown', () => {
      expandedOnPress = button.getAttribute('aria-expanded') === 'true';
    });
    button.addEventListener('pointercancel', () => { expandedOnPress = null; });
    button.addEventListener('click', event => {
      const wasExpanded = event.detail > 0 && expandedOnPress !== null
        ? expandedOnPress
        : button.getAttribute('aria-expanded') === 'true';
      pinned = !wasExpanded;
      dismissed = wasExpanded;
      expandedOnPress = null;
      render();
    });
    card.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      pinned = false;
      dismissed = true;
      render();
    });
    render();
  });

  const canvas = document.getElementById('shark-school');
  if (canvas && window.PortfolioEffects) new window.PortfolioEffects.SharkSchool(canvas);

  const whatsapp = document.getElementById('whatsapp-btn');
  if (whatsapp) {
    whatsapp.href = 'https://wa.me/' + '55' + '14' + '99189' + '5694';
    whatsapp.target = '_blank';
    whatsapp.rel = 'noopener noreferrer';
  }

});

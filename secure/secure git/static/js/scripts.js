const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function toggleLoadingOverlay(show) {
  const overlay = $('#loading-overlay');
  if (!overlay) return;
  overlay.hidden = !show;
}

function hydrateSummary() {
  const username = $('#github-username');
  const repo = $('#github-repo');
  const email = $('#user-email');

  if (!username || !repo || !email) return;

  const summaryUsername = $('#summary-username');
  const summaryRepo = $('#summary-repo');
  const summaryEmail = $('#summary-email');

  const formatValue = (value) => (value ? value.trim() : '--');

  const update = () => {
    if (summaryUsername) summaryUsername.textContent = formatValue(username.value);
    if (summaryRepo) summaryRepo.textContent = formatValue(repo.value);
    if (summaryEmail) summaryEmail.textContent = formatValue(email.value);
  };

  ['input', 'change'].forEach((evt) => {
    username.addEventListener(evt, update);
    repo.addEventListener(evt, update);
    email.addEventListener(evt, update);
  });

  update();
}

function handleFormLoading(button) {
  if (!button) return () => {};
  const defaultText = button.textContent;
  const loadingText = button.dataset.loadingText || 'Working...';
  return (isLoading) => {
    if (isLoading) {
      button.dataset.originalText = defaultText;
      button.disabled = true;
      button.textContent = loadingText;
      toggleLoadingOverlay(true);
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || defaultText;
      toggleLoadingOverlay(false);
    }
  };
}

function initLoginForm() {
  const form = $('#login-form');
  if (!form) return;

  hydrateSummary();
  const submitBtn = form.querySelector('button[type="submit"]');
  const setLoading = handleFormLoading(submitBtn);

  form.addEventListener('submit', (event) => {
    if (!form.checkValidity()) {
      return;
    }
    setLoading(true);
  });
}

function initOtpForm() {
  const form = $('#mfa-form');
  const otpInput = $('#otp-code');
  const countdown = $('#otp-countdown');
  const countdownText = $('#otp-countdown-text');
  const otpGroup = otpInput ? otpInput.closest('.otp-input-group') : null;

  if (otpInput) {
    otpInput.focus();
    otpInput.addEventListener('input', () => {
      otpInput.value = otpInput.value.replace(/\D/g, '').slice(0, 6);
    });
  }

  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const setLoading = handleFormLoading(submitBtn);
    form.addEventListener('submit', (event) => {
      if (otpInput && otpInput.value.length < 6) {
        event.preventDefault();
        otpInput.setAttribute('aria-invalid', 'true');
        if (otpGroup) {
          otpGroup.classList.add('otp-input-group--error');
        }
        otpInput.focus();
        toggleLoadingOverlay(false);
        return;
      }
      if (otpInput) {
        otpInput.removeAttribute('aria-invalid');
      }
      if (otpGroup) {
        otpGroup.classList.remove('otp-input-group--error');
      }
      setLoading(true);
    });
  }

  if (countdown && countdownText) {
    const expirySeconds = Number(countdown.dataset.expirySeconds) || 300;
    const start = Date.now();

    const tick = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const remaining = Math.max(expirySeconds - elapsed, 0);
      const minutes = String(Math.floor(remaining / 60)).padStart(2, '0');
      const seconds = String(remaining % 60).padStart(2, '0');
      countdownText.textContent = `${minutes}:${seconds} minutes remaining`;

      if (remaining === 0) {
        countdown.classList.add('status-banner--expired');
        countdownText.textContent = 'Code expired. Request a new one to continue.';
        return;
      }
      window.setTimeout(tick, 1000);
    };

    tick();
  }
}

function initDashboard() {
  const copyBtn = $('#copy-repo-link');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const text = copyBtn.dataset.copyText || '';
      if (!text) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const input = document.createElement('textarea');
          input.value = text;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          document.body.removeChild(input);
        }
        const original = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        copyBtn.disabled = true;
        setTimeout(() => {
          copyBtn.textContent = original;
          copyBtn.disabled = false;
        }, 1800);
      } catch (err) {
        copyBtn.textContent = 'Try again';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1800);
      }
    });
  }

  const filterInput = $('#file-filter');
  const fileList = $('#file-list');
  if (filterInput && fileList) {
    const items = $$('#file-list .file-list__item');
    const emptyText = fileList.dataset.emptyText || 'No matching files.';
    let emptyState = null;

    const ensureEmptyState = () => {
      if (!emptyState) {
        emptyState = document.createElement('li');
        emptyState.className = 'file-list__item file-list__item--empty';
        emptyState.innerHTML = `<span class="file-list__icon" aria-hidden="true">?</span><span class="file-list__name">${emptyText}</span>`;
      }
      return emptyState;
    };

    const filter = () => {
      const query = filterInput.value.trim().toLowerCase();
      let visibleCount = 0;

      items.forEach((item) => {
        const filename = item.dataset.filename || '';
        const matches = !query || filename.includes(query);
        item.style.display = matches ? 'grid' : 'none';
        if (matches) visibleCount += 1;
      });

      if (visibleCount === 0) {
        fileList.appendChild(ensureEmptyState());
      } else if (emptyState && emptyState.parentNode === fileList) {
        fileList.removeChild(emptyState);
      }
    };

    filterInput.addEventListener('input', filter);
  }
}

function bootstrap() {
  initLoginForm();
  initOtpForm();
  initDashboard();
  toggleLoadingOverlay(false);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

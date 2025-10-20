// Mobile nav toggle
const nav = document.querySelector('[data-nav]');
const toggle = document.querySelector('[data-nav-toggle]');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}

// Close mobile nav on link click (nice UX)
nav?.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    if (nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      toggle?.setAttribute('aria-expanded', 'false');
    }
  });
});

// Add header shadow on scroll
const header = document.querySelector('[data-header]');
let lastY = 0;
const onScroll = () => {
  const y = window.scrollY || document.documentElement.scrollTop;
  header?.classList.toggle('is-scrolled', y > 4);
  lastY = y;
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });







// Observe sections and highlight active nav link
const sections = ['top','how','features','screens','download']
  .map(id => document.getElementById(id))
  .filter(Boolean);

const navLinks = new Map(
  Array.from(document.querySelectorAll('.nav-link')).map(a => [a.getAttribute('href')?.slice(1), a])
);

const obs = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    const id = entry.target.id;
    const link = navLinks.get(id);
    if (!link) return;
    if (entry.isIntersecting) {
      document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
      link.classList.add('active');
    }
  });
}, { rootMargin: '-40% 0px -55% 0px', threshold: 0.01 });

sections.forEach(sec => obs.observe(sec));












/* ================== Early Access: Subscribe ================== */
(() => {
  // const API_BASE = 'https://YOUR-RENDER-SERVICE.onrender.com'; // ← CHANGE THIS
  const API_BASE = 'https://caltrac.onrender.com';

  const ENDPOINT = `${API_BASE}/api/subscribe`;

  const form = document.getElementById('early-access-form');
  if (!form) return;

  const emailInput  = form.querySelector('input[type="email"]');
  const honey       = form.querySelector('input.hp');
  const msgSuccess  = form.querySelector('.form-msg.success');
  const msgError    = form.querySelector('.form-msg.error');
  const button      = form.querySelector('button[type="submit"]');

  const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  // Helper: show messages
  const showSuccess = (text) => {
    if (msgSuccess) { msgSuccess.textContent = text; msgSuccess.hidden = false; }
    if (msgError)   msgError.hidden = true;
  };
  const showError = (text) => {
    if (msgError)   { msgError.textContent = text; msgError.hidden = false; }
    if (msgSuccess) msgSuccess.hidden = true;
  };

  // Prevent duplicate submits
  let busy = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;

    // Basic validation + honeypot
    const raw = (emailInput.value || '').trim().toLowerCase();
    if (honey.value) return; // bot trap

    if (!isValidEmail(raw)) {
      emailInput.setAttribute('aria-invalid', 'true');
      emailInput.focus();
      return showError('Please enter a valid email.');
    }

    // UI: submitting…
    busy = true;
    emailInput.setAttribute('aria-invalid', 'false');
    button.disabled = true;
    const originalText = button.textContent;
    button.textContent = 'Joining…';

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: raw }),
      });

      // Handle non-JSON edge cases safely
      let data = {};
      try { data = await res.json(); } catch (_) {}

      if (res.ok && data.ok) {
        if (data.status === 'subscribed') {
          showSuccess("You're on the list! 🎉");
        } else {
          showSuccess("You're already subscribed — welcome back!");
        }
        emailInput.value = '';
      } else if (data.error === 'invalid_email') {
        showError('Please enter a valid email.');
        emailInput.focus();
      } else {
        showError('Something went wrong. Please try again.');
      }
    } catch (err) {
      showError('Network error. Please try again.');
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = originalText;
    }
  });
})();






// Footer year
const y = document.getElementById('year');
if (y) y.textContent = new Date().getFullYear();

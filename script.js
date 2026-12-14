const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzs_wEDkXYybaA4rqrAIJqa8lbnArEuWpO_oXtiDi5Zva-DjABElYHGW019EMGyDguvLw/exec';
const header = document.querySelector('.header');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const parallaxItems = document.querySelectorAll('.parallax');
function onScroll() {
  header.classList.toggle('is-scrolled', window.scrollY > 40);
  if (reduceMotion) return;
  parallaxItems.forEach((el) => {
    el.style.translate = `0 ${window.scrollY * Number(el.dataset.speed)}px`;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const dropdownItem = document.querySelector('.nav__item--dropdown');
const dropdownToggle = dropdownItem.querySelector('.nav__toggle');
const dropdownLinks = [...dropdownItem.querySelectorAll('.dropdown__link')];
let closeTimer;

function setDropdown(open) {
  clearTimeout(closeTimer);
  dropdownItem.classList.toggle('is-open', open);
  dropdownToggle.setAttribute('aria-expanded', String(open));
}

dropdownToggle.addEventListener('click', (event) => {
  const isMouseClickOnHoverDevice = event.detail > 0 && matchMedia('(hover: hover)').matches;
  setDropdown(isMouseClickOnHoverDevice || !dropdownItem.classList.contains('is-open'));
});
dropdownItem.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) setDropdown(true); });
dropdownItem.addEventListener('mouseleave', () => { closeTimer = setTimeout(() => setDropdown(false), 200); });
dropdownItem.addEventListener('keydown', (event) => {
  const index = dropdownLinks.indexOf(document.activeElement);
  if (event.key === 'Escape') { setDropdown(false); dropdownToggle.focus(); }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    setDropdown(true);
    dropdownLinks[(index + 1) % dropdownLinks.length].focus();
  }
  if (event.key === 'ArrowUp' && index > -1) {
    event.preventDefault();
    dropdownLinks[(index - 1 + dropdownLinks.length) % dropdownLinks.length].focus();
  }
});
document.addEventListener('click', (event) => { if (!dropdownItem.contains(event.target)) setDropdown(false); });
dropdownLinks.forEach((link) => link.addEventListener('click', () => setDropdown(false)));

const burger = document.querySelector('.burger');
const mobileMenu = document.getElementById('mobile-menu');

function setMobileMenu(open) {
  mobileMenu.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  burger.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
  document.body.style.overflow = open ? 'hidden' : '';
}

burger.addEventListener('click', () => setMobileMenu(mobileMenu.hidden));
mobileMenu.addEventListener('click', (event) => { if (event.target.closest('a, button')) setMobileMenu(false); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !mobileMenu.hidden) setMobileMenu(false); });
matchMedia('(min-width: 961px)').addEventListener('change', (event) => { if (event.matches) setMobileMenu(false); });

const modals = { owner: document.getElementById('modal-owner'), sitter: document.getElementById('modal-sitter') };

function resetModal(modal) {
  const form = modal.querySelector('form');
  form.reset();
  if (modal === modals.owner) ownerDateTo.min = today;
  form.querySelector('.modal__step').hidden = false;
  form.querySelector('.modal__done').hidden = true;
  form.querySelector('.modal__error').hidden = true;
}

document.querySelectorAll('[data-open]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const modal = modals[trigger.dataset.open];
    resetModal(modal);
    if (trigger.dataset.service) modal.querySelector('[name="service"]').value = trigger.dataset.service;
    modal.showModal();
    modal.addEventListener('close', () => {
      if (trigger.closest('.dropdown')) dropdownToggle.focus();
      if (trigger.closest('.mobile-menu')) burger.focus();
    }, { once: true });
  });
});

Object.values(modals).forEach((modal) => {
  modal.addEventListener('click', (event) => {
    if (event.target === modal || event.target.closest('[data-close]')) modal.close();
  });
  modal.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const error = form.querySelector('.modal__error');
    const data = new FormData(form);
    const payload = { form: form.dataset.form, ...Object.fromEntries(data) };
    if (data.has('pets')) payload.pets = data.getAll('pets').join(', ');

    submit.disabled = true;
    error.hidden = true;
    try {
      const response = await fetch(SHEET_URL, { method: 'POST', body: JSON.stringify(payload) });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error);
      form.querySelector('.modal__step').hidden = true;
      form.querySelector('.modal__done').hidden = false;
      form.querySelector('.modal__done button').focus();
    } catch (err) {
      console.error('Заявка не отправилась', err);
      error.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });
});

const ownerDateFrom = modals.owner.querySelector('[name="from"]');
const ownerDateTo = modals.owner.querySelector('[name="to"]');
const now = new Date();
const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
ownerDateFrom.min = today;
ownerDateTo.min = today;
ownerDateFrom.addEventListener('change', () => { ownerDateTo.min = ownerDateFrom.value || today; });

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 5) * 70}ms`;
  revealObserver.observe(el);
});

const navLinks = [...document.querySelectorAll('.nav__link[href^="#"]')];
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => link.classList.toggle('is-active', link.hash === `#${entry.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });

['how', 'safety', 'reviews', 'services'].forEach((id) => sectionObserver.observe(document.getElementById(id)));

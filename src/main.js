import './styles.css';
import { el, toast } from './ui.js';
import { t } from './i18n.js';
import { initAuth, state, logout } from './store.js';
import {
  loginPage, registerPage, dashboardPage, servantsPage, youthPage, groupsPage,
  meetingsPage, attendancePage, followupsPage, tasksPage,
  resourcesPage, aiPage, settingsPage, changePasswordPage,
} from './pages.js';

const routes = [
  { path: '/dashboard',       label: t.nav_dashboard,       icon: '📊', page: dashboardPage,      roles: ['super_admin','ministry_admin','servant'] },
  { path: '/servants',        label: t.nav_servants,        icon: '👥', page: servantsPage,       roles: ['super_admin','ministry_admin'] },
  { path: '/youth',           label: t.nav_youth,           icon: '🧑‍🎓', page: youthPage,          roles: ['super_admin','ministry_admin','servant'] },
  { path: '/groups',          label: t.nav_groups,          icon: '📁', page: groupsPage,         roles: ['super_admin','ministry_admin'] },
  { path: '/meetings',        label: t.nav_meetings,        icon: '📅', page: meetingsPage,       roles: ['super_admin','ministry_admin','servant'] },
  { path: '/attendance',      label: t.nav_attendance,      icon: '✅', page: attendancePage,     roles: ['super_admin','ministry_admin','servant'] },
  { path: '/followups',       label: t.nav_followups,       icon: '🔔', page: followupsPage,      roles: ['super_admin','ministry_admin','servant'] },
  { path: '/tasks',           label: t.nav_tasks,           icon: '📝', page: tasksPage,          roles: ['super_admin','ministry_admin','servant'] },
  { path: '/resources',       label: t.nav_resources,       icon: '📚', page: resourcesPage,      roles: ['super_admin','ministry_admin','servant'] },
  { path: '/ai',              label: t.nav_ai,              icon: '🤖', page: aiPage,             roles: ['super_admin','ministry_admin','servant'] },
  { path: '/settings',        label: t.nav_settings,        icon: '⚙️', page: settingsPage,       roles: ['super_admin','ministry_admin','servant'] },
  { path: '/change-password', label: t.nav_change_password, icon: '🔑', page: changePasswordPage, roles: ['super_admin','ministry_admin','servant'] },
];

const app = document.getElementById('app');

function currentPath() {
  return location.hash.replace(/^#/, '') || '/dashboard';
}

function navigate(path) {
  location.hash = '#' + path;
}

function canAccess(route) {
  if (!route.roles) return true;
  return route.roles.includes(state.role);
}

function closeMobileMenu() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('open');
}

function renderShell(activePath, content) {
  const visibleRoutes = routes.filter((r) => canAccess(r));

  const sidebar = el('aside', { class: 'sidebar', id: 'sidebar' },
    el('div', { class: 'sidebar-brand' }, 'SERVANT ', el('span', {}, 'OS')),
    el('nav', { class: 'sidebar-nav' },
      ...visibleRoutes.map((r) =>
        el('a', {
          class: 'nav-item' + (r.path === activePath ? ' active' : ''),
          href: '#' + r.path,
          onClick: () => closeMobileMenu(),
        }, el('span', { class: 'icon' }, r.icon), r.label)
      )
    ),
    el('div', { class: 'sidebar-footer' }, 'v1.0')
  );

  const backdrop = el('div', {
    class: 'sidebar-backdrop',
    id: 'sidebar-backdrop',
    onClick: closeMobileMenu,
  });

  const topbar = el('header', { class: 'topbar' },
    el('button', { class: 'menu-toggle', onClick: () => {
      document.getElementById('sidebar')?.classList.toggle('open');
      document.getElementById('sidebar-backdrop')?.classList.toggle('open');
    } }, '☰'),
    el('div', { class: 'topbar-title' }, routes.find((r) => r.path === activePath)?.label || t.appName),
    el('div', { class: 'topbar-user' },
      el('span', { class: 'user-name' }, state.profile?.full_name || state.user?.email || ''),
      el('button', {
        class: 'logout-btn',
        title: t.logout,
        onClick: async () => {
          await logout();
          navigate('/login');
        }
      }, '🚪', el('span', { class: 'label' }, t.logout))
    )
  );

  const main = el('div', { class: 'main' },
    topbar,
    el('div', { class: 'content' }, content)
  );

  app.innerHTML = '';
  app.appendChild(el('div', { class: 'app-shell' }, sidebar, backdrop, main));
}

async function render() {
  const path = currentPath();
  const isPublic = path === '/login' || path === '/register';

  // إذا لم يكن مسجلاً وليس في صفحة عامة → اذهب للدخول
  if (!state.token && !isPublic) {
    navigate('/login');
    return;
  }

  // إذا كان مسجلاً وحاول فتح صفحة عامة → اذهب للوحة التحكم
  if (state.token && isPublic) {
    navigate('/dashboard');
    return;
  }

  // الصفحات العامة
  if (isPublic) {
    app.innerHTML = '';
    app.appendChild(path === '/register' ? registerPage(navigate) : loginPage(navigate));
    return;
  }

  // الصفحات المحمية
  const route = routes.find((r) => r.path === path);
  if (!route) {
    navigate('/dashboard');
    return;
  }
  if (!canAccess(route)) {
    toast('غير مصرح', 'error');
    navigate('/dashboard');
    return;
  }

  const content = el('div', {}, el('div', { class: 'loader' }, el('div', { class: 'spinner' })));
  renderShell(path, content);

  try {
    const page = await route.page();
    content.innerHTML = '';
    content.appendChild(page);
  } catch (e) {
    content.innerHTML = '';
    content.appendChild(el('p', { class: 'text-muted' }, e.message || t.error));
  }
}

window.addEventListener('hashchange', render);
window.addEventListener('route:refresh', render);

async function boot() {
  await initAuth();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

boot();

/**
 * RoomRent — Profile Page Controller
 * Premium Editorial Real Estate Edition
 */

import { initDashboard } from './dashboard.js';
import { getUser } from './auth.js';
import { getProfile, saveProfile, getMode } from './profile-store.js';
import { updateMyProfileInSupabase } from './supabase-data.js';

'use strict';

const qs = (sel, root = document) => root.querySelector(sel);

function populateProfileForm() {
  const profile = getProfile();

  const nameInput   = qs('#profName');
  const emailInput  = qs('#profEmail');
  const uniInput    = qs('#profUniversity');
  const cityInput   = qs('#profCity');
  const phoneInput  = qs('#profPhone');
  const roleInput   = qs('#profRole');

  const avatarLg    = qs('#profileAvatarLg');
  const avatarName  = qs('#profileAvatarName');
  const avatarEmail = qs('#profileAvatarEmail');

  if (nameInput)   nameInput.value  = profile.name || '';
  if (emailInput)  emailInput.value = profile.email || '';
  if (uniInput)    uniInput.value   = profile.university || '';
  if (cityInput)   cityInput.value  = profile.city || '';
  if (phoneInput)  phoneInput.value = profile.phone || '';
  const user = getUser();
  const dbRole = user?.role || 'student';
  if (roleInput) roleInput.value = dbRole === 'admin' ? 'admin' : (dbRole === 'host' ? 'seller' : getMode());

  if (avatarLg)    avatarLg.textContent   = profile.avatarInitials || '?';
  if (avatarName)  avatarName.textContent = profile.name || 'Student Account';
  if (avatarEmail) avatarEmail.textContent= profile.email || 'student@university.edu.pk';

  const form = qs('#profileForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();

    const updatedName  = nameInput?.value.trim();
    const updatedUni   = uniInput?.value;
    const updatedCity  = cityInput?.value;
    const updatedPhone = phoneInput?.value.trim();

    const newProfile = saveProfile({
      name: updatedName,
      university: updatedUni,
      city: updatedCity,
      phone: updatedPhone,
    });

    updateMyProfileInSupabase({
      name: updatedName,
      university: updatedUni,
      city: updatedCity,
      phone: updatedPhone,
    }).catch(() => {});

    if (avatarLg)    avatarLg.textContent   = newProfile.avatarInitials;
    if (avatarName)  avatarName.textContent = newProfile.name;

    const notice = qs('#profileSaveNotice');
    if (notice) {
      notice.style.display = 'inline-flex';
      setTimeout(() => { notice.style.display = 'none'; }, 3000);
    }
  });

  if (typeof window !== 'undefined' && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.gsap.fromTo('.dash-card',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
    );
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
  populateProfileForm();
});

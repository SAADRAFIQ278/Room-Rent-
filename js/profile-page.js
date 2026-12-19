/**
 * RoomRent — Profile & Verification Page Controller
 */

import { initDashboard } from './dashboard.js';
import { getUser } from './auth.js';
import { getProfile, saveProfile, getMode } from './profile-store.js';
import {
  updateMyProfileInSupabase,
  fetchMyVerificationRequestsFromSupabase,
  submitVerificationRequestToSupabase
} from './supabase-data.js';

'use strict';

const qs = (sel, root = document) => root.querySelector(sel);

function populateProfileForm() {
  const profile = getProfile();
  const user = getUser();

  const nameInput = qs('#profName');
  const emailInput = qs('#profEmail');
  const uniInput = qs('#profUniversity');
  const cityInput = qs('#profCity');
  const phoneInput = qs('#profPhone');
  const roleInput = qs('#profRole');

  const avatarLg = qs('#profileAvatarLg');
  const avatarName = qs('#profileAvatarName');
  const avatarEmail = qs('#profileAvatarEmail');

  if (nameInput) nameInput.value = profile.name || '';
  if (emailInput) emailInput.value = profile.email || '';
  if (uniInput) uniInput.value = profile.university || '';
  if (cityInput) cityInput.value = profile.city || '';
  if (phoneInput) phoneInput.value = profile.phone || '';

  const dbRole = user?.role || 'student';
  if (roleInput) roleInput.value = dbRole === 'admin' ? 'admin' : (dbRole === 'host' ? 'seller' : getMode());

  if (avatarLg) avatarLg.textContent = profile.avatarInitials || '?';
  if (avatarName) avatarName.textContent = profile.name || 'Account Holder';
  if (avatarEmail) avatarEmail.textContent = profile.email || '';

  const form = qs('#profileForm');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const updatedName = nameInput?.value.trim();
    const updatedUni = uniInput?.value;
    const updatedCity = cityInput?.value;
    const updatedPhone = phoneInput?.value.trim();

    const newProfile = saveProfile({
      name: updatedName,
      university: updatedUni,
      city: updatedCity,
      phone: updatedPhone,
    });

    const sbRes = await updateMyProfileInSupabase({
      name: updatedName,
      university: updatedUni,
      city: updatedCity,
      phone: updatedPhone,
    }).catch((err) => ({ ok: false, error: err?.message || 'Database update failed.' }));

    if (avatarLg) avatarLg.textContent = newProfile.avatarInitials;
    if (avatarName) avatarName.textContent = newProfile.name;

    const notice = qs('#profileSaveNotice');
    if (notice) {
      if (sbRes && sbRes.ok === false) {
        notice.textContent = sbRes.error || 'Could not save to server.';
        notice.style.color = 'var(--clr-error, #b91c1c)';
      } else {
        notice.textContent = 'Profile saved';
        notice.style.color = '';
      }
      notice.style.display = 'inline-flex';
      setTimeout(() => { notice.style.display = 'none'; }, 3500);
    }
  });
}

async function initVerificationSection() {
  const user = getUser();
  const badge = qs('#verifyStatusBadge');
  const form = qs('#verificationForm');
  const feedback = qs('#verifyFeedback');
  const typeSelect = qs('#verifyType');
  const btn = qs('#btnSubmitVerify');

  if (typeSelect && user?.role === 'host') {
    typeSelect.value = 'owner';
  }

  const updateBadge = (reqs) => {
    if (!badge) return;
    if (user?.verificationStatus === 'verified') {
      badge.className = 'badge bg-success-subtle text-success';
      badge.textContent = 'Verified';
      return;
    }
    const latest = Array.isArray(reqs) && reqs[0];
    if (!latest) {
      badge.className = 'badge bg-light text-dark border';
      badge.textContent = 'Unverified';
      return;
    }
    if (latest.status === 'approved') {
      badge.className = 'badge bg-success-subtle text-success';
      badge.textContent = 'Verified';
    } else if (latest.status === 'rejected') {
      badge.className = 'badge bg-danger-subtle text-danger';
      badge.textContent = 'Rejected — Resubmit';
    } else {
      badge.className = 'badge bg-warning-subtle text-warning-emphasis';
      badge.textContent = 'Pending Admin Review';
    }
  };

  const existing = await fetchMyVerificationRequestsFromSupabase().catch(() => []);
  updateBadge(existing);

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (feedback) feedback.hidden = true;

    const institutionOrCity = qs('#verifyInstitution')?.value.trim();
    const documentRef = qs('#verifyDocRef')?.value.trim();
    const notes = qs('#verifyNotes')?.value.trim();
    const applicantType = typeSelect?.value || 'student';
    const file = qs('#verifyDocFile')?.files?.[0] || null;

    if (!institutionOrCity || !documentRef) {
      if (feedback) {
        feedback.className = 'alert alert-danger py-2 px-3 small mb-3';
        feedback.textContent = 'Please provide your university/area and document reference number.';
        feedback.hidden = false;
      }
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Submitting…'; }
    try {
      const res = await submitVerificationRequestToSupabase({
        applicantType,
        institutionOrCity,
        documentRef,
        notes,
        file
      });
      if (!res.ok) {
        if (feedback) {
          feedback.className = 'alert alert-danger py-2 px-3 small mb-3';
          feedback.textContent = res.error || 'Could not submit verification request.';
          feedback.hidden = false;
        }
        return;
      }
      if (feedback) {
        feedback.className = 'alert alert-success py-2 px-3 small mb-3';
        feedback.textContent = 'Verification request submitted! An administrator will review it shortly.';
        feedback.hidden = false;
      }
      form.reset();
      updateBadge([res.request]);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-send" aria-hidden="true"></i> Submit Verification Request';
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  await initDashboard();
  populateProfileForm();
  initVerificationSection();
});

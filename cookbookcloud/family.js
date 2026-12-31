(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const session = auth.getSession();

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;
  const ROSTER_STORAGE_PREFIX = 'cookbookcloud_family_roster_v1:';

  const PERMISSION_DEFS = [
    {
      key: 'viewRecipes',
      label: 'View family recipes',
      description: 'Browse and search every recipe card on the shared shelf.',
      lockedOn: true,
    },
    {
      key: 'addRecipes',
      label: 'Add & upload recipes',
      description: 'Create new recipes and attach handwritten card photos.',
    },
    {
      key: 'addNotes',
      label: 'Add kitchen notes & memories',
      description: 'Post cooking tips, substitutions, and family stories.',
    },
    {
      key: 'editAnyRecipe',
      label: 'Edit & organize all recipes',
      description: 'Update, tag, and pin recipes added by any relative.',
    },
    {
      key: 'deleteRecipes',
      label: 'Delete recipes',
      description: 'Remove recipes permanently from the family archive.',
    },
    {
      key: 'inviteMembers',
      label: 'Invite relatives',
      description: 'Send invitations for other family members to join.',
    },
    {
      key: 'manageMembers',
      label: 'Manage roles & permissions',
      description: 'Assign roles, customize permissions, and remove members.',
    },
  ];

  const ROLE_DEFS = {
    admin: {
      label: 'Admin',
      tagline: 'Full shelf stewardship',
      summary: 'Invites relatives, assigns roles, edits permissions, removes members, and organizes every recipe.',
      defaults: {
        viewRecipes: true,
        addRecipes: true,
        addNotes: true,
        editAnyRecipe: true,
        deleteRecipes: true,
        inviteMembers: true,
        manageMembers: true,
      },
    },
    parent: {
      label: 'Parent',
      tagline: 'Kitchen organizer',
      summary: 'Organizes and deletes recipes, adds kitchen notes, and invites relatives to the family shelf.',
      defaults: {
        viewRecipes: true,
        addRecipes: true,
        addNotes: true,
        editAnyRecipe: true,
        deleteRecipes: true,
        inviteMembers: true,
        manageMembers: false,
      },
    },
    grandparent: {
      label: 'Grandparent',
      tagline: 'Heirloom keeper',
      summary: 'Adds treasured dishes, uploads original recipe cards, edits notes, and preserves family memories.',
      defaults: {
        viewRecipes: true,
        addRecipes: true,
        addNotes: true,
        editAnyRecipe: true,
        deleteRecipes: false,
        inviteMembers: false,
        manageMembers: false,
      },
    },
    member: {
      label: 'Member',
      tagline: 'Family contributor',
      summary: 'Views the shelf, shares new recipes, and posts cooking notes and memories.',
      defaults: {
        viewRecipes: true,
        addRecipes: true,
        addNotes: true,
        editAnyRecipe: false,
        deleteRecipes: false,
        inviteMembers: false,
        manageMembers: false,
      },
    },
  };

  const ROLE_KEYS = ['admin', 'parent', 'grandparent', 'member'];

  // DOM References
  const userBar = document.getElementById('home-user-bar');
  const familyView = document.getElementById('family-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');
  const signOutBtn = document.getElementById('sign-out-btn');

  const familyShelfEyebrow = document.getElementById('family-shelf-eyebrow');
  const inviteMemberBtn = document.getElementById('invite-member-btn');
  const readonlyBanner = document.getElementById('readonly-banner');

  const statActive = document.getElementById('stat-active');
  const statAdmins = document.getElementById('stat-admins');
  const statPending = document.getElementById('stat-pending');
  const statCustom = document.getElementById('stat-custom');

  const roleGuideGrid = document.getElementById('role-guide-grid');
  const filterGroup = document.getElementById('role-filter-group');
  const searchInput = document.getElementById('member-search');
  const membersList = document.getElementById('members-list');
  const emptyRoster = document.getElementById('empty-roster');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const resetDemoBtn = document.getElementById('reset-demo-btn');

  // Invite modal
  const inviteModal = document.getElementById('invite-modal');
  const inviteForm = document.getElementById('invite-form');
  const inviteNameInput = document.getElementById('invite-name');
  const inviteEmailInput = document.getElementById('invite-email');
  const inviteRoleSelect = document.getElementById('invite-role');
  const inviteRoleHint = document.getElementById('invite-role-hint');
  const inviteNoteInput = document.getElementById('invite-note');
  const inviteNameError = document.getElementById('invite-name-error');
  const inviteEmailError = document.getElementById('invite-email-error');

  // Permissions modal
  const permModal = document.getElementById('permissions-modal');
  const permForm = document.getElementById('permissions-form');
  const permAvatarInitials = document.getElementById('perm-avatar-initials');
  const permModalTitle = document.getElementById('perm-modal-title');
  const permMemberEmail = document.getElementById('perm-member-email');
  const permRoleSelect = document.getElementById('perm-role-select');
  const permCustomBadge = document.getElementById('perm-custom-badge');
  const permResetDefaultsBtn = document.getElementById('perm-reset-defaults-btn');
  const permLockNotice = document.getElementById('perm-lock-notice');
  const permToggleList = document.getElementById('perm-toggle-list');

  // Remove modal
  const removeModal = document.getElementById('remove-modal');
  const removeModalTitle = document.getElementById('remove-modal-title');
  const removeModalMessage = document.getElementById('remove-modal-message');
  const confirmRemoveBtn = document.getElementById('confirm-remove-btn');

  // Toast
  const toastEl = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');
  const toastAction = document.getElementById('toast-action');
  const toastClose = document.getElementById('toast-close');

  if (!session) {
    userBar.hidden = true;
    familyView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  // Storage key scoped per family shelf name
  const storageKey =
    ROSTER_STORAGE_PREFIX + String(session.familyName || 'default').trim().toLowerCase().replace(/\s+/g, '-');

  const state = {
    members: [],
    filter: 'all',
    search: '',
    activeModalId: null,
    lastTriggerEl: null,
    editingMemberId: null,
    draftRole: 'member',
    draftPermissions: {},
    removingMemberId: null,
    undoSnapshot: null,
    toastTimer: null,
  };

  /* ------------------------------------------------------------
     Helpers
  ------------------------------------------------------------ */
  function clonePermissions(perms) {
    const out = {};
    PERMISSION_DEFS.forEach((def) => {
      out[def.key] = def.lockedOn ? true : Boolean(perms && perms[def.key]);
    });
    return out;
  }

  function defaultPermissionsFor(role) {
    const def = ROLE_DEFS[role] || ROLE_DEFS.member;
    return clonePermissions(def.defaults);
  }

  function hasCustomPermissions(member) {
    const defaults = defaultPermissionsFor(member.role);
    return PERMISSION_DEFS.some((def) => Boolean(member.permissions[def.key]) !== Boolean(defaults[def.key]));
  }

  function countEnabledPermissions(perms) {
    return PERMISSION_DEFS.filter((def) => Boolean(perms[def.key])).length;
  }

  function generateId() {
    return `mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function deriveSurname(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 1] : 'Rivera';
  }

  function buildSeedRoster() {
    const surname = deriveSurname(session.fullName);
    const selfEmail = String(session.email).trim().toLowerCase();
    const domain = selfEmail.includes('@') ? selfEmail.split('@')[1] : 'example.com';

    const seed = [
      {
        id: 'mem_owner',
        fullName: session.fullName,
        email: selfEmail,
        role: 'admin',
        status: 'active',
        isSelf: true,
        permissions: defaultPermissionsFor('admin'),
        note: '',
        joinedAt: session.signedInAt || new Date().toISOString(),
      },
      {
        id: 'mem_parent_1',
        fullName: `David ${surname}`,
        email: `david.${surname.toLowerCase().replace(/[^a-z0-9]/g, '')}@${domain}`,
        role: 'parent',
        status: 'active',
        isSelf: false,
        permissions: defaultPermissionsFor('parent'),
        note: '',
        joinedAt: '2026-02-14T10:00:00.000Z',
      },
      {
        id: 'mem_grandparent_1',
        fullName: `Rosa ${surname}`,
        email: `rosa.${surname.toLowerCase().replace(/[^a-z0-9]/g, '')}@${domain}`,
        role: 'grandparent',
        status: 'active',
        isSelf: false,
        permissions: defaultPermissionsFor('grandparent'),
        note: '',
        joinedAt: '2026-01-20T09:30:00.000Z',
      },
      {
        id: 'mem_member_1',
        fullName: `Lucas ${surname}`,
        email: `lucas.${surname.toLowerCase().replace(/[^a-z0-9]/g, '')}@${domain}`,
        role: 'member',
        status: 'active',
        isSelf: false,
        permissions: defaultPermissionsFor('member'),
        note: '',
        joinedAt: '2026-03-08T16:15:00.000Z',
      },
      {
        id: 'mem_pending_1',
        fullName: 'Maya Patel',
        email: `maya.patel@${domain}`,
        role: 'member',
        status: 'pending',
        isSelf: false,
        permissions: defaultPermissionsFor('member'),
        note: 'Invited to share Sunday biryani notes.',
        joinedAt: '2026-12-28T12:00:00.000Z',
      },
    ];

    // Guard against duplicate email if someone registers with a matching sample email
    const seen = new Set([selfEmail]);
    return seed.filter((m, idx) => {
      if (idx === 0) return true;
      const key = m.email.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function loadRoster() {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m) => ({
            ...m,
            role: ROLE_DEFS[m.role] ? m.role : 'member',
            status: m.status === 'pending' ? 'pending' : 'active',
            permissions: clonePermissions(m.permissions || defaultPermissionsFor(m.role)),
            isSelf: String(m.email).toLowerCase() === String(session.email).toLowerCase(),
          }));
        }
      }
    } catch {
      // Ignore storage errors and fall back to seed
    }
    const seeded = buildSeedRoster();
    saveRoster(seeded);
    return seeded;
  }

  function saveRoster(list = state.members) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(list));
    } catch {
      // Ignore quota or privacy errors
    }
  }

  function activeAdminCount() {
    return state.members.filter((m) => m.status === 'active' && m.role === 'admin').length;
  }

  function isLastActiveAdmin(member) {
    return member.status === 'active' && member.role === 'admin' && activeAdminCount() <= 1;
  }

  function currentUserCanManage() {
    const me = state.members.find((m) => m.isSelf);
    return !me || Boolean(me.permissions.manageMembers);
  }

  function currentUserCanInvite() {
    const me = state.members.find((m) => m.isSelf);
    return !me || Boolean(me.permissions.inviteMembers) || Boolean(me.permissions.manageMembers);
  }

  function createEl(tag, attrs = {}, text = null) {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'className') el.className = v;
      else if (k === 'hidden') el.hidden = Boolean(v);
      else if (k === 'disabled') el.disabled = Boolean(v);
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    if (text !== null) el.textContent = text;
    return el;
  }

  function createSvg(width, height, paths, strokeWidth = 2) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    paths.forEach(([tag, attrs]) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
      svg.appendChild(node);
    });
    return svg;
  }

  function showToast(message, type = 'info', actionLabel = null, onAction = null) {
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    toastEl.className = `toast toast--${type}`;
    toastIcon.replaceChildren(
      createSvg(
        18,
        18,
        type === 'success'
          ? [['polyline', { points: '20 6 9 17 4 12' }]]
          : [
              ['circle', { cx: 12, cy: 12, r: 10 }],
              ['path', { d: 'M12 16v-4M12 8h.01' }],
            ],
        2.2
      )
    );
    toastMessage.textContent = message;

    if (actionLabel && typeof onAction === 'function') {
      toastAction.textContent = actionLabel;
      toastAction.hidden = false;
      toastAction.onclick = () => {
        onAction();
        hideToast();
      };
    } else {
      toastAction.hidden = true;
      toastAction.onclick = null;
    }

    toastEl.hidden = false;
    state.toastTimer = window.setTimeout(hideToast, actionLabel ? 6500 : 4200);
  }

  function hideToast() {
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    toastEl.hidden = true;
    toastAction.hidden = true;
    toastAction.onclick = null;
  }

  function setFieldError(inputEl, errorEl, message) {
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
      if (inputEl) inputEl.removeAttribute('aria-invalid');
    }
  }

  /* ------------------------------------------------------------
     Modal Management (Accessible open/close + Escape + focus return)
  ------------------------------------------------------------ */
  function openModal(modalId, focusEl, triggerEl) {
    closeAllModals(false);
    const modal = document.getElementById(modalId);
    if (!modal) return;
    state.activeModalId = modalId;
    state.lastTriggerEl = triggerEl || document.activeElement || null;
    modal.hidden = false;
    document.body.classList.add('has-modal-open');
    if (focusEl && typeof focusEl.focus === 'function') {
      focusEl.focus();
    }
  }

  function closeAllModals(restoreFocus = true) {
    [inviteModal, permModal, removeModal].forEach((m) => {
      m.hidden = true;
    });
    document.body.classList.remove('has-modal-open');
    state.activeModalId = null;
    if (restoreFocus && state.lastTriggerEl && typeof state.lastTriggerEl.focus === 'function') {
      state.lastTriggerEl.focus();
    }
    if (restoreFocus) {
      state.lastTriggerEl = null;
    }
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.activeModalId) {
      event.preventDefault();
      closeAllModals(true);
    }
  });

  [inviteModal, permModal, removeModal].forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeAllModals(true);
      }
    });
  });

  Array.from(document.querySelectorAll('[data-close-modal]')).forEach((btn) => {
    btn.addEventListener('click', () => closeAllModals(true));
  });

  /* ------------------------------------------------------------
     Rendering
  ------------------------------------------------------------ */
  function renderRoleGuide() {
    const cards = ROLE_KEYS.map((roleKey) => {
      const def = ROLE_DEFS[roleKey];
      const count = countEnabledPermissions(def.defaults);
      const card = createEl('div', { className: 'role-guide-card' });
      const top = createEl('div', { className: 'role-guide-top' });
      top.appendChild(createEl('span', { className: `role-badge role-badge--${roleKey}` }, def.label));
      top.appendChild(createEl('span', { className: 'role-guide-count' }, `${count}/${PERMISSION_DEFS.length} perms`));
      card.appendChild(top);
      card.appendChild(createEl('p', { className: 'role-guide-summary' }, def.summary));
      return card;
    });
    roleGuideGrid.replaceChildren(...cards);
  }

  function renderStats() {
    const active = state.members.filter((m) => m.status === 'active').length;
    const admins = activeAdminCount();
    const pending = state.members.filter((m) => m.status === 'pending').length;
    const custom = state.members.filter(hasCustomPermissions).length;

    statActive.textContent = String(active);
    statAdmins.textContent = String(admins);
    statPending.textContent = String(pending);
    statCustom.textContent = String(custom);
  }

  function getFilteredMembers() {
    const q = state.search.trim().toLowerCase();
    return state.members.filter((m) => {
      if (state.filter === 'pending' && m.status !== 'pending') return false;
      if (ROLE_KEYS.includes(state.filter) && m.role !== state.filter) return false;
      if (q) {
        const hay = `${m.fullName} ${m.email} ${ROLE_DEFS[m.role].label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function buildMemberRow(member, canManage) {
    const row = createEl('div', { className: 'member-row', role: 'listitem' });
    const lockedAdmin = isLastActiveAdmin(member);
    const isCustom = hasCustomPermissions(member);
    const enabledCount = countEnabledPermissions(member.permissions);

    // Column 1: Avatar + Identity
    const identity = createEl('div', { className: 'member-identity' });
    const avatar = createEl('div', {
      className: `avatar-preview avatar-preview--row avatar-role--${member.role}`,
      'aria-hidden': 'true',
    });
    if (member.isSelf && session.photoDataUrl) {
      avatar.appendChild(createEl('img', { className: 'avatar-image', src: session.photoDataUrl, alt: '' }));
    } else {
      avatar.appendChild(createEl('span', { className: 'avatar-initials' }, auth.computeInitials(member.fullName)));
    }

    const meta = createEl('div', { className: 'member-meta' });
    const nameLine = createEl('div', { className: 'member-name-line' });
    nameLine.appendChild(createEl('span', { className: 'member-name' }, member.fullName));
    if (member.isSelf) {
      nameLine.appendChild(createEl('span', { className: 'member-tag' }, 'You'));
    }
    if (member.status === 'pending') {
      nameLine.appendChild(createEl('span', { className: 'status-pill status-pill--pending' }, 'Pending invite'));
    }
    meta.appendChild(nameLine);
    meta.appendChild(createEl('span', { className: 'member-email' }, member.email));
    if (member.note) {
      meta.appendChild(createEl('span', { className: 'member-note' }, member.note));
    }
    identity.appendChild(avatar);
    identity.appendChild(meta);

    // Column 2: Role assignment
    const roleCell = createEl('div', { className: 'member-role-cell' });
    if (canManage) {
      const roleLabel = createEl('label', { className: 'sr-only', for: `role-${member.id}` }, `Role for ${member.fullName}`);
      const select = createEl('select', {
        id: `role-${member.id}`,
        className: `role-select role-select--${member.role}`,
        'aria-label': `Assign role for ${member.fullName}`,
        disabled: lockedAdmin,
        title: lockedAdmin ? 'Assign another Admin before changing the last administrator' : 'Change role',
      });
      ROLE_KEYS.forEach((rk) => {
        const opt = createEl('option', { value: rk }, ROLE_DEFS[rk].label);
        opt.selected = member.role === rk;
        select.appendChild(opt);
      });
      select.addEventListener('change', () => handleRoleChange(member.id, select.value, select));
      roleCell.appendChild(roleLabel);
      roleCell.appendChild(select);
      if (lockedAdmin) {
        roleCell.appendChild(createEl('span', { className: 'cell-subhint' }, 'Last admin'));
      }
    } else {
      roleCell.appendChild(
        createEl('span', { className: `role-badge role-badge--${member.role}` }, ROLE_DEFS[member.role].label)
      );
    }

    // Column 3: Permissions summary
    const permCell = createEl('div', { className: 'member-perm-cell' });
    const permSummary = createEl('span', { className: 'perm-summary-text' }, `${enabledCount} of ${PERMISSION_DEFS.length} permissions`);
    permCell.appendChild(permSummary);
    if (isCustom) {
      permCell.appendChild(createEl('span', { className: 'custom-badge' }, 'Custom'));
    } else {
      permCell.appendChild(createEl('span', { className: 'cell-subhint' }, 'Role default'));
    }

    // Column 4: Actions
    const actionsCell = createEl('div', { className: 'member-actions' });
    if (canManage) {
      if (member.status === 'pending') {
        const activateBtn = createEl('button', { type: 'button', className: 'btn-action-link' }, 'Accept demo');
        activateBtn.addEventListener('click', () => handleActivatePending(member.id));
        actionsCell.appendChild(activateBtn);

        const resendBtn = createEl('button', { type: 'button', className: 'btn-action-link' }, 'Resend');
        resendBtn.addEventListener('click', () => {
          showToast(`Invitation resent to ${member.email}.`, 'success');
        });
        actionsCell.appendChild(resendBtn);
      }

      const editPermBtn = createEl('button', {
        type: 'button',
        className: 'btn-secondary btn-sm',
        'aria-label': `Edit permissions for ${member.fullName}`,
      }, 'Permissions');
      editPermBtn.addEventListener('click', () => openPermissionsModal(member.id, editPermBtn));
      actionsCell.appendChild(editPermBtn);

      const removeBtn = createEl('button', {
        type: 'button',
        className: 'btn-ghost btn-sm',
        disabled: lockedAdmin,
        title: lockedAdmin ? 'Cannot remove the last active Admin' : undefined,
        'aria-label': lockedAdmin
          ? `${member.fullName} is the last active Admin`
          : member.status === 'pending'
            ? `Revoke invitation for ${member.fullName}`
            : `Remove ${member.fullName}`,
      }, member.status === 'pending' ? 'Revoke' : 'Remove');
      removeBtn.addEventListener('click', () => openRemoveModal(member.id, removeBtn));
      actionsCell.appendChild(removeBtn);
    } else {
      actionsCell.appendChild(createEl('span', { className: 'cell-subhint' }, 'Admin only'));
    }

    row.appendChild(identity);
    row.appendChild(roleCell);
    row.appendChild(permCell);
    row.appendChild(actionsCell);
    return row;
  }

  function render() {
    const canManage = currentUserCanManage();
    const canInvite = currentUserCanInvite();

    inviteMemberBtn.hidden = !canInvite;
    readonlyBanner.hidden = canManage;

    renderStats();

    const filtered = getFilteredMembers();
    if (filtered.length === 0) {
      membersList.replaceChildren();
      emptyRoster.hidden = false;
    } else {
      emptyRoster.hidden = true;
      membersList.replaceChildren(...filtered.map((m) => buildMemberRow(m, canManage)));
    }
  }

  /* ------------------------------------------------------------
     Role & Member Actions
  ------------------------------------------------------------ */
  function handleRoleChange(memberId, nextRole, selectEl) {
    if (!currentUserCanManage() || !ROLE_DEFS[nextRole]) return;
    const member = state.members.find((m) => m.id === memberId);
    if (!member || member.role === nextRole) return;

    if (isLastActiveAdmin(member) && nextRole !== 'admin') {
      if (selectEl) selectEl.value = member.role;
      showToast('Assign another Admin before changing the last administrator’s role.', 'info');
      return;
    }

    member.role = nextRole;
    member.permissions = defaultPermissionsFor(nextRole);
    saveRoster();
    render();
    showToast(`Updated ${member.fullName} to ${ROLE_DEFS[nextRole].label} (default permissions applied).`, 'success');
  }

  function handleActivatePending(memberId) {
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return;
    member.status = 'active';
    saveRoster();
    render();
    showToast(`${member.fullName} is now an active member of ${session.familyName}.`, 'success');
  }

  /* ------------------------------------------------------------
     Invite Relative Flow
  ------------------------------------------------------------ */
  function updateInviteRoleHint() {
    const def = ROLE_DEFS[inviteRoleSelect.value] || ROLE_DEFS.member;
    inviteRoleHint.textContent = def.summary;
  }

  inviteRoleSelect.addEventListener('change', updateInviteRoleHint);

  inviteMemberBtn.addEventListener('click', () => {
    inviteForm.reset();
    inviteRoleSelect.value = 'member';
    updateInviteRoleHint();
    setFieldError(inviteNameInput, inviteNameError, '');
    setFieldError(inviteEmailInput, inviteEmailError, '');
    openModal('invite-modal', inviteNameInput, inviteMemberBtn);
  });

  inviteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = inviteNameInput.value.trim();
    const email = inviteEmailInput.value.trim().toLowerCase();
    const role = ROLE_DEFS[inviteRoleSelect.value] ? inviteRoleSelect.value : 'member';
    const note = inviteNoteInput.value.trim();

    let nameErr = '';
    if (!name) nameErr = 'Please enter your relative’s name.';
    else if (name.length < 2) nameErr = 'Name must be at least 2 characters.';
    else if (!NAME_PATTERN.test(name)) nameErr = 'Use letters, spaces, hyphens, or apostrophes only.';

    let emailErr = '';
    if (!email) emailErr = 'Please enter an email address.';
    else if (/\s/.test(email) || !EMAIL_PATTERN.test(email)) emailErr = 'Enter a valid email address.';
    else if (state.members.some((m) => m.email.toLowerCase() === email)) {
      emailErr = 'This email is already on your family roster or pending invitations.';
    }

    setFieldError(inviteNameInput, inviteNameError, nameErr);
    setFieldError(inviteEmailInput, inviteEmailError, emailErr);

    if (nameErr) {
      inviteNameInput.focus();
      return;
    }
    if (emailErr) {
      inviteEmailInput.focus();
      return;
    }

    const newMember = {
      id: generateId(),
      fullName: name,
      email,
      role,
      status: 'pending',
      isSelf: false,
      permissions: defaultPermissionsFor(role),
      note,
      joinedAt: new Date().toISOString(),
    };

    state.members.push(newMember);
    saveRoster();
    closeAllModals(true);
    render();
    showToast(`Invitation sent to ${name} (${ROLE_DEFS[role].label}).`, 'success');
  });

  /* ------------------------------------------------------------
     Edit Permissions Modal
  ------------------------------------------------------------ */
  function renderPermissionsEditor() {
    const member = state.members.find((m) => m.id === state.editingMemberId);
    if (!member) return;

    const lockedAdmin =
      member.status === 'active' &&
      member.role === 'admin' &&
      state.draftRole === 'admin' &&
      activeAdminCount() <= 1;

    const defaults = defaultPermissionsFor(state.draftRole);
    const isCustom = PERMISSION_DEFS.some(
      (def) => Boolean(state.draftPermissions[def.key]) !== Boolean(defaults[def.key])
    );

    permCustomBadge.hidden = !isCustom;
    permRoleSelect.value = state.draftRole;
    permRoleSelect.disabled = isLastActiveAdmin(member);

    if (isLastActiveAdmin(member)) {
      permLockNotice.textContent = 'This is the only active Admin on the shelf. Assign another Admin before demoting or turning off member management.';
      permLockNotice.hidden = false;
    } else {
      permLockNotice.hidden = true;
    }

    const rows = PERMISSION_DEFS.map((def) => {
      const isLocked = Boolean(def.lockedOn) || (def.key === 'manageMembers' && lockedAdmin);
      const checked = isLocked ? true : Boolean(state.draftPermissions[def.key]);

      const label = createEl('label', { className: `perm-row${isLocked ? ' is-locked' : ''}` });
      const copy = createEl('div', { className: 'perm-copy' });
      copy.appendChild(createEl('span', { className: 'perm-label' }, def.label));
      copy.appendChild(createEl('span', { className: 'perm-desc' }, def.description));

      const switchWrap = createEl('span', { className: 'toggle-switch' });
      const input = createEl('input', {
        type: 'checkbox',
        className: 'toggle-input',
        disabled: isLocked,
        'aria-label': def.label,
      });
      input.checked = checked;
      input.addEventListener('change', () => {
        state.draftPermissions[def.key] = input.checked;
        renderPermissionsEditor();
      });

      const track = createEl('span', { className: 'toggle-track', 'aria-hidden': 'true' });
      switchWrap.appendChild(input);
      switchWrap.appendChild(track);

      label.appendChild(copy);
      label.appendChild(switchWrap);
      return label;
    });

    permToggleList.replaceChildren(...rows);
  }

  function openPermissionsModal(memberId, triggerEl) {
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return;
    state.editingMemberId = member.id;
    state.draftRole = member.role;
    state.draftPermissions = clonePermissions(member.permissions);

    permAvatarInitials.textContent = auth.computeInitials(member.fullName);
    permModalTitle.textContent = member.fullName;
    permMemberEmail.textContent = `${member.email}${member.status === 'pending' ? ' · Pending invite' : ''}`;
    renderPermissionsEditor();
    openModal('permissions-modal', permRoleSelect.disabled ? permResetDefaultsBtn : permRoleSelect, triggerEl);
  }

  permRoleSelect.addEventListener('change', () => {
    const member = state.members.find((m) => m.id === state.editingMemberId);
    if (!member) return;
    const nextRole = permRoleSelect.value;
    if (isLastActiveAdmin(member) && nextRole !== 'admin') {
      permRoleSelect.value = 'admin';
      return;
    }
    state.draftRole = ROLE_DEFS[nextRole] ? nextRole : 'member';
    state.draftPermissions = defaultPermissionsFor(state.draftRole);
    renderPermissionsEditor();
  });

  permResetDefaultsBtn.addEventListener('click', () => {
    state.draftPermissions = defaultPermissionsFor(state.draftRole);
    renderPermissionsEditor();
  });

  permForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const member = state.members.find((m) => m.id === state.editingMemberId);
    if (!member) return;

    if (isLastActiveAdmin(member) && state.draftRole !== 'admin') {
      showToast('Assign another Admin before demoting the last administrator.', 'info');
      return;
    }

    member.role = state.draftRole;
    member.permissions = clonePermissions(state.draftPermissions);
    if (isLastActiveAdmin(member)) {
      member.permissions.manageMembers = true;
    }

    saveRoster();
    closeAllModals(true);
    render();
    showToast(`Saved permissions for ${member.fullName}.`, 'success');
  });

  /* ------------------------------------------------------------
     Remove Member Flow (with Undo)
  ------------------------------------------------------------ */
  function openRemoveModal(memberId, triggerEl) {
    const member = state.members.find((m) => m.id === memberId);
    if (!member || isLastActiveAdmin(member)) return;
    state.removingMemberId = member.id;
    const isPending = member.status === 'pending';

    removeModalTitle.textContent = isPending ? 'Revoke invitation?' : 'Remove member?';
    removeModalMessage.textContent = isPending
      ? `Cancel the pending ${ROLE_DEFS[member.role].label} invitation for ${member.fullName} (${member.email})?`
      : `Remove ${member.fullName} (${ROLE_DEFS[member.role].label}) from ${session.familyName}? They will lose access to shared recipes.`;
    confirmRemoveBtn.textContent = isPending ? 'Revoke invitation' : 'Remove member';
    openModal('remove-modal', confirmRemoveBtn, triggerEl);
  }

  confirmRemoveBtn.addEventListener('click', () => {
    const idx = state.members.findIndex((m) => m.id === state.removingMemberId);
    if (idx === -1) return;
    const member = state.members[idx];
    if (isLastActiveAdmin(member)) return;

    state.undoSnapshot = { member: { ...member, permissions: { ...member.permissions } }, index: idx };
    state.members.splice(idx, 1);
    saveRoster();
    closeAllModals(true);
    render();

    const verb = member.status === 'pending' ? 'Revoked invitation for' : 'Removed';
    showToast(`${verb} ${member.fullName}.`, 'info', 'Undo', () => {
      if (!state.undoSnapshot) return;
      const { member: restored, index } = state.undoSnapshot;
      state.members.splice(Math.min(index, state.members.length), 0, restored);
      state.undoSnapshot = null;
      saveRoster();
      render();
      showToast(`Restored ${restored.fullName} to ${session.familyName}.`, 'success');
    });
  });

  /* ------------------------------------------------------------
     Filters, Search & Demo Reset
  ------------------------------------------------------------ */
  Array.from(filterGroup.querySelectorAll('.filter-pill')).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.getAttribute('data-filter') || 'all';
      Array.from(filterGroup.querySelectorAll('.filter-pill')).forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render();
    });
  });

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    render();
  });

  clearFiltersBtn.addEventListener('click', () => {
    state.filter = 'all';
    state.search = '';
    searchInput.value = '';
    Array.from(filterGroup.querySelectorAll('.filter-pill')).forEach((b) => {
      const active = b.getAttribute('data-filter') === 'all';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    render();
  });

  resetDemoBtn.addEventListener('click', () => {
    state.members = buildSeedRoster();
    saveRoster();
    clearFiltersBtn.click();
    showToast('Sample family roster restored.', 'success');
  });

  signOutBtn.addEventListener('click', () => {
    auth.clearSession();
    window.location.assign('login.html?signedout=1');
  });

  toastClose.addEventListener('click', hideToast);

  /* ------------------------------------------------------------
     Initialize Authenticated View
  ------------------------------------------------------------ */
  navUserName.textContent = session.fullName;
  navFamilyName.textContent = session.familyName;
  navInitials.textContent = auth.computeInitials(session.fullName);
  familyShelfEyebrow.textContent = session.familyName;

  if (session.photoDataUrl) {
    navImage.src = session.photoDataUrl;
    navImage.hidden = false;
    navInitials.hidden = true;
  }

  state.members = loadRoster();
  updateInviteRoleHint();
  renderRoleGuide();
  render();

  userBar.hidden = false;
  signedOutView.hidden = true;
  familyView.hidden = false;
})();

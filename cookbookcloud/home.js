(() => {
  'use strict';

  const auth = window.CookbookAuth;
  const session = auth.getSession();

  const userBar = document.getElementById('home-user-bar');
  const kitchenView = document.getElementById('kitchen-view');
  const signedOutView = document.getElementById('signed-out-view');

  const navInitials = document.getElementById('nav-avatar-initials');
  const navImage = document.getElementById('nav-avatar-image');
  const navUserName = document.getElementById('nav-user-name');
  const navFamilyName = document.getElementById('nav-family-name');

  const kitchenHeading = document.getElementById('kitchen-heading');
  const kitchenSubtitle = document.getElementById('kitchen-subtitle');
  const kitchenEmail = document.getElementById('kitchen-email');
  const kitchenFamily = document.getElementById('kitchen-family');
  const sessionModePill = document.getElementById('session-mode-pill');

  const signOutBtn = document.getElementById('sign-out-btn');
  const signOutSecondaryBtn = document.getElementById('sign-out-secondary-btn');

  function handleSignOut() {
    auth.clearSession();
    window.location.assign('login.html?signedout=1');
  }

  if (!session) {
    userBar.hidden = true;
    kitchenView.hidden = true;
    signedOutView.hidden = false;
    return;
  }

  const firstName = String(session.fullName || '').trim().split(/\s+/)[0] || 'Chef';

  navUserName.textContent = session.fullName;
  navFamilyName.textContent = session.familyName;
  navInitials.textContent = auth.computeInitials(session.fullName);

  if (session.photoDataUrl) {
    navImage.src = session.photoDataUrl;
    navImage.hidden = false;
    navInitials.hidden = true;
  } else {
    navImage.hidden = true;
    navInitials.hidden = false;
  }

  kitchenHeading.textContent = `Welcome back, ${firstName}!`;
  kitchenSubtitle.textContent = 'You’re signed in to your CookbookCloud family shelf.';
  kitchenEmail.textContent = session.email;
  kitchenFamily.textContent = session.familyName;
  sessionModePill.textContent = session.remembered ? 'Remembered on this device' : 'This session only';

  userBar.hidden = false;
  signedOutView.hidden = true;
  kitchenView.hidden = false;

  signOutBtn.addEventListener('click', handleSignOut);
  signOutSecondaryBtn.addEventListener('click', handleSignOut);
})();

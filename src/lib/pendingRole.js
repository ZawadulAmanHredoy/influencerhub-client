// The account type picked on sign-up, held until it is saved on the account. It is saved as soon as the
// account loads (before the email is verified), so the verification link can open in any tab or device.
const KEY = 'ih.intendedRole';

export function readPendingRole() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY));
    return v?.role ? v : null;
  } catch {
    return null;
  }
}

/** { role, email?, name? } — email and name are only known for email sign-ups. */
export const setPendingRole = (value) => sessionStorage.setItem(KEY, JSON.stringify(value));
export const clearPendingRole = () => sessionStorage.removeItem(KEY);

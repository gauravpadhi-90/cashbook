// The cashbook's link to the Salary app: its store (loaded only when the entry form needs it, for
// an upad given from the cashbook) and a way to open its Pay tab, on the phone or in the web app.
import { backend } from '../store/index.js';
import { inDesk } from './desk.js';

let salP = null;
export const salaryStore = () => (salP = salP || import('../store/salaryActions.js').then((m) => m.makeSalaryStore(backend)));

// Opens the Salary app's Pay tab: in the web app its own page, on the phone the Salary app.
export function openPay() {
  if (inDesk) {
    try {
      parent.postMessage({ deskGo: 'pay' }, location.origin);
      return;
    } catch (e) {
      /* not inside the web app after all: open the Salary app */
    }
  }
  location.href = import.meta.env.BASE_URL + 'salary/#pay';
}

// The bank passbook's store, shared by the Bank tab and the bills list.
import { backend } from '../store/index.js';
import { makeBankStore } from '../store/bankActions.js';

export const bank = makeBankStore(backend);

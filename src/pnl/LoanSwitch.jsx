import { LOAN_VIEWS } from '../lib/pnl.js';

// The P&L three ways: without any loan amount, with the loans' interest, with interest and principal.
export function LoanSwitch({ ctx }) {
  if (!ctx.pd.loans.length) return null;
  return (
    <div class="seg seg3 loanseg" role="group" aria-label="Loans in the P&L">
      {Object.entries(LOAN_VIEWS).map(([k, label]) => (
        <button key={k} class={ctx.loanView === k ? 'on md' : ''} onClick={() => ctx.setLoanView(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

// "without loans", "with loan interest", "with loan interest and principal"
export const viewWords = (v) => ({ none: 'without loans', interest: 'with loan interest', all: 'with loan interest and principal' })[v] || '';

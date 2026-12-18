// The supervisor's 📊 Reports on his job card: the office web app's report screens, in the same
// layout (src/salary/SupDesk.jsx, its own page so the office styles stay apart), shown full screen
// over the job card. The card and the script's link go to that page in sessionStorage.
export const SUP_KEY = 'tashi-supdesk';

export function SupReports({ t, drive, card, onClose }) {
  try {
    sessionStorage.setItem(SUP_KEY, JSON.stringify({ card, drive }));
  } catch (e) {
    /* the page says it could not load */
  }
  return (
    <div class="supframe">
      <div class="supbar">
        <b class="grow">📊 {t('jrReports')}</b>
        <button class="btn small alt" onClick={onClose}>✕ {t('jrClose')}</button>
      </div>
      <iframe title={t('jrReports')} src={import.meta.env.BASE_URL + 'salary/sup/'} />
    </div>
  );
}

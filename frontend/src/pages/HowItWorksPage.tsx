import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';

export function HowItWorksPage() {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <span className="inline-block rounded-full bg-agri-100 px-3 py-1 text-xs font-semibold text-agri-800">
          {t('hiwBadge')}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">
          {t('hiwTitle')}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          {t('hiwSubtitle')}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-ink">{t('hiwSec1Title')}</h2>
        <div className="mt-3 space-y-1.5 rounded-xl border border-agri-700/20 bg-agri-100/60 p-4 text-xs text-agri-900 sm:text-sm">
          <p>{t('hiwFormulaGross')}</p>
          <p>{t('hiwFormulaCosts')}</p>
          <p className="font-bold">{t('hiwFormulaNet')}</p>
        </div>

        <h3 className="mt-5 text-sm font-semibold text-ink">
          {t('hiwExampleTitle')}
        </h3>
        <p className="mt-1 text-xs text-ink-muted">{t('hiwExampleDesc')}</p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full table-fixed border-collapse text-start text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-surface/80 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="w-1/2 px-4 py-3 text-start">{t('colMandi')}</th>
                <th className="w-1/4 px-4 py-3 text-end">Market A</th>
                <th className="w-1/4 px-4 py-3 text-end">Market B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-2.5 font-medium text-ink">
                  {t('labelQuantity')}
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums text-ink">
                  <span dir="ltr">100 maunds</span>
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums text-ink">
                  <span dir="ltr">100 maunds</span>
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-ink">
                  {t('grossSaleValue')}
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums text-ink">
                  <span dir="ltr">PKR 300,000</span>
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums text-ink">
                  <span dir="ltr">PKR 290,000</span>
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-ink">
                  {t('totalSellingCosts')}
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums text-red-700">
                  <span dir="ltr">&minus; PKR 18,000</span>
                </td>
                <td className="px-4 py-2.5 text-end tabular-nums text-red-700">
                  <span dir="ltr">&minus; PKR 7,000</span>
                </td>
              </tr>
              <tr className="bg-agri-100/60 font-bold text-agri-900">
                <td className="px-4 py-3">{t('estNetProceeds')}</td>
                <td className="px-4 py-3 text-end tabular-nums">
                  <span dir="ltr">PKR 282,000</span>
                </td>
                <td className="px-4 py-3 text-end tabular-nums text-agri-800">
                  <span dir="ltr">PKR 283,000</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink">{t('hiwSec2Title')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>&bull; {t('hiwRule1')}</li>
            <li>&bull; {t('hiwRule2')}</li>
            <li>&bull; {t('hiwRule3')}</li>
            <li>&bull; {t('hiwRule4')}</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink">{t('hiwSec3Title')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>&bull; {t('hiwSource1')}</li>
            <li>&bull; {t('hiwSource2')}</li>
            <li>&bull; {t('hiwSource3')}</li>
          </ul>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/compare"
          className="rounded-lg bg-agri-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-agri-700"
        >
          {t('ctaCompare')}
        </Link>
        <Link
          to="/market-prices"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50"
        >
          {t('ctaPrices')}
        </Link>
      </div>
    </div>
  );
}

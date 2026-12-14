import { AnalyticsSummary } from '../types.ts';

export interface DashboardState {
  summary: AnalyticsSummary | null;
  isLoading: boolean;
  selectedCorrelationParty: string | null;
  isAuthenticated: boolean;
  authError: string | null;
  isVerifying: boolean;
  confirmDeleteFeedbackId: string | null;
  deletingFeedbackId: string | null;
  firebaseAdminEmail: string | null;
  feedbackActionError: string | null;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderAnalyticsDashboardView(state: DashboardState): string {
  // 1. Pokud administrátor ještě nezadal platné heslo -> Zobrazit zadání hesla
  if (!state.isAuthenticated) {
    return `
      <div class="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div class="bg-white rounded-sm border border-zinc-200 shadow-sm p-6 sm:p-8 text-center">
          
          <div class="w-12 h-12 rounded-sm bg-zinc-100 border border-zinc-200 flex items-center justify-center mx-auto mb-4 text-zinc-900">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <h1 class="text-xl font-black text-zinc-900 tracking-tight mb-2">
            Administrátorský přístup
          </h1>

          <p class="text-xs text-zinc-500 mb-6 leading-relaxed">
            Přístup k anonymním statistikám a datům z kalkulačky je vyhrazen pouze pro správce projektu.
          </p>

          ${
            state.authError
              ? `
            <div class="mb-5 p-3 rounded-sm bg-red-50 border border-red-200 text-red-800 text-xs text-center font-medium">
              ${state.authError}
            </div>
          `
              : ''
          }

          <form onsubmit="event.preventDefault(); window.calcVerifyPassword();" class="space-y-4">
            <div class="text-left">
              <label for="admin-pass-input" class="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                Heslo správce:
              </label>
              <input
                id="admin-pass-input"
                type="password"
                autocomplete="current-password"
                placeholder="Zadejte heslo"
                class="w-full px-3.5 py-2.5 rounded-sm border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-zinc-900 text-xs sm:text-sm text-zinc-900 transition-all font-mono"
                autofocus
              />
            </div>

            <button
              type="submit"
              ${state.isVerifying ? 'disabled' : ''}
              class="w-full py-3 px-4 rounded-sm bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs sm:text-sm tracking-tight transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span>${state.isVerifying ? 'Ověřuji...' : 'Odemknout statistiky'}</span>
              <span>→</span>
            </button>

            <button
              type="button"
              onclick="window.calcSetView('home')"
              class="w-full text-center py-2 text-xs text-zinc-500 hover:text-zinc-800 font-medium transition-colors cursor-pointer"
            >
              ← Zpět na úvodní stránku
            </button>
          </form>
        </div>
      </div>
    `;
  }

  // 2. Probíhá načítání dat
  if (state.isLoading || !state.summary) {
    return `
      <div class="max-w-4xl mx-auto px-4 py-20 text-center">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-zinc-200 border-t-zinc-900 mb-4"></div>
        <h2 class="text-base font-bold text-zinc-900">Načítám data projektu...</h2>
        <p class="text-xs text-zinc-500 mt-1">Stahuji agregované statistiky z databáze.</p>
      </div>
    `;
  }

  const {
    totalPageViews,
    totalUniqueVisitors,
    totalQuizStarts,
    totalSubmissions,
    submissionsByYear,
    submissionsByMode,
    ageDistribution,
    voted2021Distribution,
    correlations,
    recentSubmissions,
    dailyMetrics,
    feedbacks
  } = state.summary;

  const totalCompleted = totalSubmissions || 1; // avoid division by 0

  // Correlation party list
  const correlationParties = Object.keys(correlations);
  const activeParty = state.selectedCorrelationParty || correlationParties[0] || null;
  const activeCorrelations = activeParty ? correlations[activeParty] || {} : {};

  return `
    <div class="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      
      <!-- Horní navigační lišta dashboardu -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-zinc-200">
        <div>
          <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-xs bg-stone-100 text-stone-700 text-[11px] font-bold mb-1.5 uppercase tracking-wider border border-stone-200">
            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            Skrytý odkaz · Živá data z databáze
          </div>
          <h1 class="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
            Statistiky návštěvnosti a výsledků
          </h1>
          <p class="text-xs text-zinc-500 mt-1">
            Data jsou sbírána zcela anonymně bez cookies, IP adres a osobních údajů.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onclick="window.calcRefreshStats()"
            class="px-3.5 py-2 rounded-sm bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border border-zinc-200"
          >
            <svg class="w-3.5 h-3.5 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.03 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Obnovit data</span>
          </button>

          <button
            type="button"
            onclick="window.calcExportCSV()"
            class="px-3.5 py-2 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Export do CSV</span>
          </button>

          <button
            type="button"
            onclick="window.calcAdminLogout()"
            class="px-3.5 py-2 rounded-sm bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer border border-zinc-200"
          >
            Zamknout / Odhlásit
          </button>

          <button
            type="button"
            onclick="window.calcSetView('home')"
            class="px-3.5 py-2 rounded-sm bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            ← Zpět na kalkulačku
          </button>
        </div>
      </div>

      <!-- Karta 1: Hlavní ukazatele (KPI) -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-8">
        
        <div class="bg-white p-4 sm:p-5 rounded-sm border border-zinc-200 shadow-xs">
          <div class="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
            Návštěvnost webu
          </div>
          <div class="text-2xl sm:text-3xl font-black text-zinc-900">
            ${totalPageViews.toLocaleString('cs-CZ')}
          </div>
          <div class="text-[11px] text-zinc-400 mt-1">
            relací (1× na záložku/den)${totalUniqueVisitors > 0 ? ` · ${totalUniqueVisitors.toLocaleString('cs-CZ')} unik.` : ''}
          </div>
        </div>

        <div class="bg-white p-4 sm:p-5 rounded-sm border border-zinc-200 shadow-xs">
          <div class="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
            Vyplněné kalkulačky
          </div>
          <div class="text-2xl sm:text-3xl font-black text-zinc-900">
            ${totalSubmissions.toLocaleString('cs-CZ')}
          </div>
          <div class="text-[11px] text-zinc-400 mt-1">
            ${totalQuizStarts > 0 ? `z ${totalQuizStarts.toLocaleString('cs-CZ')} spuštěných (${Math.round((totalSubmissions / totalQuizStarts) * 100)} %)` : 'dokončených průchodů'}
          </div>
        </div>

        <div class="bg-white p-4 sm:p-5 rounded-sm border border-zinc-200 shadow-xs">
          <div class="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
            Oblíbený ročník
          </div>
          <div class="text-2xl sm:text-3xl font-black text-zinc-900">
            ${getTopYear(submissionsByYear)}
          </div>
          <div class="text-[11px] text-zinc-400 mt-1">nejvíce vyplňovaný</div>
        </div>

        <div class="bg-white p-4 sm:p-5 rounded-sm border border-zinc-200 shadow-xs">
          <div class="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
            Poměr verzí
          </div>
          <div class="text-sm sm:text-base font-bold text-zinc-900 mt-1">
            ${Math.round((submissionsByMode.expanded / totalCompleted) * 100)} % rozšířená
          </div>
          <div class="text-[11px] text-zinc-400 mt-0.5">
            ${submissionsByMode.expanded} × 40 ot. / ${submissionsByMode.standard} × 15 ot.
          </div>
        </div>

      </div>

      <!-- Karta 2 & 3: Rozdělení dle ročníků a verzí -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        
        <!-- Rozdělení dle volebních roků -->
        <div class="bg-white p-5 rounded-sm border border-zinc-200 shadow-xs">
          <h2 class="text-sm font-bold text-zinc-900 mb-4 flex items-center justify-between">
            <span>Zájem o jednotlivé historické volby</span>
            <span class="text-xs font-normal text-zinc-500">${totalSubmissions} celkem</span>
          </h2>
          <div class="space-y-3">
            ${renderYearProgress(1920, submissionsByYear[1920] || 0, totalCompleted, '#2563eb')}
            ${renderYearProgress(1946, submissionsByYear[1946] || 0, totalCompleted, '#dc2626')}
            ${renderYearProgress(1990, submissionsByYear[1990] || 0, totalCompleted, '#059669')}
          </div>
        </div>

        <!-- Věkové rozložení -->
        <div class="bg-white p-5 rounded-sm border border-zinc-200 shadow-xs">
          <h2 class="text-sm font-bold text-zinc-900 mb-4 flex items-center justify-between">
            <span>Věková struktura účastníků</span>
            <span class="text-xs font-normal text-zinc-500">samostatně uvedeno</span>
          </h2>
          <div class="space-y-2.5">
            ${Object.entries(ageDistribution)
              .sort((a, b) => b[1] - a[1])
              .map(([age, count]) => {
                const pct = Math.round((count / totalCompleted) * 100);
                return `
                  <div>
                    <div class="flex justify-between text-xs mb-1">
                      <span class="font-medium text-zinc-700">${age}</span>
                      <span class="text-zinc-500 font-mono">${count} (${pct} %)</span>
                    </div>
                    <div class="w-full bg-zinc-100 rounded-xs h-2">
                      <div class="bg-zinc-800 h-2 rounded-xs" style="width: ${pct}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
            ${
              Object.keys(ageDistribution).length === 0
                ? '<p class="text-xs text-zinc-400 py-4 text-center">Zatím nebyly zaznamenány žádné věkové údaje.</p>'
                : ''
            }
          </div>
        </div>

      </div>

      <!-- Karta 4: Volební preference a historické korelace -->
      <div class="bg-white p-6 rounded-sm border border-zinc-200 shadow-xs mb-8">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="text-base font-bold text-zinc-900">
              Korelace: Volební preference vs. Vítězné historické strany
            </h2>
            <p class="text-xs text-zinc-500 mt-0.5">
              Zjistěte, které historické strany vycházely voličům dnešních politických stran.
            </p>
          </div>
        </div>

        <!-- Výběr současné strany -->
        <div class="flex flex-wrap gap-1.5 mb-6">
          ${correlationParties.map((partyName) => {
            const isSel = partyName === activeParty;
            return `
              <button
                type="button"
                onclick="window.calcSelectCorrelationParty('${partyName.replace(/'/g, "\\'")}')"
                class="px-2.5 py-1.5 rounded-sm text-xs font-semibold border transition-all cursor-pointer ${
                  isSel
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                    : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                }"
              >
                ${partyName}
              </button>
            `;
          }).join('')}
        </div>

        <!-- Výsledky korelací pro zvolenou stranu -->
        ${
          activeParty
            ? `
          <div class="bg-zinc-50 rounded-sm p-4 border border-zinc-200">
            <h3 class="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-3">
              Historická shoda pro voliče „${activeParty}“:
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              ${Object.entries(activeCorrelations)
                .sort((a, b) => b[1] - a[1])
                .map(([histParty, count]) => {
                  return `
                    <div class="bg-white p-3 rounded-sm border border-zinc-200 flex items-center justify-between">
                      <span class="text-xs font-bold text-zinc-900">${histParty}</span>
                      <span class="text-xs font-mono font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">
                        ${count} ×
                      </span>
                    </div>
                  `;
                })
                .join('')}
              ${
                Object.keys(activeCorrelations).length === 0
                  ? '<p class="text-xs text-zinc-400 col-span-3 text-center py-4">Pro tuto stranu zatím nebyl zaznamenán dostatek dat.</p>'
                  : ''
              }
            </div>
          </div>
        `
            : '<p class="text-xs text-zinc-400 py-6 text-center">Zatím nejsou k dispozici data pro výpočet korelací.</p>'
        }
      </div>

      <!-- Karta 5: Zpětná vazba od uživatelů -->
      <div class="bg-white rounded-sm border border-zinc-200 shadow-xs overflow-hidden mb-8">
        <div class="p-5 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-sm font-bold text-zinc-900">Zpětná vazba od uživatelů</h2>
              <span class="inline-flex items-center px-2 py-0.5 rounded-xs text-[11px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200">
                ${feedbacks.length} ${feedbacks.length === 1 ? 'zpráva' : feedbacks.length >= 2 && feedbacks.length <= 4 ? 'zprávy' : 'zpráv'}
              </span>
            </div>
            <p class="text-[11px] text-zinc-500 mt-0.5">Textové vzkazy z formuláře v horní liště seřazené od nejnovějších</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${
              state.firebaseAdminEmail
                ? `<span class="text-[11px] font-mono text-zinc-600 bg-zinc-50 border border-zinc-200 px-2.5 py-1 rounded-xs">Správce: ${escapeHtml(state.firebaseAdminEmail)}</span>`
                : `<button
                    type="button"
                    onclick="window.calcSignInAdminGoogle()"
                    class="px-3 py-1.5 rounded-sm bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Ověřit Google účet pro mazání
                  </button>`
            }
          </div>
        </div>

        ${
          state.feedbackActionError
            ? `
          <div class="px-5 py-3 bg-red-50 border-b border-red-200 text-red-800 text-xs flex items-start justify-between gap-3">
            <span>${escapeHtml(state.feedbackActionError)}</span>
            <button
              type="button"
              onclick="window.calcCancelDeleteFeedback()"
              class="text-red-700 hover:text-red-900 font-bold cursor-pointer shrink-0"
              aria-label="Zavřít chybu"
            >
              ✕
            </button>
          </div>
        `
            : ''
        }

        <div class="divide-y divide-zinc-200 max-h-[480px] overflow-y-auto">
          ${feedbacks
            .map((fb) => {
              const dateStr = fb.timestamp
                ? new Date(fb.timestamp).toLocaleString('cs-CZ', {
                    day: 'numeric',
                    month: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Čas neznámý';
              const safeId = escapeHtml(fb.id).replace(/'/g, "\\'");
              const isConfirming = state.confirmDeleteFeedbackId === fb.id;
              const isDeleting = state.deletingFeedbackId === fb.id;

              return `
                <div class="p-4 sm:p-5 hover:bg-zinc-50 transition-colors">
                  <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                      ${
                        fb.electionId
                          ? `<span class="px-2 py-0.5 rounded-xs bg-zinc-900 text-white text-[10px] font-bold font-mono">Volby ${fb.electionId}</span>`
                          : `<span class="px-2 py-0.5 rounded-xs bg-zinc-100 text-zinc-600 text-[10px] font-medium border border-zinc-200">Úvodní stránka</span>`
                      }
                      ${
                        fb.calculatorLength
                          ? `<span class="px-2 py-0.5 rounded-xs bg-zinc-100 text-zinc-700 text-[10px] font-semibold border border-zinc-200">${escapeHtml(fb.calculatorLength)} verze</span>`
                          : ''
                      }
                    </div>
                    <div class="flex items-center gap-2.5">
                      <span class="text-[11px] text-zinc-400 font-mono">${dateStr}</span>
                      ${
                        isDeleting
                          ? `<span class="px-2 py-0.5 rounded-xs bg-zinc-100 text-zinc-500 text-[11px] font-semibold border border-zinc-200">Mažu…</span>`
                          : isConfirming
                            ? `<div class="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onclick="window.calcConfirmDeleteFeedback('${safeId}')"
                                  class="px-2.5 py-0.5 rounded-xs bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Potvrdit smazání
                                </button>
                                <button
                                  type="button"
                                  onclick="window.calcCancelDeleteFeedback()"
                                  class="px-2 py-0.5 rounded-xs bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-300 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Zrušit
                                </button>
                              </div>`
                            : `<button
                                type="button"
                                onclick="window.calcRequestDeleteFeedback('${safeId}')"
                                title="Smazat tuto zpětnou vazbu"
                                class="px-2 py-0.5 rounded-xs bg-white hover:bg-red-50 text-zinc-500 hover:text-red-700 border border-zinc-200 hover:border-red-200 text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <svg class="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Smazat</span>
                              </button>`
                      }
                    </div>
                  </div>
                  <p class="text-xs sm:text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap">${escapeHtml(fb.text)}</p>
                </div>
              `;
            })
            .join('')}
          ${
            feedbacks.length === 0
              ? '<div class="px-4 py-8 text-center text-xs text-zinc-400">Zatím nepřišla žádná textová zpětná vazba.</div>'
              : ''
          }
        </div>
      </div>

      <!-- Karta 6: Denní přehled návštěvnosti -->
      <div class="bg-white rounded-sm border border-zinc-200 shadow-xs overflow-hidden mb-8">
        <div class="p-5 border-b border-zinc-200">
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-bold text-zinc-900">Denní přehled návštěvnosti (site_metrics)</h2>
            <span class="inline-flex items-center px-2 py-0.5 rounded-xs text-[11px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200">
              ${dailyMetrics.length} dnů
            </span>
          </div>
          <p class="text-[11px] text-zinc-500 mt-0.5">
            Počítá 1 zobrazení na záložku prohlížeče a den (bez návštěv správce a botů). Jeden uživatel může v jedné relaci dokončit i více voleb.
          </p>
        </div>

        <div class="overflow-x-auto max-h-[320px] overflow-y-auto">
          <table class="w-full text-left text-xs text-zinc-700">
            <thead class="bg-zinc-50 sticky top-0 z-10 text-[11px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th class="px-4 py-2.5">Datum</th>
                <th class="px-4 py-2.5">Zobrazení (relace)</th>
                <th class="px-4 py-2.5">Unikátní prohlížeče</th>
                <th class="px-4 py-2.5">Spuštěno kvízů</th>
                <th class="px-4 py-2.5">Dokončeno kvízů</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200">
              ${dailyMetrics
                .map((m) => `
                  <tr class="hover:bg-zinc-50 transition-colors">
                    <td class="px-4 py-2 font-mono font-bold text-zinc-900">${m.date}</td>
                    <td class="px-4 py-2 font-mono">${m.pageViews}</td>
                    <td class="px-4 py-2 font-mono text-zinc-500">${m.uniqueVisitors && m.uniqueVisitors > 0 ? m.uniqueVisitors : '–'}</td>
                    <td class="px-4 py-2 font-mono">${m.quizStarts || 0}</td>
                    <td class="px-4 py-2 font-mono font-semibold text-emerald-700">${m.quizCompletions || 0}</td>
                  </tr>
                `)
                .join('')}
              ${
                dailyMetrics.length === 0
                  ? '<tr><td colspan="5" class="px-4 py-6 text-center text-zinc-400">Zatím nejsou zaznamenány žádné denní metriky.</td></tr>'
                  : ''
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Karta 7: Všechna anonymní dokončení -->
      <div class="bg-white rounded-sm border border-zinc-200 shadow-xs overflow-hidden mb-8">
        <div class="p-5 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-sm font-bold text-zinc-900">Všechna anonymní dokončení kalkulačky</h2>
              <span class="inline-flex items-center px-2 py-0.5 rounded-xs text-[11px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200">
                ${recentSubmissions.length} záznamů
              </span>
            </div>
            <p class="text-[11px] text-zinc-500 mt-0.5">Zobrazeny všechny záznamy z databáze seřazené od nejnovějších</p>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              onclick="window.calcExportCSV()"
              class="px-3 py-1.5 rounded-sm bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Stáhnout vše (CSV)</span>
            </button>
          </div>
        </div>

        <div class="overflow-x-auto max-h-[640px] overflow-y-auto">
          <table class="w-full text-left text-xs text-zinc-700">
            <thead class="bg-zinc-50 sticky top-0 z-10 text-[11px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200 shadow-2xs">
              <tr>
                <th class="px-4 py-2.5 w-12 text-zinc-400">#</th>
                <th class="px-4 py-2.5">Čas</th>
                <th class="px-4 py-2.5">Rok</th>
                <th class="px-4 py-2.5">Verze</th>
                <th class="px-4 py-2.5">Vítězná strana</th>
                <th class="px-4 py-2.5">Shoda</th>
                <th class="px-4 py-2.5">Věk</th>
                <th class="px-4 py-2.5">Preference</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200">
              ${recentSubmissions.map((s, idx) => {
                const dateStr = s.createdAt
                  ? new Date(s.createdAt).toLocaleDateString('cs-CZ', {
                      day: 'numeric',
                      month: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : 'Neznámý';
                return `
                  <tr class="hover:bg-zinc-50 transition-colors">
                    <td class="px-4 py-2 text-zinc-400 font-mono text-[11px]">${idx + 1}</td>
                    <td class="px-4 py-2 text-zinc-500 whitespace-nowrap">${dateStr}</td>
                    <td class="px-4 py-2 font-bold text-zinc-900">${s.year}</td>
                    <td class="px-4 py-2 text-zinc-500">${s.mode === 'expanded' ? 'Rozšířená (40)' : 'Základní (15)'}</td>
                    <td class="px-4 py-2 font-bold text-zinc-900">${s.topPartyId.toUpperCase()}</td>
                    <td class="px-4 py-2 font-mono font-bold text-emerald-700">${s.topPartyMatch} %</td>
                    <td class="px-4 py-2 text-zinc-600">${escapeHtml(s.ageGroup)}</td>
                    <td class="px-4 py-2 text-zinc-600">${escapeHtml(s.votedParty2021)}</td>
                  </tr>
                `;
              }).join('')}
              ${
                recentSubmissions.length === 0
                  ? '<tr><td colspan="8" class="px-4 py-8 text-center text-zinc-400">Zatím nebyly zaznamenány žádné dokončené kalkulačky.</td></tr>'
                  : ''
              }
            </tbody>
          </table>
        </div>
        ${
          recentSubmissions.length > 0
            ? `<div class="p-3 bg-zinc-50 border-t border-zinc-200 text-center text-xs text-zinc-500 font-medium">
                Celkem zobrazeno <strong>${recentSubmissions.length}</strong> vyplněných kalkulaček.
              </div>`
            : ''
        }
      </div>

    </div>
  `;
}

function getTopYear(submissionsByYear: Record<number, number>): string {
  const entries = Object.entries(submissionsByYear);
  if (entries.length === 0) return '–';
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][1] > 0 ? entries[0][0] : '–';
}

function renderYearProgress(
  year: number,
  count: number,
  total: number,
  colorHex: string
): string {
  const pct = Math.round((count / total) * 100);
  return `
    <div>
      <div class="flex justify-between text-xs mb-1">
        <span class="font-bold text-zinc-800">Volby ${year}</span>
        <span class="text-zinc-500 font-mono">${count} vyplnění (${pct} %)</span>
      </div>
      <div class="w-full bg-zinc-100 rounded-xs h-2">
        <div class="h-2 rounded-xs" style="width: ${pct}%; background-color: ${colorHex}"></div>
      </div>
    </div>
  `;
}

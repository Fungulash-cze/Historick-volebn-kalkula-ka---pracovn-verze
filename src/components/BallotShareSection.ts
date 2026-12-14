import { ElectionYear, PartyScore } from '../types.ts';

export interface BallotShareState {
  previewDataUrl: string | null;
  isGenerating: boolean;
  isModalOpen: boolean;
}

function renderCardPreviewFrame(year: ElectionYear, shareState: BallotShareState): string {
  if (shareState.previewDataUrl) {
    return `
      <img
        src="${shareState.previewDataUrl}"
        alt="Karta výsledku – Volby ${year}"
        class="w-full h-auto block border border-zinc-200 bg-white shadow-xs"
      />
    `;
  }

  return `
    <div class="w-full aspect-square flex flex-col items-center justify-center bg-zinc-50 border border-zinc-200 text-zinc-500 p-6 text-center">
      <div class="w-7 h-7 border-2 border-zinc-300 border-t-zinc-900 rounded-full animate-spin mb-3"></div>
      <span class="text-xs font-medium text-zinc-600">Připravuji kartu výsledku…</span>
    </div>
  `;
}

/**
 * Samostatná sekce na konci výsledků kalkulačky se živým náhledem karty ke stažení a sdílení.
 */
export function renderInlineShareCardSection(
  year: ElectionYear,
  scores: PartyScore[],
  shareState: BallotShareState
): string {
  if (!scores || scores.length === 0) return '';

  return `
    <section
      id="result-share-card"
      class="bg-white rounded-sm border border-zinc-300 p-6 sm:p-8 mb-8"
      aria-labelledby="share-card-heading"
    >
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
        <!-- Náhled vygenerované 1:1 karty -->
        <div class="md:col-span-6">
          <div class="max-w-[360px] mx-auto">
            ${renderCardPreviewFrame(year, shareState)}
          </div>
        </div>

        <!-- Ovládací panel ke stažení a odeslání -->
        <div class="md:col-span-6 flex flex-col justify-center">
          <div class="text-[11px] font-mono font-semibold uppercase tracking-widest text-zinc-500 mb-2">
            Karta ke sdílení · Volby ${year}
          </div>
          <h3
            id="share-card-heading"
            class="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight mb-2"
            style="font-family: var(--font-serif);"
          >
            Sdílejte svůj výsledek
          </h3>
          <p class="text-xs sm:text-sm text-zinc-600 leading-relaxed mb-6">
            Stáhněte si čistý obrázek se svou nejvyšší i nejnižší shodou a pošlete ho dál.
          </p>

          <div class="space-y-2.5">
            <button
              type="button"
              onclick="window.calcDownloadBallot()"
              class="w-full px-5 py-3 rounded-sm bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs sm:text-sm tracking-tight transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.99]"
            >
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Stáhnout kartu (PNG)</span>
            </button>

            <div class="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onclick="window.calcShareBallot()"
                class="px-4 py-2.5 rounded-sm bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-300 font-semibold text-xs tracking-tight transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.99]"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <span>Sdílet</span>
              </button>

              <button
                type="button"
                onclick="window.calcCopyBallotImage()"
                class="px-4 py-2.5 rounded-sm bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-300 font-semibold text-xs tracking-tight transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.99]"
              >
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Kopírovat obrázek</span>
              </button>
            </div>
          </div>

          <div class="mt-4 pt-4 border-t border-zinc-200 flex items-center justify-between gap-3">
            <span class="text-[11px] font-mono text-zinc-500">1080 × 1080 px · PNG</span>
            <button
              type="button"
              onclick="window.calcShareResult()"
              class="text-xs font-medium text-zinc-600 hover:text-zinc-900 underline underline-offset-4 transition-colors cursor-pointer"
            >
              Kopírovat jako text
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Modální okno pro rychlé sdílení po kliknutí na tlačítko "Sdílet výsledek" v horní části výsledků.
 */
export function renderBallotShareSection(
  year: ElectionYear,
  _quizMode: 'standard' | 'expanded',
  scores: PartyScore[],
  shareState: BallotShareState
): string {
  if (!shareState.isModalOpen || !scores || scores.length === 0) return '';

  return `
    <div
      id="ballot-share-modal-backdrop"
      class="fixed inset-0 z-50 bg-zinc-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn overflow-y-auto"
      onclick="if (event.target.id === 'ballot-share-modal-backdrop') window.calcCloseBallotModal();"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        class="bg-white rounded-sm border border-zinc-300 shadow-2xl w-full max-w-[460px] p-5 sm:p-6 relative my-auto animate-fadeIn"
        onclick="event.stopPropagation();"
      >
        <div class="flex items-start justify-between gap-4 pb-4 border-b border-zinc-200 mb-5">
          <div>
            <div class="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mb-0.5">
              Volby ${year}
            </div>
            <h3
              id="share-modal-title"
              class="text-xl font-bold text-zinc-900 tracking-tight"
              style="font-family: var(--font-serif);"
            >
              Sdílet výsledek
            </h3>
          </div>
          <button
            type="button"
            onclick="window.calcCloseBallotModal()"
            aria-label="Zavřít okno"
            class="w-8 h-8 rounded-sm border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 hover:text-zinc-900 flex items-center justify-center text-sm font-bold transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        <div class="w-full max-w-[360px] mx-auto mb-5">
          ${renderCardPreviewFrame(year, shareState)}
        </div>

        <div class="space-y-2.5">
          <button
            type="button"
            onclick="window.calcDownloadBallot()"
            class="w-full px-4 py-3 rounded-sm bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs sm:text-sm tracking-tight transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.99]"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Stáhnout kartu (PNG)</span>
          </button>

          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onclick="window.calcShareBallot()"
              class="px-4 py-2.5 rounded-sm bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-300 font-semibold text-xs tracking-tight transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.99]"
            >
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              <span>Sdílet</span>
            </button>

            <button
              type="button"
              onclick="window.calcCopyBallotImage()"
              class="px-4 py-2.5 rounded-sm bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-300 font-semibold text-xs tracking-tight transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.99]"
            >
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>Kopírovat</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

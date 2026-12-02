// Trellis & Trowel v3 — Botanical HUD controller:
// Welcome/How-to-Play intro dialog, Day 1 guided checklist strip, 4-Season Calendar,
// Watering Can gauge, 12-Crop Seed Pouch & Harvest Basket, Bed Inspector with rotation & hover hints,
// separate Music/SFX controls, and native <dialog> Dusk Ledger & Courtyard Upgrades.

import { GARDEN_UPGRADES, TERRACE_BEDS, TOOLS, WORLD } from './config.js';
import { CROP_BY_ID, CROPS, isCropInSeason, STAGE_LABELS } from './crops.js';
import { getCropMarketPrice, getSeasonCalendarStrip } from './calendar.js';
import { describeFertility, describeMoisture, getNeighborSynergies } from './soil.js';
import { BOTANICAL_FAMILIES } from './rotation.js';

/** Crisp original inline SVG botanical icons for tools, weather, and crops (zero external files). */
export function iconSvg(kind) {
  switch (kind) {
    case 'water':
      return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 12h11v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12Z" fill="#d47835" stroke="#6f3812" stroke-width="1.6"/><path d="M8 12V8.5a3.5 3.5 0 0 1 7 0V12" fill="none" stroke="#854518" stroke-width="2"/><path d="M5 14.5C2 14.5 2 21 5 21" fill="none" stroke="#854518" stroke-width="2"/><path d="M16 19l7-8" stroke="#c86e2d" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="24" cy="10" rx="2.4" ry="3.2" transform="rotate(-35 24 10)" fill="#e8b84c" stroke="#7d5014" stroke-width="1.2"/><circle cx="25.5" cy="15.5" r="1.4" fill="#5eb7ef"/><circle cx="23.5" cy="18.5" r="1.3" fill="#5eb7ef"/></svg>`;
    case 'harvest':
      return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M7 21L21 7M12 21l9-9" stroke="#75848a" stroke-width="2.4" stroke-linecap="round"/><circle cx="7" cy="21" r="3.2" fill="none" stroke="#b84e34" stroke-width="2"/><circle cx="12.5" cy="21" r="3.2" fill="none" stroke="#b84e34" stroke-width="2"/></svg>`;
    case 'compost':
      return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 21c2-7 16-7 18 0Z" fill="#684324" stroke="#3f2713" stroke-width="1.5"/><path d="M14 15V8" stroke="#4f8e42" stroke-width="2" stroke-linecap="round"/><ellipse cx="10.5" cy="9.5" rx="3.8" ry="2.1" transform="rotate(-25 10.5 9.5)" fill="#6cb352"/><ellipse cx="17.5" cy="9.5" rx="3.8" ry="2.1" transform="rotate(25 17.5 9.5)" fill="#529a44"/></svg>`;
    case 'mulch':
      return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 20l8-9 4 5 8-8" fill="none" stroke="#cfa142" stroke-width="2.6" stroke-linecap="round"/><path d="M6 23l16-4M7 14l14 7" stroke="#e4bc5d" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    case 'sun':
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="4.2" fill="#e8a427"/><g stroke="#d88d1a" stroke-width="1.5" stroke-linecap="round"><line x1="10" y1="2" x2="10" y2="4.2"/><line x1="10" y1="15.8" x2="10" y2="18"/><line x1="2" y1="10" x2="4.2" y2="10"/><line x1="15.8" y1="10" x2="18" y2="10"/><line x1="4.4" y1="4.4" x2="6" y2="6"/><line x1="14" y1="14" x2="15.6" y2="15.6"/><line x1="15.6" y1="4.4" x2="14" y2="6"/><line x1="6" y1="14" x2="4.4" y2="15.6"/></g></svg>`;
    case 'rain':
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 11.5h9.5a3 3 0 0 0 .3-6 4.2 4.2 0 0 0-8-1A3.2 3.2 0 0 0 5.5 11.5Z" fill="#7da5be"/><path d="M7 14l-1 3M10.5 14l-1 3M14 14l-1 3" stroke="#3a8fc7" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    case 'wind':
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8h9.5a2 2 0 1 0-1.6-3.2M3 12h12a2 2 0 1 1-1.6 3.2M4 15.5h5.5" fill="none" stroke="#6f8b7a" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    case 'heat':
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="9" r="4.8" fill="#df6b24"/><path d="M4 16.5c2-1.5 4 1.5 6 0s4 1.5 6 0" fill="none" stroke="#c9541c" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    case 'frost':
      return `<svg viewBox="0 0 20 20" aria-hidden="true"><g stroke="#5094c4" stroke-width="1.5" stroke-linecap="round"><line x1="10" y1="2.5" x2="10" y2="17.5"/><line x1="2.5" y1="10" x2="17.5" y2="10"/><line x1="4.7" y1="4.7" x2="15.3" y2="15.3"/><line x1="15.3" y1="4.7" x2="4.7" y2="15.3"/></g></svg>`;
    case 'radish':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9c-2-4-5-5-6-3s3 4 6 3c3 1 7-1 6-3s-4-1-6 3Z" fill="#4f9946"/><circle cx="12" cy="14.5" r="5.5" fill="#d93247"/><path d="M9.8 18.4c1.2 1.8 3.2 1.8 4.4 0" fill="#f7e6e8"/></svg>`;
    case 'carrot':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8l-3-5m3 5V2.5M12 8l3-5" stroke="#478e43" stroke-width="2" stroke-linecap="round"/><path d="M7.5 9.5C9.5 7.8 14.5 7.8 16.5 9.5L12 21.5Z" fill="#e87922"/></svg>`;
    case 'snappea':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V4" stroke="#b58d4c" stroke-width="1.8" stroke-linecap="round"/><path d="M12 16C7.5 14.5 6.2 10.5 7.8 7.5c2.2 1.2 4.2 4.4 4.2 8.5Z" fill="#4da644" stroke="#2c6326" stroke-width="1"/><path d="M12 13.5c4.2-1 5.6-4.5 4.4-7.2-2.2 1-4.4 3.6-4.4 7.2Z" fill="#63be52" stroke="#2c6326" stroke-width="1"/><circle cx="8.6" cy="11.2" r="1.2" fill="#c7ee9e"/><circle cx="15.1" cy="9.4" r="1.1" fill="#c7ee9e"/></svg>`;
    case 'marigold':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.8" fill="#df7216"/><circle cx="12" cy="12" r="4.8" fill="#f5aa1e"/><circle cx="12" cy="12" r="2.5" fill="#ffe470"/></svg>`;
    case 'strawberry':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C6.5 16 6.2 8.5 12 9.2c5.8-.7 5.5 6.8 0 11.3Z" fill="#d82840"/><path d="M8.5 8.5c1.8 1.5 5.2 1.5 7 0-1.2-2-5.8-2-7 0Z" fill="#469145"/><circle cx="10.2" cy="12.5" r=".7" fill="#ffe68a"/><circle cx="13.8" cy="12.5" r=".7" fill="#ffe68a"/><circle cx="12" cy="15.5" r=".7" fill="#ffe68a"/></svg>`;
    case 'tomato':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="6.8" fill="#d43025"/><path d="M12 6.5l-2.4 2.8 2.4-1 2.4 1Z" fill="#3a843d"/><circle cx="9.6" cy="11.5" r="1.4" fill="rgba(255,255,255,0.42)"/></svg>`;
    case 'sunflower':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-7" stroke="#457e39" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="10.2" r="7.2" fill="#e59a16"/><circle cx="12" cy="10.2" r="5.6" fill="#ffd23a"/><circle cx="12" cy="10.2" r="3.4" fill="#5b341a"/><circle cx="11" cy="9.4" r=".7" fill="#8b5930"/><circle cx="13.1" cy="10.8" r=".7" fill="#8b5930"/></svg>`;
    case 'lavender':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9M8 20l1.5-8M16 20l-1.5-8" stroke="#5b846b" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="12" cy="6.5" rx="2.3" ry="3.5" fill="#8256c4"/><ellipse cx="9" cy="10" rx="2" ry="3" fill="#a680e6"/><ellipse cx="15" cy="10" rx="2" ry="3" fill="#9a72db"/></svg>`;
    case 'moonmelon':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13.5" rx="7.6" ry="6.2" fill="#dfc053" stroke="#997926" stroke-width="1.3"/><path d="M9 7.8c1 3.8 1 7.6 0 11.4M15 7.8c-1 3.8-1 7.6 0 11.4" stroke="#b39233" stroke-width="1.1" fill="none"/><path d="M12 7.3c1-2.5 3-2.5 4-1.5" stroke="#4f8842" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
    case 'pumpkin':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8.5" cy="14" rx="4.5" ry="6" fill="#d15c18"/><ellipse cx="15.5" cy="14" rx="4.5" ry="6" fill="#d15c18"/><ellipse cx="12" cy="14" rx="4.8" ry="6.4" fill="#ef8024"/><path d="M12 7.6c.4-2.5 1.8-3.4 3.2-2.6" stroke="#4e702e" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
    case 'frostkale':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="6.8" fill="#276e5c" stroke="#1b4d40" stroke-width="1.2"/><circle cx="9" cy="11" r="3.4" fill="#3a8f77"/><circle cx="15" cy="11.5" r="3.3" fill="#33856e"/><circle cx="12" cy="14.5" r="3.5" fill="#46a38a"/><path d="M8.5 12.5l3.5 1.5 3.5-1.5" stroke="#b5ebe0" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>`;
    case 'saffron':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-7" stroke="#477559" stroke-width="1.8" stroke-linecap="round"/><path d="M12 15C7.2 13 6.4 7.5 9 5.5c1.5 2 2.4 4.5 3 9.5Z" fill="#8947c7"/><path d="M12 15c4.8-2 5.6-7.5 3-9.5-1.5 2-2.4 4.5-3 9.5Z" fill="#a263dc"/><path d="M12 15C10.2 10.5 10.6 6 12 4c1.4 2 1.8 6.5 0 11Z" fill="#b782eb"/><path d="M12 12l-2-4.5M12 12V6.5M12 12l2-4.5" stroke="#ee452b" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    default:
      return '';
  }
}

export class GardenHud {
  constructor(handlers) {
    this.handlers = handlers;
    this.els = {
      coins: document.getElementById('hud-coins'),
      energy: document.getElementById('hud-energy'),
      seasonTitle: document.getElementById('hud-season-title'),
      calendarStrip: document.getElementById('hud-calendar-strip'),
      demandPill: document.getElementById('hud-demand-pill'),
      contractChip: document.getElementById('hud-contract-chip'),
      toolsList: document.getElementById('hud-tools'),
      seedsList: document.getElementById('hud-seeds'),
      harvestList: document.getElementById('hud-harvests'),
      sellAllBtn: document.getElementById('btn-sell-all'),
      inspector: document.getElementById('bed-inspector'),
      dawnBanner: document.getElementById('dawn-banner'),
      guideStrip: document.getElementById('guide-strip'),
      introDialog: document.getElementById('intro-dialog'),
      ledgerDialog: document.getElementById('ledger-dialog'),
      ledgerContent: document.getElementById('ledger-content'),
      guideBtn: document.getElementById('btn-guide'),
      musicBtn: document.getElementById('btn-music'),
      muteBtn: document.getElementById('btn-mute'),
      endDayBtn: document.getElementById('btn-end-day'),
      stallBtn: document.getElementById('btn-stall'),
      statusRegion: document.getElementById('status'),
    };
    this.lastRenderKey = '';
    this.installStaticListeners();
  }

  installStaticListeners() {
    this.els.guideBtn.addEventListener('click', () => this.handlers.onOpenGuide());
    this.els.endDayBtn.addEventListener('click', () => this.handlers.onOpenLedger());
    this.els.stallBtn.addEventListener('click', () => this.handlers.onOpenLedger());

    this.els.musicBtn.addEventListener('click', () => {
      const musicMuted = this.handlers.onToggleMusic();
      this.els.musicBtn.textContent = musicMuted ? '♫ Off' : '♫ Music';
      this.els.musicBtn.setAttribute('aria-pressed', String(musicMuted));
    });

    this.els.muteBtn.addEventListener('click', () => {
      const muted = this.handlers.onToggleMute();
      this.els.muteBtn.textContent = muted ? 'SFX Off' : 'SFX On';
      this.els.muteBtn.setAttribute('aria-pressed', String(muted));
    });

    this.els.sellAllBtn.addEventListener('click', () => this.handlers.onSellAll());
    this.els.contractChip.addEventListener('click', () => this.handlers.onFulfillContract());

    // Progressive-enhancement click-outside fallback when <dialog closedby="any"> is unsupported
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      for (const dialog of [this.els.introDialog, this.els.ledgerDialog]) {
        const outside = (e) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e)) dialog.close('dismiss');
        });
      }
    }

    this.els.introDialog.addEventListener('close', () => {
      const val = this.els.introDialog.returnValue;
      this.els.introDialog.returnValue = '';
      if (val === 'programmatic') return;
      const startQuiet = val === 'start-quiet';
      this.handlers.onStartFromIntro({ withMusic: !startQuiet });
      if (startQuiet) {
        this.els.musicBtn.textContent = '♫ Off';
        this.els.musicBtn.setAttribute('aria-pressed', 'true');
      }
    });

    this.els.ledgerDialog.addEventListener('close', () => {
      const val = this.els.ledgerDialog.returnValue;
      this.els.ledgerDialog.returnValue = '';
      if (val === 'programmatic') return;
      if (val === 'next-dawn') {
        this.handlers.onAdvanceDawn();
      } else {
        this.handlers.onCloseLedger();
      }
    });
  }

  announce(message) {
    if (this.els.statusRegion) this.els.statusRegion.textContent = message;
  }

  sync(world) {
    const hoverKey = world.hoveredPlot ? `${world.hoveredPlot.bed}:${world.hoveredPlot.col}` : 'none';
    const selKey = world.selectedPlot ? `${world.selectedPlot.bed}:${world.selectedPlot.col}` : 'none';
    const harvestSig = CROPS.map((c) => `${c.id}:${world.getHarvestTotal(c.id)}`).join(',');
    const seedSig = CROPS.map((c) => `${c.id}:${world.seeds[c.id] ?? 0}`).join(',');
    const upgSig = Object.values(world.upgrades).map((v) => (v ? '1' : '0')).join('');
    const guideSig = `${world.guide.visible}:${Object.values(world.guide.steps).map((v) => (v ? '1' : '0')).join('')}`;
    const plotTarget = world.hoveredPlot ?? world.selectedPlot;
    const pObj = plotTarget ? world.getPlot(plotTarget.bed, plotTarget.col) : null;
    const plotSig = pObj
      ? `${pObj.moisture}:${pObj.fertility}:${pObj.mulched}:${pObj.lastFamily ?? '-'}:${pObj.weed ?? '-'}:${pObj.crop?.id ?? '-'}:${pObj.crop?.stage ?? -1}:${pObj.crop?.wilted ?? false}:${pObj.crop?.rotatedBonus ?? false}`
      : 'empty';

    const key = [
      world.day,
      world.coins,
      world.energy,
      world.waterCan,
      world.waterCanMax,
      world.activeTool,
      world.phase,
      world.supplies.compost,
      world.supplies.mulch,
      world.completedContracts.size,
      upgSig,
      guideSig,
      hoverKey,
      selKey,
      plotSig,
      harvestSig,
      seedSig,
      world.dawnBanner ? 'banner' : 'nobanner',
    ].join('|');

    if (key === this.lastRenderKey) return;
    this.lastRenderKey = key;

    document.documentElement.dataset.season = world.season.id;
    this.els.coins.textContent = `${world.coins}g`;
    this.els.energy.textContent = `${world.energy}/${world.maxEnergy}`;

    this.renderCalendar(world);
    this.renderContract(world);
    this.renderDemand(world);
    this.renderTools(world);
    this.renderSeeds(world);
    this.renderHarvests(world);
    this.renderInspector(world);
    this.renderGuideStrip(world);
    this.renderBanner(world);
    this.syncDialogs(world);
  }

  renderCalendar(world) {
    const { season, days } = getSeasonCalendarStrip(world.day);
    this.els.seasonTitle.innerHTML = `<span class="season-name">${season.name}</span><span class="season-day">Day ${world.day} / ${WORLD.maxDays}</span>`;
    this.els.calendarStrip.innerHTML = days
      .map(
        (d) => `
          <div class="cal-day ${d.isToday ? 'is-today' : ''} ${d.isPast ? 'is-past' : ''} ${d.isFestival ? 'is-festival' : ''}">
            <span class="cal-num">D${d.day}</span>
            <span class="cal-icon">${iconSvg(d.weather.icon)}</span>
            <span class="cal-label">${d.event ? d.event.split(' ')[0] : d.weather.short}</span>
          </div>`,
      )
      .join('');
  }

  renderDemand(world) {
    const entry = world.schedule;
    const names = entry.demand.slice(0, 2).map((id) => CROP_BY_ID[id]?.shortName ?? id).join(' & ');
    const pct = Math.round((entry.demandMult - 1) * 100);
    this.els.demandPill.textContent = `Market +${pct}%: ${names}`;
  }

  renderContract(world) {
    const contract = world.getActiveContract();
    if (!contract) return;
    const done = world.completedContracts.has(contract.id);
    const ready = world.canFulfillContract(contract);
    const reqText = contract.requirements
      .map((r) => `${CROP_BY_ID[r.cropId].shortName} ${Math.min(r.count, world.getHarvestTotal(r.cropId))}/${r.count}`)
      .join(' · ');

    this.els.contractChip.classList.toggle('is-ready', ready);
    this.els.contractChip.classList.toggle('is-done', done);
    this.els.contractChip.disabled = !ready;
    this.els.contractChip.innerHTML = done
      ? `<span class="contract-tag">Order Filled</span><span>${contract.title} ✓</span>`
      : `<span class="contract-tag">${ready ? 'Deliver Order!' : `Due D${contract.dueDay}`}</span><span>${reqText} (+${contract.bonusCoins}g)</span>`;
  }

  renderTools(world) {
    this.els.toolsList.innerHTML = TOOLS.map((tool) => {
      const active = world.activeTool === tool.id;
      let badge = '';
      let extra = '';
      if (tool.id === 'water') {
        const pct = Math.round((world.waterCan / world.waterCanMax) * 100);
        badge = `${world.waterCan}/${world.waterCanMax}`;
        extra = `<span class="can-bar"><span style="width:${pct}%"></span></span>`;
      } else if (tool.id === 'compost') {
        badge = `×${world.supplies.compost}`;
      } else if (tool.id === 'mulch') {
        badge = `×${world.supplies.mulch}`;
      }
      return `
        <button type="button" class="dock-btn tool-btn ${active ? 'is-active' : ''}" data-tool="${tool.id}" aria-pressed="${active}">
          <span class="dock-key">${tool.key}</span>
          <span class="dock-icon">${iconSvg(tool.id)}</span>
          <span class="dock-name">${tool.name.split(' ')[0]}</span>
          ${badge ? `<span class="dock-badge">${badge}</span>` : ''}
          ${extra}
        </button>`;
    }).join('');

    for (const btn of this.els.toolsList.querySelectorAll('button[data-tool]')) {
      btn.addEventListener('click', () => this.handlers.onSelectTool(btn.dataset.tool));
    }
  }

  renderSeeds(world) {
    const seasonId = world.season.id;
    this.els.seedsList.innerHTML = CROPS.map((crop) => {
      const count = world.seeds[crop.id] ?? 0;
      const toolId = `seed:${crop.id}`;
      const active = world.activeTool === toolId;
      const inSeason = isCropInSeason(crop.id, seasonId);
      const regrow = crop.regrowDays > 0 ? '↺' : '';
      return `
        <button type="button" class="dock-btn seed-btn ${active ? 'is-active' : ''} ${count === 0 ? 'is-empty' : ''} ${inSeason ? 'in-season' : 'off-season'}" data-seed="${crop.id}" aria-pressed="${active}">
          <span class="dock-key">${crop.key}</span>
          <span class="dock-icon">${iconSvg(crop.id)}</span>
          <span class="dock-name">${crop.shortName}</span>
          <span class="seed-meta">${crop.daysToMature}d${regrow}</span>
          <span class="dock-count">×${count}</span>
        </button>`;
    }).join('');

    for (const btn of this.els.seedsList.querySelectorAll('button[data-seed]')) {
      btn.addEventListener('click', () => this.handlers.onSelectTool(`seed:${btn.dataset.seed}`));
    }
  }

  renderHarvests(world) {
    let totalValue = 0;
    const items = [];
    for (const crop of CROPS) {
      const bucket = world.harvests[crop.id];
      const count = bucket.standard + bucket.silver + bucket.gold;
      if (count <= 0) continue;
      const val =
        bucket.standard * getCropMarketPrice(crop.id, world.day, 'standard') +
        bucket.silver * getCropMarketPrice(crop.id, world.day, 'silver') +
        bucket.gold * getCropMarketPrice(crop.id, world.day, 'gold');
      totalValue += val;
      const star = bucket.gold > 0 ? '★' : bucket.silver > 0 ? '✦' : '';
      items.push(`
        <button type="button" class="harvest-pill" data-sell="${crop.id}" aria-label="Sell ${count} ${crop.name} for ${val} coins">
          <span class="harvest-icon">${iconSvg(crop.id)}</span>
          <span class="harvest-count">${star}×${count}</span>
          <span class="harvest-val">${val}g</span>
        </button>`);
    }

    this.els.harvestList.innerHTML =
      items.length > 0
        ? items.join('')
        : '<span class="harvest-empty">Basket ready for ripe crops</span>';

    this.els.sellAllBtn.disabled = totalValue === 0;
    this.els.sellAllBtn.textContent = totalValue > 0 ? `Sell Basket (+${totalValue}g)` : 'Basket Empty';

    for (const btn of this.els.harvestList.querySelectorAll('button[data-sell]')) {
      btn.addEventListener('click', () => this.handlers.onSellCrop(btn.dataset.sell));
    }
  }

  renderInspector(world) {
    if (world.phase !== 'play' || world.dawnBanner) {
      this.els.inspector.hidden = true;
      return;
    }
    const target = world.hoveredPlot ?? world.selectedPlot;
    if (!target) {
      this.els.inspector.hidden = true;
      return;
    }
    const plot = world.getPlot(target.bed, target.col);
    const bed = TERRACE_BEDS[target.bed];
    if (!plot || !bed) return;

    const moist = describeMoisture(plot.moisture);
    const fert = describeFertility(plot.fertility);
    const syn = getNeighborSynergies(world.plots, target.bed, target.col);
    const tags = [];
    if (plot.mulched) tags.push('Straw Mulch');
    if (plot.crop?.rotatedBonus) tags.push('Rotated +20%');
    else if (!plot.crop && plot.lastFamily) {
      tags.push(`Prev ${BOTANICAL_FAMILIES[plot.lastFamily]?.badge ?? plot.lastFamily} · Rotate +20%`);
    }
    if (syn.hasPollinator) tags.push('Pollinator +25%');
    if (syn.hasSoilKeeper) tags.push('Aroma Guard');
    if (world.upgrades.beeHotel) tags.push('Bee Hotel');

    let cropLine = 'Empty loam';
    if (plot.weed) {
      cropLine = plot.weed === 'clover' ? 'Wild Clover Tuft' : 'Wild Dandelion';
    } else if (plot.crop) {
      const spec = CROP_BY_ID[plot.crop.id];
      if (plot.crop.wilted) {
        cropLine = `${spec.name} · Wilted`;
      } else if (plot.crop.stage === 4) {
        const val = getCropMarketPrice(spec.id, world.day, 'standard');
        cropLine = `${spec.name} · Ripe! (${val}g+ · ${spec.regrowDays > 0 ? 'Regrows' : 'Single'})`;
      } else {
        const left = Math.max(1, Math.ceil(spec.daysToMature - plot.crop.age));
        cropLine = `${spec.name} · ${STAGE_LABELS[plot.crop.stage]} (${left}d left)`;
      }
    }

    const actionHint = world.getHoverActionHint(target.bed, target.col);
    this.els.inspector.hidden = false;
    this.els.inspector.innerHTML = `
      <div class="insp-head">
        <strong>${bed.name}</strong>
        <span>Soil ${plot.moisture}% ${moist.label} · Loam ${plot.fertility}% ${fert.label}</span>
      </div>
      <div class="insp-body">
        <span>${cropLine}</span>
        ${tags.length > 0 ? `<span class="insp-tags">${tags.join(' · ')}</span>` : ''}
        ${actionHint ? `<span class="insp-hint">${actionHint}</span>` : ''}
      </div>`;
  }

  renderGuideStrip(world) {
    if (world.phase !== 'play' || !world.guide.visible || world.guide.completed) {
      this.els.guideStrip.hidden = true;
      return;
    }
    const s = world.guide.steps;
    this.els.guideStrip.hidden = false;
    this.els.guideStrip.innerHTML = `
      <span class="guide-title">Day 1 Guide (+20g)</span>
      <span class="guide-step ${s.sow ? 'is-done' : ''}">${s.sow ? '✓' : '1.'} Sow seed (5–C)</span>
      <span class="guide-step ${s.water ? 'is-done' : ''}">${s.water ? '✓' : '2.'} Water bed (1)</span>
      <span class="guide-step ${s.care ? 'is-done' : ''}">${s.care ? '✓' : '3.'} Refill / Compost / Pull Clover</span>
      <span class="guide-step ${s.endDay ? 'is-done' : ''}">${s.endDay ? '✓' : '4.'} Click End Day ☾</span>
      <button type="button" class="guide-dismiss" aria-label="Hide guide checklist">×</button>`;

    const closeBtn = this.els.guideStrip.querySelector('.guide-dismiss');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.handlers.onDismissGuide());
    }
  }

  renderBanner(world) {
    if (!world.dawnBanner || world.phase !== 'play') {
      this.els.dawnBanner.hidden = true;
      return;
    }
    this.els.dawnBanner.hidden = false;
    this.els.dawnBanner.innerHTML = `<strong>${world.dawnBanner.title}</strong><span>${world.dawnBanner.subtitle}</span>`;
  }

  syncDialogs(world) {
    const intro = this.els.introDialog;
    if (world.phase === 'intro') {
      if (!intro.open) intro.showModal();
    } else if (intro.open) {
      intro.close('programmatic');
    }

    const ledger = this.els.ledgerDialog;
    if (world.phase === 'ledger' || world.phase === 'finale') {
      this.renderLedgerBody(world);
      if (!ledger.open) ledger.showModal();
    } else if (ledger.open) {
      ledger.close('programmatic');
    }
  }

  renderLedgerBody(world) {
    const preview = world.previewOvernightCarryover();
    const contract = world.getActiveContract();
    const canDeliver = world.canFulfillContract(contract);
    const isFinale = world.phase === 'finale';
    const seasonId = world.season.id;
    const ripenWord = preview.ripeTomorrow === 1 ? 'crop ripens' : 'crops ripen';

    const upgradeBtns = GARDEN_UPGRADES.map((upg) => {
      const owned = Boolean(world.upgrades[upg.id]);
      const canBuy = !owned && world.coins >= upg.cost;
      return `
        <button type="button" class="upgrade-btn ${owned ? 'is-owned' : ''}" data-buy-upgrade="${upg.id}" ${canBuy ? '' : 'disabled'}>
          ${owned ? `${upg.name} ✓` : `${upg.name} · ${upg.cost}g`}
          <span>${upg.short}</span>
        </button>`;
    }).join('');

    const seedRows = CROPS.map((crop) => {
      const inSeason = isCropInSeason(crop.id, seasonId);
      const demand = world.schedule.demand.includes(crop.id);
      const owned = world.seeds[crop.id] ?? 0;
      const canBuy = world.coins >= crop.seedCost;
      const schedule = crop.regrowDays > 0 ? `${crop.daysToMature}d ↺${crop.regrowDays}d` : `${crop.daysToMature}d`;
      return `
        <div class="stall-row ${inSeason ? '' : 'is-off'}">
          <div class="stall-crop">
            <span class="stall-icon">${iconSvg(crop.id)}</span>
            <div>
              <strong>${crop.name} ${demand ? '<em class="hot-tag">HOT</em>' : ''}</strong>
              <small>${schedule} · ${crop.baseSell}g · <span class="nowrap">Own ×${owned}</span></small>
            </div>
          </div>
          <button type="button" class="buy-btn" data-buy-seed="${crop.id}" ${canBuy ? '' : 'disabled'}>Buy ${crop.seedCost}g</button>
        </div>`;
    }).join('');

    this.els.ledgerContent.innerHTML = `
      <div class="ledger-header">
        <div>
          <p class="ledger-kicker">${world.season.name} · Day ${world.day} of ${WORLD.maxDays}</p>
          <h1 id="ledger-title">${isFinale ? 'Grand Almanac Harvest Complete' : 'Dusk Ledger &amp; Seed Stall'}</h1>
        </div>
        <div class="ledger-wallet">
          <span>Purse</span>
          <strong>${world.coins}g</strong>
        </div>
      </div>

      <section class="ledger-section">
        <h2>Overnight Soil &amp; Water Carryover</h2>
        <div class="carryover-grid">
          <div class="carry-card">
            <span class="carry-label">Tomorrow · Day ${preview.tomorrowDay}</span>
            <strong class="carry-val"><span class="inline-ico">${iconSvg(preview.tomorrowWeather.icon)}</span>${preview.tomorrowWeather.label}</strong>
            <small>${preview.tomorrowWeather.note}</small>
          </div>
          <div class="carry-card">
            <span class="carry-label">Beds Carrying Moisture</span>
            <strong class="carry-val">${preview.dampBeds} damp · ${preview.dryBeds} dry</strong>
            <small>${preview.ripeTomorrow} ${ripenWord} at dawn${preview.frostAtRisk > 0 ? ` · ⚠ ${preview.frostAtRisk} need mulch!` : ''}</small>
          </div>
        </div>
      </section>

      <section class="ledger-section">
        <h2>Seasonal Contract, Supplies &amp; Courtyard Upgrades</h2>
        <div class="contract-box">
          <div>
            <strong>${contract.title} (Due Day ${contract.dueDay})</strong>
            <p>${contract.note} · Bonus +${contract.bonusCoins}g</p>
          </div>
          ${
            world.completedContracts.has(contract.id)
              ? '<span class="done-badge">Completed ✓</span>'
              : `<button type="button" class="action-btn" data-action="contract" ${canDeliver ? '' : 'disabled'}>Deliver Order</button>`
          }
        </div>
        <div class="supply-row">
          <button type="button" class="supply-btn" data-buy-supply="compost" ${world.coins >= WORLD.compostCost ? '' : 'disabled'}>
            Compost Bag (+45% Loam) · ${WORLD.compostCost}g <span>Own ×${world.supplies.compost} (or pull clover free)</span>
          </button>
          <button type="button" class="supply-btn" data-buy-supply="mulch" ${world.coins >= WORLD.mulchCost ? '' : 'disabled'}>
            Straw Mulch (½ Dry + Frost Guard) · ${WORLD.mulchCost}g <span>Own ×${world.supplies.mulch}</span>
          </button>
        </div>
        <div class="upgrades-grid">${upgradeBtns}</div>
      </section>

      <section class="ledger-section">
        <h2>Seed Stall · Payoff Schedules</h2>
        <div class="stall-grid">${seedRows}</div>
      </section>

      <form method="dialog" class="ledger-footer">
        ${
          isFinale
            ? `<button type="button" class="secondary-btn" data-action="continue-endless">Keep Gardening</button>
               <button type="button" class="primary-btn" data-action="restart">New 20-Day Year</button>`
            : `<button value="keep-tending" class="secondary-btn">Return to Garden</button>
               <button value="next-dawn" class="primary-btn" autofocus>Wake at Dawn → Day ${world.day + 1}</button>`
        }
      </form>`;

    for (const btn of this.els.ledgerContent.querySelectorAll('button[data-buy-seed]')) {
      btn.addEventListener('click', () => this.handlers.onBuySeed(btn.dataset.buySeed));
    }
    for (const btn of this.els.ledgerContent.querySelectorAll('button[data-buy-supply]')) {
      btn.addEventListener('click', () => this.handlers.onBuySupply(btn.dataset.buySupply));
    }
    for (const btn of this.els.ledgerContent.querySelectorAll('button[data-buy-upgrade]')) {
      btn.addEventListener('click', () => this.handlers.onBuyUpgrade(btn.dataset.buyUpgrade));
    }
    const contractBtn = this.els.ledgerContent.querySelector('button[data-action="contract"]');
    if (contractBtn) {
      contractBtn.addEventListener('click', () => this.handlers.onFulfillContract());
    }
    const endlessBtn = this.els.ledgerContent.querySelector('button[data-action="continue-endless"]');
    if (endlessBtn) {
      endlessBtn.addEventListener('click', () => this.handlers.onContinueEndless());
    }
    const restartBtn = this.els.ledgerContent.querySelector('button[data-action="restart"]');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => this.handlers.onRestart());
    }
  }
}

    /* ==================== رندر Toast و اجزای صفحه اصلی ==================== */

    function renderToast() {
        let el = document.getElementById('tltb-toast');
        if (!uiState.toastMsg) {
            if (el) el.remove();
            return;
        }
        if (!el) {
            el = document.createElement('aside');
            el.id = 'tltb-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = uiState.toastMsg;
    }

    function renderTopHeaderAndWeek() {
        const todayISO = getTehranTodayISO();
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const isTodaySelected = uiState.selectedDate === todayISO;

        const daysHtml = WEEKDAYS_SHORT_FA.map((shortName, idx) => {
            const dateISO = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(dateISO);
            const hasBlocks = uiState.store.blocks.some(b => b.date === dateISO);
            const isSelected = uiState.selectedDate === dateISO;
            const isToday = todayISO === dateISO;

            return `
                <button type="button"
                    class="tltb-day-pill ${hasBlocks ? 'has-blocks' : ''} ${isSelected ? 'selected' : ''} ${isToday ? 'is-today' : ''}"
                    data-select-date="${dateISO}"
                    aria-label="${WEEKDAYS_FA[idx]} ${info.shortDate}">
                    <span class="d-name">${shortName}</span>
                    <span class="d-num">${info.dayNum}</span>
                    <span class="d-dot"></span>
                </button>
            `;
        }).join('');

        return `
            <header class="tltb-topbar">
                <div class="tltb-top-row">
                    <div class="tltb-date-head">
                        <h2 class="tltb-date-title">${selInfo.weekday}، ${selInfo.shortDate}</h2>
                    </div>
                    <div class="tltb-top-btns">
                        ${!isTodaySelected ? `<button type="button" class="tltb-btn is-sm is-active" data-jump-today="1">امروز</button>` : ''}
                        <button type="button" class="tltb-btn is-sm" data-open-tools="paste" aria-label="ابزارها و نماها">⋯ ابزار</button>
                        <button type="button" class="tltb-icon-circle" data-close-planner="1" aria-label="بستن تایم‌بلاک">×</button>
                    </div>
                </div>
                <div class="tltb-week-bar">
                    <button type="button" class="tltb-week-arrow" data-nav-week="-7" aria-label="هفته قبل">‹</button>
                    <div class="tltb-days-grid">${daysHtml}</div>
                    <button type="button" class="tltb-week-arrow" data-nav-week="7" aria-label="هفته بعد">›</button>
                </div>
            </header>
        `;
    }

    function renderSummaryStrip(dayBlocks) {
        const doneCount = dayBlocks.filter(b => b.done).length;
        const totalMins = dayBlocks.reduce((acc, b) => {
            if (b.start !== null && b.end !== null && b.end > b.start) return acc + (b.end - b.start);
            return acc;
        }, 0);

        const viewLabel = uiState.viewMode === 'week'
            ? 'نمای روز'
            : (uiState.daySubView === 'list' ? 'محور ساعتی' : 'نمای لیست');

        return `
            <div class="tltb-summary-bar">
                <div style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    <strong><span class="tltb-num">${doneCount}/${dayBlocks.length}</span></strong> کار
                    ${totalMins > 0 ? ` · <strong>${formatDurationFa(totalMins)}</strong>` : ''}
                </div>
                <button type="button" class="tltb-view-pill" data-quick-toggle-view="1">${viewLabel}</button>
            </div>
        `;
    }

    function renderDominoChip(dayBlocks) {
        const domino = dayBlocks.find(b => b.domino);
        if (!domino) return '';
        return `
            <button type="button" class="tltb-domino-strip" data-edit-block="${domino.id}">
                <span class="tltb-domino-label">⭐ سنگ بزرگ:</span>
                <span class="tltb-domino-title" style="${domino.done ? 'text-decoration:line-through; opacity:0.65;' : ''}">${escapeHtml(domino.title)}</span>
                <span style="font-size:11px; color:var(--m-accent); font-weight:800;">ویرایش</span>
            </button>
        `;
    }

    function renderBlockCard(b) {
        const cat = CATEGORIES[b.category] || CATEGORIES.deep;
        const hasTime = b.start !== null && b.end !== null && b.end > b.start;
        const timeRange = hasTime ? `${minutesToHHMM(b.start)}–${minutesToHHMM(b.end)}` : 'بدون ساعت';
        const durChip = hasTime ? formatCompactDuration(b.end - b.start) : '';
        const bgAlpha = isDayTheme() ? 0.14 : 0.17;
        const borderAlpha = isDayTheme() ? 0.36 : 0.38;

        return `
            <div class="tltb-block-card ${b.done ? 'is-done' : ''}"
                 data-edit-block="${b.id}"
                 style="background-color:${hexToRgba(b.color, bgAlpha)}; border-color:${hexToRgba(b.color, borderAlpha)}; border-right-color:${escapeHtml(b.color)};">
                <button type="button" class="tltb-check-hit" data-toggle-done="${b.id}" aria-label="تغییر وضعیت انجام">
                    <span class="tltb-check-box ${b.done ? 'checked' : ''}">✓</span>
                </button>
                <div class="tltb-blk-body">
                    <div class="tltb-blk-top">
                        <span class="tltb-blk-time">${timeRange}</span>
                        <span class="tltb-blk-badges">
                            ${b.domino ? `<span title="سنگ بزرگ روز" style="font-size:12px;">⭐</span>` : ''}
                            <span style="font-size:11.5px;" title="${escapeHtml(cat.label)}">${cat.icon}</span>
                            ${durChip ? `<span class="tltb-dur-chip tltb-num">${durChip}</span>` : ''}
                        </span>
                    </div>
                    <p class="tltb-blk-title">${escapeHtml(b.title)}</p>
                    ${b.note ? `<p class="tltb-blk-note-preview">${escapeHtml(b.note)}</p>` : ''}
                </div>
            </div>
        `;
    }

    function renderNowOverlayHtml(percent, nowMins) {
        const clampedPct = Math.max(12, Math.min(88, Math.round(percent)));
        return `
            <div class="tltb-now-overlay" style="top:${clampedPct}%;">
                <div class="tltb-now-overlay-bar"></div>
                <span class="tltb-now-overlay-pill tltb-num">الان ${minutesToHHMM(nowMins)}</span>
            </div>
        `;
    }

    function renderEmptyDayState() {
        const info = getPersianDateInfo(uiState.selectedDate);
        return `
            <div class="tltb-empty">
                <div style="font-size:14px; font-weight:800; color:var(--m-text); margin-bottom:6px;">
                    برنامه ${info.weekday} (${info.shortDate}) خالی است
                </div>
                <p style="margin:0 0 14px 0; font-size:12px; color:var(--m-muted); line-height:1.7;">
                    اولین تایم‌بلاک را اضافه کن یا متن برنامه‌ات را یک‌جا پیست کن.
                </p>
                <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="tltb-btn is-primary" data-open-add="1">+ افزودن بلوک</button>
                    <button type="button" class="tltb-btn" data-open-tools="paste">📋 پیست از متن</button>
                </div>
            </div>
        `;
    }

    function renderHourlyTimeline(dayBlocks) {
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null);
        const untimed = dayBlocks.filter(b => b.start === null || b.end === null);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();

        if (!timed.length && !untimed.length) return renderEmptyDayState();

        let html = '<div class="tltb-timeline">';
        let prevEnd = null;
        let nowRendered = false;

        timed.forEach((b, i) => {
            if (prevEnd !== null && b.start > prevEnd) {
                const gapMins = b.start - prevEnd;
                const nowInGap = isToday && !nowRendered && nowMins > prevEnd && nowMins < b.start;
                if (gapMins >= 20) {
                    const gapPct = nowInGap ? ((nowMins - prevEnd) / gapMins) * 100 : 0;
                    if (nowInGap) nowRendered = true;
                    html += `
                        <div class="tltb-tl-row">
                            <div class="tltb-tl-axis">
                                <span class="tltb-tl-hour">${minutesToHHMM(prevEnd)}</span>
                                <span class="tltb-tl-rail"></span>
                            </div>
                            <div class="tltb-tl-host">
                                <button type="button" class="tltb-free-slot" data-add-at-slot="${prevEnd}:${b.start}">
                                    <span>${formatDurationFa(gapMins)} آزاد</span>
                                    <span>+ افزودن</span>
                                </button>
                                ${nowInGap ? renderNowOverlayHtml(gapPct, nowMins) : ''}
                            </div>
                        </div>
                    `;
                } else if (nowInGap) {
                    nowRendered = true;
                    html += `<div class="tltb-now-line">الان (<span class="tltb-num">${minutesToHHMM(nowMins)}</span>)</div>`;
                }
            }

            if (isToday && !nowRendered && nowMins < b.start) {
                nowRendered = true;
                html += `<div class="tltb-now-line">الان (<span class="tltb-num">${minutesToHHMM(nowMins)}</span>)</div>`;
            }

            const nowInside = isToday && !nowRendered && nowMins >= b.start && nowMins <= b.end;
            let insidePct = 50;
            if (nowInside) {
                nowRendered = true;
                insidePct = ((nowMins - b.start) / Math.max(1, b.end - b.start)) * 100;
            }

            html += `
                <div class="tltb-tl-row">
                    <div class="tltb-tl-axis">
                        <span class="tltb-tl-hour">${minutesToHHMM(b.start)}</span>
                        ${i < timed.length - 1 ? '<span class="tltb-tl-rail"></span>' : ''}
                    </div>
                    <div class="tltb-tl-host">
                        ${renderBlockCard(b)}
                        ${nowInside ? renderNowOverlayHtml(insidePct, nowMins) : ''}
                    </div>
                </div>
            `;
            prevEnd = Math.max(prevEnd ?? 0, b.end);
        });

        if (isToday && !nowRendered) {
            html += `<div class="tltb-now-line">الان (<span class="tltb-num">${minutesToHHMM(nowMins)}</span>)</div>`;
        }
        html += '</div>';

        if (untimed.length) {
            html += `
                <div style="margin-top:10px;">
                    <div class="tltb-label">بدون ساعت مشخص</div>
                    <div class="tltb-block-list">${untimed.map(renderBlockCard).join('')}</div>
                </div>
            `;
        }
        return html;
    }

    function renderDayView(dayBlocks) {
        if (!dayBlocks.length) return renderEmptyDayState();
        const body = uiState.daySubView === 'timeline'
            ? renderHourlyTimeline(dayBlocks)
            : `<div class="tltb-block-list">${dayBlocks.map(renderBlockCard).join('')}</div>`;
        return `${renderDominoChip(dayBlocks)}${body}`;
    }

    function renderWeekOverview() {
        return WEEKDAYS_FA.map((dayName, idx) => {
            const dateISO = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(dateISO);
            const blocks = getBlocksForDate(dateISO);
            const domino = blocks.find(b => b.domino);
            const totalMins = blocks.reduce((acc, b) => (b.start !== null && b.end !== null ? acc + (b.end - b.start) : acc), 0);

            return `
                <button type="button" class="tltb-week-card" data-jump-day="${dateISO}">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                        <strong style="font-size:13.5px; color:var(--m-accent);">${dayName} · ${info.shortDate}</strong>
                        <span style="font-size:11.5px; color:var(--m-muted);">${blocks.length} کار · ${formatDurationFa(totalMins)}</span>
                    </div>
                    <div style="font-size:12px; color:var(--m-text); opacity:0.85;">
                        ${domino
                            ? `⭐ ${escapeHtml(domino.title)}`
                            : (blocks.length ? blocks.slice(0, 2).map(b => escapeHtml(b.title)).join(' · ') : 'بدون برنامه')}
                    </div>
                </button>
            `;
        }).join('');
    }

    /* ==================== نمودار تعادل انرژی (داخل کشوی ابزار) ==================== */

    function renderEnergyChartHtml(dayBlocks) {
        const minsByCat = { deep: 0, general: 0, recovery: 0, growth: 0, health: 0 };
        let totalMins = 0;

        dayBlocks.forEach(b => {
            if (b.start !== null && b.end !== null && b.end > b.start) {
                const d = b.end - b.start;
                minsByCat[b.category] = (minsByCat[b.category] || 0) + d;
                totalMins += d;
            }
        });

        const radius = 76;
        const arcLen = Math.PI * radius;
        const activeCats = Object.values(CATEGORIES).filter(c => minsByCat[c.id] > 0);
        const gapSize = activeCats.length > 1 ? 2.2 : 0;

        let offset = 0;
        const segmentsSvg = activeCats.map(c => {
            const frac = totalMins > 0 ? (minsByCat[c.id] / totalMins) : 0;
            const rawLen = frac * arcLen;
            const drawLen = Math.max(2, rawLen - gapSize);
            const path = `
                <path d="M 24 98 A 76 76 0 0 1 176 98"
                      fill="none" stroke="${c.defaultColor}" stroke-width="15"
                      stroke-dasharray="${drawLen.toFixed(2)} ${(arcLen * 2).toFixed(2)}"
                      stroke-dashoffset="${(-offset).toFixed(2)}" />
            `;
            offset += rawLen;
            return path;
        }).join('');

        const studyMins = minsByCat.deep + minsByCat.general;
        const deepPct = totalMins > 0 ? Math.round((minsByCat.deep / totalMins) * 100) : 0;
        const recPct = totalMins > 0 ? Math.round((minsByCat.recovery / totalMins) * 100) : 0;

        let statusText = 'هنوز تایم‌بلاک زمان‌داری برای تحلیل انرژی ثبت نشده است.';
        if (totalMins > 0) {
            if (studyMins >= 180 && recPct < 10) statusText = 'استراحت کم است؛ بین پارت‌های سنگین کمی ریکاوری اضافه کن.';
            else if (deepPct > 70 && totalMins >= 240) statusText = 'فشار کار عمیق بالاست؛ برای حفظ تمرکز کمی تنوع یا استراحت بگذار.';
            else if (studyMins === 0) statusText = 'هنوز پارت مطالعاتی زمان‌دار ثبت نشده است.';
            else if (recPct >= 10 && studyMins >= 120) statusText = 'تعادل انرژی و مطالعه این روز عالی و پایدار است.';
            else statusText = 'ترکیب انرژی متعادل است؛ به استراحت‌های کوتاه پایبند بمان.';
        }

        const legendRows = Object.values(CATEGORIES).map(c => {
            const mins = minsByCat[c.id] || 0;
            const pct = totalMins > 0 ? Math.round((mins / totalMins) * 100) : 0;
            return `
                <div class="tltb-energy-row">
                    <div class="tltb-energy-row-head">
                        <span style="display:inline-flex; align-items:center; gap:6px; font-weight:700;">
                            <span style="width:9px; height:9px; border-radius:50%; background:${c.defaultColor}; display:inline-block;"></span>
                            <span>${c.icon} ${c.short}</span>
                        </span>
                        <span class="tltb-num" style="color:var(--m-muted);">
                            <strong style="color:var(--m-text);">${mins}m</strong> · ${pct}%
                        </span>
                    </div>
                    <div style="height:6px; background:var(--m-inset); border-radius:99px; overflow:hidden;">
                        <div style="height:100%; width:${pct}%; background:${c.defaultColor}; border-radius:99px;"></div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="tltb-energy-wrap">
                <div class="tltb-gauge-box">
                    <svg viewBox="0 0 200 112" width="210" height="116" aria-label="نمودار تعادل انرژی">
                        <path d="M 24 98 A 76 76 0 0 1 176 98" fill="none" stroke="var(--m-border)" stroke-width="15" stroke-linecap="round" />
                        ${segmentsSvg}
                    </svg>
                    <div class="tltb-gauge-center">
                        <div class="tltb-gauge-total tltb-num">${formatShortDurationEn(totalMins)}</div>
                        <div class="tltb-gauge-sub">مجموع (${totalMins} دقیقه)</div>
                    </div>
                </div>
                <div class="tltb-energy-status">${statusText}</div>
                <div class="tltb-energy-legend">${legendRows}</div>
            </div>
        `;
    }

    /* ==================== Bottom Sheet لایه دوم: کشوی «⋯ ابزار» ==================== */

    function renderToolsSheet(dayBlocks) {
        if (!uiState.toolsOpen) return '';
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const studyBlocks = dayBlocks.filter(b => CATEGORIES[b.category]?.studyRelevant);
        const reviewData = uiState.store.finalized[uiState.selectedDate] || { note: '' };

        let tabContent = '';

        if (uiState.activeTool === 'paste') {
            let previewHtml = '';
            if (uiState.pastePreview && Array.isArray(uiState.pastePreview.blocks)) {
                const items = uiState.pastePreview.blocks;
                const checkedCount = items.filter(b => b.selected).length;
                const targetInfo = getPersianDateInfo(resolveTargetDateFromMode(uiState.pasteTargetMode));
                const modeText = uiState.pasteApplyMode === 'replace' ? 'جایگزینی' : 'اضافه کردن';

                previewHtml = `
                    <div class="tltb-preview-box">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="font-size:11.5px; font-weight:800; color:var(--m-accent);">
                                پیش‌نمایش (${checkedCount}/${items.length}) · ${targetInfo.weekday} ${targetInfo.shortDate}
                            </span>
                            <div style="display:flex; gap:5px;">
                                <button type="button" class="tltb-btn is-sm" data-paste-select-all="1">همه</button>
                                <button type="button" class="tltb-btn is-sm" data-paste-select-all="0">هیچ‌کدام</button>
                            </div>
                        </div>
                        ${items.map((b, idx) => {
                            const tLabel = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)}–${minutesToHHMM(b.end)}` : 'بدون ساعت';
                            return `
                                <label class="tltb-preview-item ${b.hasError ? 'is-warn' : ''} ${!b.selected ? 'is-unchecked' : ''}"
                                       style="border-right-color:${b.color}; background:${b.hasError ? '' : hexToRgba(b.color, 0.1)};">
                                    <input type="checkbox" data-paste-chk="${idx}" ${b.selected ? 'checked' : ''} style="margin-top:3px;" />
                                    <div style="flex:1; min-width:0;">
                                        <div><strong class="tltb-num">${tLabel}</strong> · ${escapeHtml(b.title || '(بدون عنوان)')}</div>
                                        ${b.warnings && b.warnings.length ? `<div style="font-size:11px; color:var(--m-danger); margin-top:2px;">⚠️ ${escapeHtml(b.warnings.join(' · '))}</div>` : ''}
                                    </div>
                                </label>
                            `;
                        }).join('')}
                        <button type="button" class="tltb-btn is-primary" style="width:100%;" data-apply-paste="1">
                            اعمال ${checkedCount} پارت (${modeText} + بکاپ)
                        </button>
                    </div>
                `;
            }

            tabContent = `
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <textarea id="tltb-paste-textarea" class="tltb-textarea" rows="5" placeholder="مثال:&#10;شنبه جایگزین&#10;07:15 تا 08:45 | حسابان ۲ | دسته: عمیق | سنگ بزرگ&#10;09:00 تا 10:15 | فیزیک ۳ | تست فصل ۲">${escapeHtml(uiState.pasteRaw)}</textarea>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="tltb-label">روز هدف</label>
                            <select id="tltb-paste-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.pasteTargetMode, true)}</select>
                        </div>
                        <div>
                            <label class="tltb-label">حالت اعمال</label>
                            <select id="tltb-paste-mode" class="tltb-select">
                                <option value="replace" ${uiState.pasteApplyMode === 'replace' ? 'selected' : ''}>جایگزینی همان روز</option>
                                <option value="append" ${uiState.pasteApplyMode === 'append' ? 'selected' : ''}>اضافه به همان روز</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tltb-btn is-active" style="width:100%;" data-preview-paste="1">🔍 پیش‌نمایش و بررسی متن</button>
                    ${previewHtml}
                </div>
            `;
        } else if (uiState.activeTool === 'delay') {
            tabContent = `
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <p style="margin:0; font-size:12px; color:var(--m-muted); line-height:1.6;">
                        جابه‌جایی گروهی کارهای انجام‌نشده و زمان‌دار <strong>${selInfo.weekday} (${selInfo.shortDate})</strong>:
                    </p>
                    <div class="tltb-chips-row">
                        ${[-30, -15, 15, 30, 45, 60].map(m => `<button type="button" class="tltb-btn is-sm tltb-num" data-exec-delay="${m}">${m > 0 ? `+${m}` : `${m}`} دقیقه</button>`).join('')}
                    </div>
                    <div style="display:flex; gap:8px; align-items:center;">
                        <input type="number" id="tltb-custom-delay-input" class="tltb-input tltb-num" style="max-width:110px; text-align:center;" min="1" max="600" value="${escapeHtml(uiState.customDelayInput)}" />
                        <button type="button" class="tltb-btn is-primary" style="flex:1;" data-exec-custom-delay="1">عقب (+)</button>
                        <button type="button" class="tltb-btn" style="flex:1;" data-exec-custom-delay="-1">جلو (-)</button>
                    </div>
                </div>
            `;
        } else if (uiState.activeTool === 'routine') {
            tabContent = `
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <p style="margin:0; font-size:12px; color:var(--m-muted);">
                        مبدأ: <strong>${selInfo.weekday} (${selInfo.shortDate})</strong> — <span class="tltb-num">${dayBlocks.length}</span> بلوک
                    </p>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="tltb-label">روز مقصد</label>
                            <select id="tltb-routine-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.routineTarget, false)}</select>
                        </div>
                        <div>
                            <label class="tltb-label">روش کپی</label>
                            <select id="tltb-routine-mode" class="tltb-select">
                                <option value="append" ${uiState.routineMode === 'append' ? 'selected' : ''}>اضافه به مقصد</option>
                                <option value="replace" ${uiState.routineMode === 'replace' ? 'selected' : ''}>جایگزینی مقصد</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-exec-routine="1">کپی روتین به روز مقصد</button>
                </div>
            `;
        } else if (uiState.activeTool === 'energy') {
            tabContent = `
                <div style="display:flex; flex-direction:column; gap:12px;">
                    ${renderEnergyChartHtml(dayBlocks)}
                    ${studyBlocks.length ? `
                        <div style="border-top:1px solid var(--m-border); padding-top:10px; display:flex; flex-direction:column; gap:6px;">
                            <span class="tltb-label" style="margin:0;">ارسال گروهی به صف تایمر مطالعه:</span>
                            ${studyBlocks.map(b => `
                                <label style="display:flex; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:var(--m-inset); border:1px solid var(--m-border); font-size:12.5px; cursor:pointer;">
                                    <input type="checkbox" data-timer-chk="${b.id}" ${uiState.selectedForTimer[b.id] ? 'checked' : ''} />
                                    <span style="flex:1;">${escapeHtml(b.title)}</span>
                                    <span class="tltb-num" style="font-size:11px; color:var(--m-muted);">${b.start !== null ? formatCompactDuration(b.end - b.start) : '60د'}</span>
                                </label>
                            `).join('')}
                            <button type="button" class="tltb-btn is-primary" style="width:100%;" data-send-selected-timer="1">⏱️ ارسال انتخاب‌شده‌ها به تایمر</button>
                        </div>
                    ` : ''}
                </div>
            `;
        } else if (uiState.activeTool === 'review') {
            tabContent = `
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <div style="display:flex; justify-content:space-between; font-size:12px;">
                        <span>انجام‌شده: <strong class="tltb-num" style="color:var(--m-accent);">${dayBlocks.filter(b => b.done).length}</strong></span>
                        <span>باقی‌مانده: <strong class="tltb-num" style="color:var(--m-warn);">${dayBlocks.filter(b => !b.done).length}</strong></span>
                    </div>
                    <textarea id="tltb-review-note" class="tltb-textarea" rows="3" placeholder="جمع‌بندی کوتاه امشب (در دفترچه یادداشت هم ذخیره می‌شود)...">${escapeHtml(reviewData.note || '')}</textarea>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-save-review="1">🌙 ثبت بازبینی در یادداشت‌ها</button>
                    ${dayBlocks.some(b => !b.done) ? `<button type="button" class="tltb-btn" style="width:100%;" data-carry-tomorrow="1">انتقال کارهای ناتمام به فردا ➔</button>` : ''}
                </div>
            `;
        } else {
            tabContent = `
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        <button type="button" class="tltb-btn is-sm" data-export-json="1">⬇️ دانلود پشتیبان</button>
                        <label class="tltb-btn is-sm" style="cursor:pointer;">
                            ⬆️ بازیابی فایل
                            <input type="file" id="tltb-import-file" accept=".json" style="display:none;" />
                        </label>
                        ${localStorage.getItem(BACKUP_KEY) ? `<button type="button" class="tltb-btn is-sm" data-restore-autobackup="1">↩️ بکاپ خودکار</button>` : ''}
                    </div>
                    <div style="border-top:1px solid var(--m-border); padding-top:10px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
                            <span class="tltb-label" style="margin:0;">سطل بازیابی (${uiState.store.trash.length})</span>
                            ${uiState.store.trash.length ? `<button type="button" class="tltb-btn is-sm is-danger" data-empty-trash="1">خالی کردن</button>` : ''}
                        </div>
                        ${uiState.store.trash.length
                            ? `<div style="display:flex; flex-direction:column; gap:6px;">
                                ${uiState.store.trash.slice(0, 15).map(t => `
                                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:var(--m-inset); border:1px solid var(--m-border); font-size:12px;">
                                        <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                                            ${escapeHtml(t.title)}
                                            <span style="font-size:10.5px; color:var(--m-muted);">(${getPersianDateInfo(t.date).shortDate})</span>
                                        </span>
                                        <button type="button" class="tltb-btn is-sm is-active" data-restore-trash="${t.id}">بازگردانی</button>
                                    </div>
                                `).join('')}
                               </div>`
                            : `<div style="font-size:12px; color:var(--m-muted); text-align:center; padding:12px;">سطل بازیابی خالی است.</div>`
                        }
                    </div>
                </div>
            `;
        }

        return `
            <div class="tltb-sheet-backdrop" id="tltb-tools-backdrop">
                <div class="tltb-sheet" role="dialog" aria-label="ابزارهای تایم‌بلاک">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">ابزارها و نماها</strong>
                        <button type="button" class="tltb-icon-circle" style="width:34px; height:34px;" data-close-tools="1" aria-label="بستن">×</button>
                    </div>
                    <div class="tltb-sheet-body">
                        <!-- سوییچ سریع نماها -->
                        <div class="tltb-view-switch-row">
                            <button type="button" class="tltb-btn is-sm ${uiState.viewMode === 'day' && uiState.daySubView === 'list' ? 'is-active' : ''}" data-set-view="day:list">لیست روز</button>
                            <button type="button" class="tltb-btn is-sm ${uiState.viewMode === 'day' && uiState.daySubView === 'timeline' ? 'is-active' : ''}" data-set-view="day:timeline">محور ساعتی</button>
                            <button type="button" class="tltb-btn is-sm ${uiState.viewMode === 'week' ? 'is-active' : ''}" data-set-view="week:list" style="grid-column:span 2;">نمای کلی هفته (شنبه تا جمعه)</button>
                        </div>

                        <!-- تب‌های ابزار -->
                        <div class="tltb-tools-nav">
                            ${TOOLS_TABS.map(t => `
                                <button type="button" class="tltb-tool-tab ${uiState.activeTool === t.id ? 'active' : ''}" data-pick-tool="${t.id}">
                                    <span>${t.icon}</span>
                                    <span>${t.label}</span>
                                </button>
                            `).join('')}
                        </div>

                        ${tabContent}
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== Bottom Sheet افزودن و ویرایش (یک ضربه = ویرایش) ==================== */

    function getFormStartEndMinutes() {
        const f = uiState.form;
        return { start: f.startH * 60 + f.startM, end: f.endH * 60 + f.endM };
    }

    function openAddOrEditSheet(block = null, presetSlot = null) {
        uiState.toolsOpen = false;
        uiState.submitting = false;

        if (block) {
            const sp = minutesToWheelParts(block.start !== null ? block.start : 960);
            const ep = minutesToWheelParts(block.end !== null ? block.end : 1020);
            uiState.editingBlockId = block.id;
            uiState.form = {
                title: block.title,
                note: block.note || '',
                category: block.category,
                color: isValidHex(block.color) ? normalizeHex6(block.color) : (CATEGORIES[block.category]?.defaultColor || '#10b981'),
                hasTime: block.start !== null && block.end !== null,
                startH: sp.h,
                startM: sp.m,
                endH: ep.h,
                endM: ep.m,
                done: Boolean(block.done),
                domino: Boolean(block.domino)
            };
        } else {
            let defStart = 960;
            let defEnd = 1020;
            if (presetSlot && presetSlot.start !== undefined && presetSlot.end !== undefined) {
                defStart = presetSlot.start;
                defEnd = presetSlot.end;
            } else {
                const existing = getBlocksForDate(uiState.selectedDate).filter(b => b.end !== null);
                const lastEnd = existing.length ? existing[existing.length - 1].end : 960;
                defStart = Math.min(1375, lastEnd);
                defEnd = Math.min(1435, defStart + 60);
            }
            const sp = minutesToWheelParts(defStart);
            const ep = minutesToWheelParts(defEnd);
            uiState.editingBlockId = null;
            uiState.form = {
                title: '',
                note: '',
                category: 'deep',
                color: CATEGORIES.deep.defaultColor,
                hasTime: true,
                startH: sp.h,
                startM: sp.m,
                endH: ep.h,
                endM: ep.m,
                done: false,
                domino: !getBlocksForDate(uiState.selectedDate).some(b => b.domino)
            };
        }

        uiState.sheetOpen = true;
        renderOverlay();
        setTimeout(() => {
            const inp = document.getElementById('tltb-form-title');
            if (inp && !block) {
                try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
            }
        }, 50);
    }

    function renderWheelColumnHtml(fieldKey, values, selectedVal) {
        return `
            <div class="tltb-wheel-col" data-wheel-col="${fieldKey}">
                ${values.map((val, idx) => `
                    <div class="tltb-wheel-item ${val === selectedVal ? 'active' : ''}" data-wheel-idx="${idx}" data-wheel-val="${val}">
                        ${pad2(val)}
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderOverlapBannerHtml() {
        if (!uiState.form.hasTime) return '';
        const { start, end } = getFormStartEndMinutes();
        if (end <= start) {
            return `<div style="background:var(--m-danger-soft); border:1px solid var(--m-danger); color:var(--m-danger); border-radius:10px; padding:8px 10px; font-size:12px;">ساعت پایان باید بعد از ساعت شروع باشد.</div>`;
        }
        const overlap = findOverlap(uiState.selectedDate, start, end, uiState.editingBlockId);
        if (!overlap) return '';
        return `
            <div style="background:var(--m-warn-soft); border:1px solid var(--m-warn); color:var(--m-warn); border-radius:10px; padding:8px 10px; font-size:12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <span>تداخل با «${escapeHtml(overlap.title)}»</span>
                <button type="button" class="tltb-btn is-sm" data-fix-overlap="${overlap.end}">تنظیم بعد از آن</button>
            </div>
        `;
    }

    function renderAddEditSheet() {
        if (!uiState.sheetOpen) return '';
        const f = uiState.form;
        const isEdit = Boolean(uiState.editingBlockId);
        const { start, end } = getFormStartEndMinutes();
        const durText = end > start ? formatDurationFa(end - start) : 'بازه نامعتبر';
        const safeColor = normalizeHex6(f.color);

        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const editIdx = isEdit ? dayBlocks.findIndex(b => b.id === uiState.editingBlockId) : -1;

        return `
            <div class="tltb-sheet-backdrop" id="tltb-sheet-backdrop">
                <div class="tltb-sheet" role="dialog" aria-label="${isEdit ? 'ویرایش تایم‌بلاک' : 'افزودن تایم‌بلاک'}">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">${isEdit ? 'ویرایش تایم‌بلاک' : 'تایم‌بلاک جدید'}</strong>
                        <button type="button" class="tltb-icon-circle" style="width:34px; height:34px;" data-close-sheet="1" aria-label="بستن">×</button>
                    </div>

                    <div class="tltb-sheet-body">
                        <div>
                            <label class="tltb-label" for="tltb-form-title">عنوان</label>
                            <input type="text" id="tltb-form-title" class="tltb-input" placeholder="مثلاً: تست‌زنی حسابان ۲" value="${escapeHtml(f.title)}" />
                        </div>

                        <div style="display:flex; flex-wrap:wrap; gap:12px; padding:10px 12px; border-radius:11px; background:var(--m-inset); border:1px solid var(--m-border);">
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                <input type="checkbox" id="tltb-form-hastime" ${f.hasTime ? 'checked' : ''} />
                                <span>ساعت مشخص</span>
                            </label>
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:var(--m-accent); cursor:pointer;">
                                <input type="checkbox" id="tltb-form-domino" ${f.domino ? 'checked' : ''} />
                                <span>⭐ سنگ بزرگ</span>
                            </label>
                            ${isEdit ? `
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-done" ${f.done ? 'checked' : ''} />
                                    <span>انجام شد ✓</span>
                                </label>
                            ` : ''}
                        </div>

                        ${f.hasTime ? `
                            <div class="tltb-time-panel">
                                <div class="tltb-time-summary">
                                    <span id="tltb-live-range" class="tltb-time-range-big">${pad2(f.startH)}:${pad2(f.startM)} – ${pad2(f.endH)}:${pad2(f.endM)}</span>
                                    <span id="tltb-live-dur" style="font-size:11.5px; color:var(--m-muted); font-weight:700;">${durText}</span>
                                </div>

                                <div class="tltb-wheel-grid">
                                    <div class="tltb-wheel-card">
                                        <div class="tltb-wheel-title">شروع (۲۴ ساعته)</div>
                                        <div class="tltb-wheel-pair">
                                            <div class="tltb-wheel-highlight"></div>
                                            ${renderWheelColumnHtml('startH', WHEEL_HOURS, f.startH)}
                                            <div class="tltb-wheel-colon">:</div>
                                            ${renderWheelColumnHtml('startM', WHEEL_MINUTES, f.startM)}
                                        </div>
                                    </div>
                                    <div class="tltb-wheel-card">
                                        <div class="tltb-wheel-title">پایان (۲۴ ساعته)</div>
                                        <div class="tltb-wheel-pair">
                                            <div class="tltb-wheel-highlight"></div>
                                            ${renderWheelColumnHtml('endH', WHEEL_HOURS, f.endH)}
                                            <div class="tltb-wheel-colon">:</div>
                                            ${renderWheelColumnHtml('endM', WHEEL_MINUTES, f.endM)}
                                        </div>
                                    </div>
                                </div>

                                <div class="tltb-chips-row">
                                    <span style="font-size:11px; color:var(--m-muted);">شروع:</span>
                                    ${QUICK_START_PRESETS.map(p => `<button type="button" class="tltb-btn is-sm tltb-num" data-quick-start="${p.h}:${p.m}">${p.label}</button>`).join('')}
                                </div>

                                <div class="tltb-chips-row">
                                    <span style="font-size:11px; color:var(--m-muted);">مدت:</span>
                                    ${[30, 45, 60, 75, 90].map(dur => `<button type="button" class="tltb-btn is-sm tltb-num" data-quick-dur="${dur}">${dur}د</button>`).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <div id="tltb-live-overlap">${renderOverlapBannerHtml()}</div>

                        <div>
                            <label class="tltb-label">دسته</label>
                            <div class="tltb-cat-pills">
                                ${Object.values(CATEGORIES).map(c => {
                                    const active = f.category === c.id;
                                    return `<button type="button" class="tltb-cat-pill ${active ? 'active' : ''}" style="${active ? `background:${c.defaultColor};` : ''}" data-pick-cat="${c.id}">${c.icon} ${c.short}</button>`;
                                }).join('')}
                            </div>
                        </div>

                        <div>
                            <label class="tltb-label">رنگ بلوک</label>
                            <div class="tltb-color-row">
                                ${COLOR_PRESETS.map(hex => `
                                    <button type="button" class="tltb-color-dot ${safeColor === hex.toLowerCase() ? 'active' : ''}"
                                        style="background:${hex};" data-pick-color="${hex}" aria-label="رنگ ${hex}"></button>
                                `).join('')}
                                <label class="tltb-color-custom" title="رنگ سفارشی">
                                    <input type="color" id="tltb-form-color-input" class="tltb-color-native" value="${escapeHtml(safeColor)}" />
                                    <span id="tltb-form-color-hex" class="tltb-num" style="font-size:11px; color:var(--m-muted);">${escapeHtml(safeColor)}</span>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label class="tltb-label" for="tltb-form-note">نوت (اختیاری)</label>
                            <textarea id="tltb-form-note" class="tltb-textarea" rows="2" placeholder="جزئیات، صفحات یا یادآوری...">${escapeHtml(f.note)}</textarea>
                        </div>

                        ${isEdit ? `
                            <div style="border-top:1px solid var(--m-border); padding-top:10px; display:flex; flex-direction:column; gap:8px;">
                                <div class="tltb-chips-row">
                                    <button type="button" class="tltb-btn is-sm" data-sheet-move="-1" ${editIdx <= 0 ? 'disabled' : ''}>↑ بالا</button>
                                    <button type="button" class="tltb-btn is-sm" data-sheet-move="1" ${editIdx === -1 || editIdx >= dayBlocks.length - 1 ? 'disabled' : ''}>↓ پایین</button>
                                    ${f.hasTime ? `<button type="button" class="tltb-btn is-sm tltb-num" data-sheet-nudge="-15">-15د</button>` : ''}
                                    ${f.hasTime ? `<button type="button" class="tltb-btn is-sm tltb-num" data-sheet-nudge="15">+15د</button>` : ''}
                                    <button type="button" class="tltb-btn is-sm is-active" data-send-single-timer="${uiState.editingBlockId}">⏱️ ارسال به تایمر</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="tltb-sheet-foot">
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="tltb-add-cta" style="flex:1;" data-submit-form="1" ${uiState.submitting ? 'disabled' : ''}>
                                ✓ ${isEdit ? 'ذخیره تغییرات' : 'افزودن به برنامه'}
                            </button>
                            ${isEdit ? `<button type="button" class="tltb-btn is-danger" data-del-block="${uiState.editingBlockId}">🗑️ حذف</button>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function updateLiveTimeFeedback(overlay) {
        const f = uiState.form;
        const { start, end } = getFormStartEndMinutes();
        const rangeEl = overlay.querySelector('#tltb-live-range');
        const durEl = overlay.querySelector('#tltb-live-dur');
        const overlapEl = overlay.querySelector('#tltb-live-overlap');
        if (rangeEl) rangeEl.textContent = `${pad2(f.startH)}:${pad2(f.startM)} – ${pad2(f.endH)}:${pad2(f.endM)}`;
        if (durEl) durEl.textContent = end > start ? formatDurationFa(end - start) : 'بازه نامعتبر';
        if (overlapEl) {
            overlapEl.innerHTML = renderOverlapBannerHtml();
            bindFixOverlapButton(overlay);
        }
    }

    function syncWheelPositions(overlay, smooth = false) {
        const f = uiState.form;
        const targets = {
            startH: WHEEL_HOURS.indexOf(f.startH),
            startM: WHEEL_MINUTES.indexOf(f.startM),
            endH: WHEEL_HOURS.indexOf(f.endH),
            endM: WHEEL_MINUTES.indexOf(f.endM)
        };
        Object.keys(targets).forEach(key => {
            const col = overlay.querySelector(`[data-wheel-col="${key}"]`);
            if (!col) return;
            const idx = Math.max(0, targets[key]);
            const top = idx * WHEEL_ITEM_HEIGHT;
            if (smooth && typeof col.scrollTo === 'function') col.scrollTo({ top, behavior: 'smooth' });
            else col.scrollTop = top;
            col.querySelectorAll('.tltb-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
        });
    }

    function bindFixOverlapButton(overlay) {
        overlay.querySelector('[data-fix-overlap]')?.addEventListener('click', e => {
            e.preventDefault();
            const newStart = Number(e.currentTarget.getAttribute('data-fix-overlap'));
            const { start, end } = getFormStartEndMinutes();
            const dur = Math.max(15, end > start ? end - start : 60);
            const sp = minutesToWheelParts(Math.min(1435 - Math.min(dur, 1435), newStart));
            const ep = minutesToWheelParts(Math.min(1435, sp.h * 60 + sp.m + dur));
            uiState.form.startH = sp.h;
            uiState.form.startM = sp.m;
            uiState.form.endH = ep.h;
            uiState.form.endM = ep.m;
            syncWheelPositions(overlay, true);
            updateLiveTimeFeedback(overlay);
        });
    }

    /* ==================== رندر کل Overlay + حفظ دقیق اسکرول ==================== */

    function renderOverlay() {
        let overlay = document.getElementById('tltb-overlay');
        if (!overlay) {
            overlay = document.createElement('section');
            overlay.id = 'tltb-overlay';
            overlay.setAttribute('aria-label', 'تایم‌بلاک زندگی');
            document.body.appendChild(overlay);
        }

        const prevScrollArea = overlay.querySelector('.tltb-scroll-area');
        const savedScrollTop = prevScrollArea ? prevScrollArea.scrollTop : 0;

        overlay.classList.toggle('open', uiState.isOpen);
        if (!uiState.isOpen) return;

        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const selInfo = getPersianDateInfo(uiState.selectedDate);

        overlay.innerHTML = `
            ${renderTopHeaderAndWeek()}
            ${renderSummaryStrip(dayBlocks)}

            <div class="tltb-scroll-area">
                <div class="tltb-container">
                    ${uiState.viewMode === 'day' ? renderDayView(dayBlocks) : renderWeekOverview()}
                </div>
            </div>

            <div class="tltb-bottom-dock">
                <button type="button" class="tltb-add-cta" data-open-add="1">
                    <span>+</span>
                    <span>افزودن برای ${selInfo.weekday}</span>
                </button>
            </div>

            ${renderAddEditSheet()}
            ${renderToolsSheet(dayBlocks)}
        `;

        bindOverlayEvents(overlay);

        const newScrollArea = overlay.querySelector('.tltb-scroll-area');
        if (newScrollArea && savedScrollTop > 0) {
            newScrollArea.scrollTop = savedScrollTop;
        }
    }

    /* ==================== اتصال رویدادها (ایمن، بدون submit و بدون تداخل با Vue) ==================== */

    function bindOverlayEvents(overlay) {
        overlay.querySelector('[data-close-planner]')?.addEventListener('click', e => {
            e.preventDefault();
            closePlanner();
        });

        overlay.querySelector('[data-jump-today]')?.addEventListener('click', e => {
            e.preventDefault();
            const today = getTehranTodayISO();
            uiState.selectedDate = today;
            uiState.weekStartISO = getSaturdayOfWeekISO(today);
            uiState.viewMode = 'day';
            renderOverlay();
            const sc = overlay.querySelector('.tltb-scroll-area');
            if (sc) sc.scrollTop = 0;
        });

        overlay.querySelector('[data-quick-toggle-view]')?.addEventListener('click', e => {
            e.preventDefault();
            if (uiState.viewMode === 'week') {
                uiState.viewMode = 'day';
            } else {
                uiState.daySubView = uiState.daySubView === 'list' ? 'timeline' : 'list';
            }
            renderOverlay();
        });

        overlay.querySelectorAll('[data-open-tools]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.activeTool = btn.getAttribute('data-open-tools') || 'paste';
                uiState.sheetOpen = false;
                uiState.toolsOpen = true;
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-nav-week]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                const delta = Number(btn.getAttribute('data-nav-week'));
                uiState.weekStartISO = addDaysISO(uiState.weekStartISO, delta);
                uiState.selectedDate = addDaysISO(uiState.selectedDate, delta);
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-select-date]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.selectedDate = btn.getAttribute('data-select-date');
                uiState.viewMode = 'day';
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-jump-day]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.selectedDate = btn.getAttribute('data-jump-day');
                uiState.viewMode = 'day';
                renderOverlay();
            });
        });

        // تیک انجام‌شدن روی کارت بدون باز کردن شیت ویرایش
        overlay.querySelectorAll('[data-toggle-done]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                toggleBlockDone(btn.getAttribute('data-toggle-done'));
                renderOverlay();
            });
        });

        // یک ضربه روی کارت یا چیپ سنگ بزرگ = باز کردن Bottom Sheet ویرایش
        overlay.querySelectorAll('[data-edit-block]').forEach(el => {
            el.addEventListener('click', e => {
                if (e.target.closest('[data-toggle-done]')) return;
                e.preventDefault();
                const id = el.getAttribute('data-edit-block');
                const blk = uiState.store.blocks.find(b => b.id === id);
                if (blk) openAddOrEditSheet(blk);
            });
        });

        overlay.querySelectorAll('[data-open-add]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                openAddOrEditSheet(null);
            });
        });

        overlay.querySelectorAll('[data-add-at-slot]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                const [s, en] = btn.getAttribute('data-add-at-slot').split(':').map(Number);
                openAddOrEditSheet(null, { start: s, end: en });
            });
        });

        /* ---- رویدادهای Bottom Sheet کشوی ابزار ---- */
        if (uiState.toolsOpen) {
            overlay.querySelector('#tltb-tools-backdrop')?.addEventListener('click', e => {
                if (e.target.id === 'tltb-tools-backdrop') {
                    uiState.toolsOpen = false;
                    renderOverlay();
                }
            });
            overlay.querySelector('[data-close-tools]')?.addEventListener('click', e => {
                e.preventDefault();
                uiState.toolsOpen = false;
                renderOverlay();
            });
            overlay.querySelectorAll('[data-set-view]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const [vm, sv] = btn.getAttribute('data-set-view').split(':');
                    uiState.viewMode = vm;
                    uiState.daySubView = sv || 'list';
                    uiState.toolsOpen = false;
                    renderOverlay();
                });
            });
            overlay.querySelectorAll('[data-pick-tool]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    uiState.activeTool = btn.getAttribute('data-pick-tool');
                    renderOverlay();
                });
            });

            // پیست متن
            const pasteTa = overlay.querySelector('#tltb-paste-textarea');
            if (pasteTa) pasteTa.addEventListener('input', () => { uiState.pasteRaw = pasteTa.value; });
            overlay.querySelector('#tltb-paste-target')?.addEventListener('change', e => {
                uiState.pasteTargetMode = e.target.value;
                renderOverlay();
            });
            overlay.querySelector('#tltb-paste-mode')?.addEventListener('change', e => {
                uiState.pasteApplyMode = e.target.value;
                renderOverlay();
            });
            overlay.querySelector('[data-preview-paste]')?.addEventListener('click', e => {
                e.preventDefault();
                const parsed = parseScheduleText(uiState.pasteRaw);
                if (!parsed || !parsed.blocks.length) {
                    showToast('هیچ تایم‌بلاکی در متن پیدا نشد');
                    return;
                }
                if (parsed.detectedTarget) uiState.pasteTargetMode = parsed.detectedTarget;
                if (parsed.detectedApplyMode) uiState.pasteApplyMode = parsed.detectedApplyMode;
                uiState.pastePreview = parsed;
                renderOverlay();
            });
            overlay.querySelectorAll('[data-paste-chk]').forEach(chk => {
                chk.addEventListener('change', () => {
                    const idx = Number(chk.getAttribute('data-paste-chk'));
                    if (uiState.pastePreview?.blocks?.[idx]) {
                        uiState.pastePreview.blocks[idx].selected = chk.checked;
                        renderOverlay();
                    }
                });
            });
            overlay.querySelectorAll('[data-paste-select-all]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const val = btn.getAttribute('data-paste-select-all') === '1';
                    uiState.pastePreview?.blocks?.forEach(b => { b.selected = val; });
                    renderOverlay();
                });
            });
            overlay.querySelector('[data-apply-paste]')?.addEventListener('click', e => {
                e.preventDefault();
                if (!uiState.pastePreview?.blocks?.length) return;
                const chosen = uiState.pastePreview.blocks.filter(b => b.selected);
                if (!chosen.length) return showToast('هیچ پارتی انتخاب نشده است');
                const hasInvalid = chosen.some(b => !b.title || (b.start !== null && b.end !== null && b.end <= b.start));
                if (hasInvalid) return showToast('تیک موارد خطادار را بردارید یا متن را اصلاح کنید');

                const targetDate = resolveTargetDateFromMode(uiState.pasteTargetMode);
                const newBlocks = chosen.map(b => ({
                    id: generateId('blk'),
                    date: targetDate,
                    title: b.title,
                    note: b.note || '',
                    category: b.category,
                    color: b.color,
                    start: b.start,
                    end: b.end,
                    done: false,
                    domino: Boolean(b.domino)
                }));
                let nextAll = [...uiState.store.blocks];
                if (uiState.pasteApplyMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
                uiState.store.blocks = enforceSingleDominoPerDay([...nextAll, ...newBlocks]);
                uiState.store = saveStore(uiState.store, { backup: true });
                uiState.selectedDate = targetDate;
                uiState.weekStartISO = getSaturdayOfWeekISO(targetDate);
                uiState.pasteRaw = '';
                uiState.pastePreview = null;
                uiState.toolsOpen = false;
                renderOverlay();
                showToast(`${newBlocks.length} پارت ذخیره شد ✓`);
            });

            // تأخیر / جلو انداختن گروهی
            overlay.querySelectorAll('[data-exec-delay]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    if (applyBatchShift(uiState.selectedDate, Number(btn.getAttribute('data-exec-delay'))) > 0) {
                        uiState.toolsOpen = false;
                    }
                    renderOverlay();
                });
            });
            const delayInp = overlay.querySelector('#tltb-custom-delay-input');
            if (delayInp) delayInp.addEventListener('input', () => { uiState.customDelayInput = delayInp.value; });
            overlay.querySelectorAll('[data-exec-custom-delay]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const sign = Number(btn.getAttribute('data-exec-custom-delay')) || 1;
                    const val = Math.abs(parseInt(toEnDigits(uiState.customDelayInput), 10) || 0);
                    if (!val) return showToast('مقدار دقیقه را وارد کنید');
                    if (applyBatchShift(uiState.selectedDate, sign * val) > 0) uiState.toolsOpen = false;
                    renderOverlay();
                });
            });

            // کپی روتین
            overlay.querySelector('#tltb-routine-target')?.addEventListener('change', e => { uiState.routineTarget = e.target.value; });
            overlay.querySelector('#tltb-routine-mode')?.addEventListener('change', e => { uiState.routineMode = e.target.value; });
            overlay.querySelector('[data-exec-routine]')?.addEventListener('click', e => {
                e.preventDefault();
                const srcBlocks = getBlocksForDate(uiState.selectedDate);
                if (!srcBlocks.length) return showToast('روز مبدأ خالی است');
                const targetDate = resolveTargetDateFromMode(uiState.routineTarget);
                if (targetDate === uiState.selectedDate) return showToast('مبدأ و مقصد یکسان هستند');
                if (uiState.routineMode === 'replace' && !window.confirm('برنامه فعلی روز مقصد جایگزین شود؟')) return;
                const cloned = srcBlocks.map(b => ({ ...b, id: generateId('blk'), date: targetDate, done: false }));
                let nextAll = [...uiState.store.blocks];
                if (uiState.routineMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
                uiState.store.blocks = enforceSingleDominoPerDay([...nextAll, ...cloned]);
                uiState.store = saveStore(uiState.store, { backup: true });
                uiState.toolsOpen = false;
                renderOverlay();
                showToast(`کپی شد به ${getPersianDateInfo(targetDate).weekday} ✓`);
            });

            // انرژی و ارسال گروهی به تایمر
            overlay.querySelectorAll('[data-timer-chk]').forEach(chk => {
                chk.addEventListener('change', () => {
                    const id = chk.getAttribute('data-timer-chk');
                    if (chk.checked) uiState.selectedForTimer[id] = true;
                    else delete uiState.selectedForTimer[id];
                });
            });
            overlay.querySelector('[data-send-selected-timer]')?.addEventListener('click', e => {
                e.preventDefault();
                if (sendBlocksToStudyTimer(Object.keys(uiState.selectedForTimer))) {
                    uiState.toolsOpen = false;
                }
                renderOverlay();
            });

            // بازبینی شب
            overlay.querySelector('[data-save-review]')?.addEventListener('click', e => {
                e.preventDefault();
                const note = overlay.querySelector('#tltb-review-note')?.value || '';
                const dayBlocks = getBlocksForDate(uiState.selectedDate);
                uiState.store.finalized[uiState.selectedDate] = { note: note.trim(), completedAt: Date.now() };
                uiState.store = saveStore(uiState.store);
                saveNightReviewToNotes(uiState.selectedDate, note, dayBlocks.filter(b => b.done).length, dayBlocks.length);
                showToast('بازبینی شب ذخیره شد 🌙');
            });
            overlay.querySelector('[data-carry-tomorrow]')?.addEventListener('click', e => {
                e.preventDefault();
                const undone = getBlocksForDate(uiState.selectedDate).filter(b => !b.done);
                if (!undone.length) return;
                const tomorrow = addDaysISO(uiState.selectedDate, 1);
                const moved = undone.map(b => ({ ...b, id: generateId('blk'), date: tomorrow, domino: false }));
                uiState.store.blocks.push(...moved);
                uiState.store = saveStore(uiState.store, { backup: true });
                uiState.toolsOpen = false;
                renderOverlay();
                showToast(`${moved.length} کار ناتمام به فردا منتقل شد`);
            });

            // سطل و پشتیبان
            overlay.querySelector('[data-export-json]')?.addEventListener('click', e => {
                e.preventDefault();
                const blob = new Blob([JSON.stringify(uiState.store, null, 2)], { type: 'application/json' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `tilo-timeblock-${getTehranTodayISO()}.json`;
                a.click();
            });
            overlay.querySelector('#tltb-import-file')?.addEventListener('change', e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = ev => {
                    try {
                        uiState.store = saveStore(JSON.parse(ev.target.result), { backup: true });
                        renderOverlay();
                        showToast('فایل پشتیبان بازیابی شد ✓');
                    } catch (_) {
                        showToast('فایل پشتیبان معتبر نیست');
                    }
                };
                reader.readAsText(file);
            });
            overlay.querySelector('[data-restore-autobackup]')?.addEventListener('click', e => {
                e.preventDefault();
                const raw = localStorage.getItem(BACKUP_KEY);
                if (!raw || !window.confirm('آخرین بکاپ خودکار بازگردانی شود؟')) return;
                uiState.store = saveStore(raw, { backup: false });
                renderOverlay();
                showToast('بکاپ خودکار بازگردانی شد ✓');
            });
            overlay.querySelectorAll('[data-restore-trash]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    restoreFromTrash(btn.getAttribute('data-restore-trash'));
                    renderOverlay();
                });
            });
            overlay.querySelector('[data-empty-trash]')?.addEventListener('click', e => {
                e.preventDefault();
                if (!window.confirm('کل سطل بازیابی برای همیشه پاک شود؟')) return;
                uiState.store.trash = [];
                uiState.store = saveStore(uiState.store);
                renderOverlay();
                showToast('سطل بازیابی خالی شد');
            });
        }

        /* ---- رویدادهای Bottom Sheet افزودن / ویرایش بلوک ---- */
        if (uiState.sheetOpen) {
            overlay.querySelector('#tltb-sheet-backdrop')?.addEventListener('click', e => {
                if (e.target.id === 'tltb-sheet-backdrop') {
                    uiState.sheetOpen = false;
                    renderOverlay();
                }
            });
            overlay.querySelector('[data-close-sheet]')?.addEventListener('click', e => {
                e.preventDefault();
                uiState.sheetOpen = false;
                renderOverlay();
            });

            overlay.querySelector('#tltb-form-title')?.addEventListener('input', e => { uiState.form.title = e.target.value; });
            overlay.querySelector('#tltb-form-note')?.addEventListener('input', e => { uiState.form.note = e.target.value; });
            overlay.querySelector('#tltb-form-hastime')?.addEventListener('change', e => {
                uiState.form.hasTime = e.target.checked;
                renderOverlay();
            });
            overlay.querySelector('#tltb-form-domino')?.addEventListener('change', e => { uiState.form.domino = e.target.checked; });
            overlay.querySelector('#tltb-form-done')?.addEventListener('change', e => { uiState.form.done = e.target.checked; });

            overlay.querySelectorAll('[data-pick-cat]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const catId = btn.getAttribute('data-pick-cat');
                    uiState.form.category = catId;
                    uiState.form.color = CATEGORIES[catId].defaultColor;
                    renderOverlay();
                });
            });

            overlay.querySelectorAll('[data-pick-color]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    uiState.form.color = normalizeHex6(btn.getAttribute('data-pick-color'));
                    renderOverlay();
                });
            });

            const colorInp = overlay.querySelector('#tltb-form-color-input');
            const colorHex = overlay.querySelector('#tltb-form-color-hex');
            if (colorInp) {
                colorInp.addEventListener('input', e => {
                    const hex = normalizeHex6(e.target.value);
                    uiState.form.color = hex;
                    if (colorHex) colorHex.textContent = hex;
                    overlay.querySelectorAll('[data-pick-color]').forEach(dot => {
                        dot.classList.toggle('active', dot.getAttribute('data-pick-color').toLowerCase() === hex);
                    });
                });
            }

            if (uiState.form.hasTime) {
                syncWheelPositions(overlay, false);
                overlay.querySelectorAll('[data-wheel-col]').forEach(col => {
                    const fieldKey = col.getAttribute('data-wheel-col');
                    const values = (fieldKey === 'startH' || fieldKey === 'endH') ? WHEEL_HOURS : WHEEL_MINUTES;

                    col.addEventListener('scroll', () => {
                        const idx = Math.max(0, Math.min(values.length - 1, Math.round(col.scrollTop / WHEEL_ITEM_HEIGHT)));
                        const val = values[idx];
                        if (uiState.form[fieldKey] !== val) {
                            uiState.form[fieldKey] = val;
                            col.querySelectorAll('.tltb-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
                            updateLiveTimeFeedback(overlay);
                        }
                    }, { passive: true });

                    col.querySelectorAll('.tltb-wheel-item').forEach(item => {
                        item.addEventListener('click', () => {
                            const idx = Number(item.getAttribute('data-wheel-idx'));
                            const val = Number(item.getAttribute('data-wheel-val'));
                            uiState.form[fieldKey] = val;
                            col.scrollTo({ top: idx * WHEEL_ITEM_HEIGHT, behavior: 'smooth' });
                            col.querySelectorAll('.tltb-wheel-item').forEach((el, i) => el.classList.toggle('active', i === idx));
                            updateLiveTimeFeedback(overlay);
                        });
                    });
                });

                overlay.querySelectorAll('[data-quick-start]').forEach(btn => {
                    btn.addEventListener('click', e => {
                        e.preventDefault();
                        const [h, m] = btn.getAttribute('data-quick-start').split(':').map(Number);
                        const prev = getFormStartEndMinutes();
                        const dur = prev.end > prev.start ? (prev.end - prev.start) : 60;
                        const ep = minutesToWheelParts(Math.min(1435, h * 60 + m + dur));
                        uiState.form.startH = h;
                        uiState.form.startM = m;
                        uiState.form.endH = ep.h;
                        uiState.form.endM = ep.m;
                        syncWheelPositions(overlay, true);
                        updateLiveTimeFeedback(overlay);
                    });
                });

                overlay.querySelectorAll('[data-quick-dur]').forEach(btn => {
                    btn.addEventListener('click', e => {
                        e.preventDefault();
                        const dur = Number(btn.getAttribute('data-quick-dur'));
                        const ep = minutesToWheelParts(Math.min(1435, uiState.form.startH * 60 + uiState.form.startM + dur));
                        uiState.form.endH = ep.h;
                        uiState.form.endM = ep.m;
                        syncWheelPositions(overlay, true);
                        updateLiveTimeFeedback(overlay);
                    });
                });

                bindFixOverlapButton(overlay);
            }

            // اکشن‌های سریع داخل شیت ویرایش (جابه‌جایی ترتیب، شیفت ۱۵ دقیقه‌ای، ارسال به تایمر، حذف)
            overlay.querySelectorAll('[data-sheet-move]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    if (!uiState.editingBlockId) return;
                    const dir = Number(btn.getAttribute('data-sheet-move'));
                    if (moveBlockOrder(uiState.editingBlockId, dir)) {
                        const updated = uiState.store.blocks.find(b => b.id === uiState.editingBlockId);
                        if (updated) openAddOrEditSheet(updated);
                    }
                });
            });

            overlay.querySelectorAll('[data-sheet-nudge]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const delta = Number(btn.getAttribute('data-sheet-nudge'));
                    const { start, end } = getFormStartEndMinutes();
                    const dur = Math.max(15, end > start ? end - start : 60);
                    const nextStart = Math.max(0, Math.min(1435 - dur, start + delta));
                    const sp = minutesToWheelParts(nextStart);
                    const ep = minutesToWheelParts(Math.min(1435, nextStart + dur));
                    uiState.form.startH = sp.h;
                    uiState.form.startM = sp.m;
                    uiState.form.endH = ep.h;
                    uiState.form.endM = ep.m;
                    syncWheelPositions(overlay, true);
                    updateLiveTimeFeedback(overlay);
                });
            });

            overlay.querySelector('[data-send-single-timer]')?.addEventListener('click', e => {
                e.preventDefault();
                sendBlocksToStudyTimer([e.currentTarget.getAttribute('data-send-single-timer')]);
            });

            overlay.querySelector('[data-del-block]')?.addEventListener('click', e => {
                e.preventDefault();
                if (!window.confirm('این تایم‌بلاک به سطل بازیابی منتقل شود؟')) return;
                deleteBlockToTrash(e.currentTarget.getAttribute('data-del-block'));
                uiState.sheetOpen = false;
                renderOverlay();
            });

            // ثبت فرم با جلوگیری از double-submit
            overlay.querySelector('[data-submit-form]')?.addEventListener('click', e => {
                e.preventDefault();
                if (uiState.submitting) return;
                const title = uiState.form.title.trim();
                if (!title) return showToast('عنوان کار را وارد کنید');

                let start = null;
                let end = null;
                if (uiState.form.hasTime) {
                    const res = getFormStartEndMinutes();
                    start = res.start;
                    end = res.end;
                    if (end <= start) return showToast('ساعت پایان باید بعد از ساعت شروع باشد');
                }

                uiState.submitting = true;
                upsertBlock({
                    id: uiState.editingBlockId,
                    date: uiState.selectedDate,
                    title,
                    note: uiState.form.note,
                    category: uiState.form.category,
                    color: normalizeHex6(uiState.form.color),
                    start,
                    end,
                    done: uiState.form.done,
                    domino: uiState.form.domino
                });
                uiState.sheetOpen = false;
                uiState.submitting = false;
                renderOverlay();
            });
        }
    }

    /* ==================== باز و بسته کردن + قفل اسکرول + لانچر غیرتداخلی ==================== */

    function openPlanner(dateISO = null) {
        uiState.store = loadStore();
        if (dateISO && /^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
            uiState.selectedDate = dateISO;
            uiState.weekStartISO = getSaturdayOfWeekISO(dateISO);
        }
        if (!uiState.isOpen) {
            lockBackgroundScroll();
            uiState.isOpen = true;
            uiState.toolsOpen = false;
            uiState.sheetOpen = false;
        }
        renderOverlay();
    }

    function closePlanner() {
        if (!uiState.isOpen) return;
        uiState.isOpen = false;
        uiState.sheetOpen = false;
        uiState.toolsOpen = false;
        renderOverlay();
        unlockBackgroundScroll();
    }

    function togglePlanner() {
        if (uiState.isOpen) closePlanner();
        else openPlanner();
    }

    function openTools(tabId = 'paste') {
        if (!uiState.isOpen) openPlanner();
        uiState.activeTool = tabId;
        uiState.sheetOpen = false;
        uiState.toolsOpen = true;
        renderOverlay();
    }

    function mountLauncher() {
        injectStyles();

        // اگر index.html دکمه #tilo-martell-launcher را خودش ساخته، دکمه تکراری نساز
        if (document.getElementById('tilo-martell-launcher')) {
            const oldFloat = document.getElementById('tltb-floating-launcher');
            if (oldFloat) oldFloat.remove();
            return;
        }

        const martellContainer = document.getElementById('tilo-martell');
        if (martellContainer) {
            if (!martellContainer.querySelector('#tltb-launcher-btn')) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.id = 'tltb-launcher-btn';
                btn.innerHTML = '<span>🌿</span><span>تایم‌بلاک زندگی</span>';
                btn.addEventListener('click', e => { e.preventDefault(); openPlanner(); });
                martellContainer.appendChild(btn);
            }
            const floating = document.getElementById('tltb-floating-launcher');
            if (floating) floating.remove();
            return;
        }

        if (!document.getElementById('tltb-floating-launcher')) {
            const wrap = document.createElement('aside');
            wrap.id = 'tltb-floating-launcher';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'tltb-launcher-btn';
            btn.innerHTML = '<span>📅</span><span>تایم‌بلاک</span>';
            btn.addEventListener('click', e => { e.preventDefault(); openPlanner(); });
            wrap.appendChild(btn);
            document.body.appendChild(wrap);
        }
    }

    const publicApi = {
        open: openPlanner,
        close: closePlanner,
        toggle: togglePlanner,
        openTools,
        toggleBlockDomino: (id) => {
            const res = toggleBlockDomino(id);
            if (uiState.isOpen) renderOverlay();
            return res;
        },
        sendBlocksToStudyTimer,
        parseScheduleText,
        getStore: () => loadStore(),
        getTodayBlocks: () => getBlocksForDate(getTehranTodayISO()),
        refresh: () => {
            uiState.store = loadStore();
            if (uiState.isOpen) renderOverlay();
        }
    };

    window.tiloMartellPlanner = publicApi;
    window.tiloMartell = publicApi;

    window.addEventListener('tilo:planner-updated', () => {
        uiState.store = loadStore();
        if (uiState.isOpen && !uiState.sheetOpen) renderOverlay();
    });

    setInterval(() => {
        if (uiState.isOpen && !uiState.sheetOpen && !uiState.toolsOpen && uiState.viewMode === 'day' && uiState.daySubView === 'timeline' && uiState.selectedDate === getTehranTodayISO()) {
            renderOverlay();
        }
    }, 60000);

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            e.preventDefault();
            if (uiState.sheetOpen) {
                uiState.sheetOpen = false;
                renderOverlay();
            } else if (uiState.toolsOpen) {
                uiState.toolsOpen = false;
                renderOverlay();
            } else {
                closePlanner();
            }
        }
    });

    function boot() {
        mountLauncher();
        // چک غیرتهاجمی هر ۲.۵ ثانیه فقط وقتی هیچ‌یک از دو لانچر در صفحه نباشند
        setInterval(() => {
            if (!document.getElementById('tilo-martell-launcher') && !document.getElementById('tltb-floating-launcher') && !document.getElementById('tltb-launcher-btn')) {
                mountLauncher();
            }
        }, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();

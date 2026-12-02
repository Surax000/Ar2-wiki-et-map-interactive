(() => {
    'use strict';
    const language = window.AR2Tools.createTranslator({
        buttonId: 'site-language-toggle',
        labelId: 'site-language-label',
        statusId: 'site-language-status',
        statusClass: 'text-[10px] text-tactical-muted self-center',
        storageKey: 'ar2-site-language',
        cacheKey: 'ar2-site-i18n-v1',
        messages: {
            source: 'Français activé.',
            translating: 'Traduction du site en cours…',
            target: 'English enabled.',
            failed: 'Some text could not be translated.'
        }
    });
    window.AR2SiteLanguage = language;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', language.init, { once: true });
    else language.init();
})();
(() => {
    'use strict';
    const language = window.AR2Tools.createTranslator({
        buttonId: 'app-language-toggle',
        labelId: 'app-language-label',
        statusId: 'app-language-status',
        storageKey: 'ar2-crosshair-language',
        cacheKey: 'ar2-crosshair-i18n-v1',
        messages: {
            source: 'Français activé dans l’application.',
            translating: 'Traduction de l’application en cours…',
            target: 'English enabled in the app.',
            failed: 'Some app text could not be translated.'
        }
    });
    window.AR2AppLanguage = language;
    language.init();
})();

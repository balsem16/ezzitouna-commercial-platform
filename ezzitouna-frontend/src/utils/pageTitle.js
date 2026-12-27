const SITE = "Ezzitouna Commercial";

/** Titre de l'onglet : « Page · Ezzitouna Commercial ». */
export const setPageTitle = (title) => {
    document.title = title ? `${title} · ${SITE}` : SITE;
};

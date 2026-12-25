/** Nom de l'application. L'entreprise qui l'utilise a son propre nom et son propre logo, réglés dans Paramètres. */
export const APP_NAME = "CRA Manager";

/**
 * Logo par défaut, affiché tant que l'entreprise n'a pas téléversé le sien :
 * un pictogramme (feuille de calendrier cochée) suivi du nom de l'application.
 */
export const LOGO = {
  color: "#213183",
  /** Pictogramme seul : un tracé unique, rempli en pair-impair. */
  mark: {
    viewBox: "0 0 64 64",
    path: "M18 9H46C52.08 9 57 13.92 57 20V46C57 52.08 52.08 57 46 57H18C11.92 57 7 52.08 7 46V20C7 13.92 11.92 9 18 9ZM19 24H45C48.31 24 51 26.69 51 30V45C51 48.31 48.31 51 45 51H19C15.69 51 13 48.31 13 45V30C13 26.69 15.69 24 19 24ZM23 13.9C24.44 13.9 25.6 15.06 25.6 16.5C25.6 17.94 24.44 19.1 23 19.1C21.56 19.1 20.4 17.94 20.4 16.5C20.4 15.06 21.56 13.9 23 13.9ZM41 13.9C42.44 13.9 43.6 15.06 43.6 16.5C43.6 17.94 42.44 19.1 41 19.1C39.56 19.1 38.4 17.94 38.4 16.5C38.4 15.06 39.56 13.9 41 13.9ZM20.5 38L24 34.5L29 39.5L40.5 28L44 31.5L29 46.5Z",
  },
} as const;

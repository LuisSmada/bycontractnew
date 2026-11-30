const baseStyle = {
  color: "#ffffff", // Texte en blanc
  borderRadius: "0.75rem", // Bords arrondis (rounded-xl)
  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)", // Ombre prononcée
};

export const TOASTSTYLES = {
  // SUCCÈS (Vert sombre élégant)
  SUCCESS: {
    ...baseStyle,
    backgroundColor: "#022c22", // emerald-950
    border: "1px solid #065f46", // emerald-800
  },

  // INFO (couleur de marque sombre)
  INFO: {
    ...baseStyle,
    backgroundColor: "#2c0b7a", // ui-brandHover
    border: "1px solid #7440ef", // ui-brand
  },

  // ATTENTION / AVERTISSEMENT (Ambre sombre)
  WARNING: {
    ...baseStyle,
    backgroundColor: "#451a03", // amber-950
    border: "1px solid #92400e", // amber-800
  },

  // ERREUR / DANGER (Rose sombre / Rouge)
  ERROR: {
    ...baseStyle,
    backgroundColor: "#4c0519", // rose-950
    border: "1px solid #9f1239", // rose-800
  },

  // CHARGEMENT / PROMESSE (texte du thème, style par défaut)
  LOADING: {
    ...baseStyle,
    backgroundColor: "#020618", // ui-text
    border: "1px solid #62748e", // ui-textSubtle
  },

  // MESSAGE STANDARD / CUSTOM / DISMISS (noir profond)
  DEFAULT: {
    ...baseStyle,
    backgroundColor: "#020618", // ui-text
    border: "1px solid #62748e", // ui-textSubtle
  },
};
